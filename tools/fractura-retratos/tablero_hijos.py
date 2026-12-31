"""Los Hijos del Acero en el tablero: seis fotogramas por tropa, con tablero_anim.py. Cazadores de monstruos: capuchas y
sombreros de ala, el embozo oscuro y los ojos amarillos, cueros pardos, verdes de monte, rojo pardo y acero azulado. Se
mueven como cazadores: pasos medidos, agachados los que rastrean, plantados los que aguantan la carga de una bestia.
Uso: python tablero_hijos.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tropas_px import PAL
import efectos as EF

FAC = "hijos-del-acero"
OJO = (255, 210, 122)
PAL.update({"%": (140, 104, 70), "&": (96, 70, 48), "+": (78, 98, 62), "=": (50, 64, 42), "!": (138, 62, 46), "?": (94, 40, 32),
            "@": (88, 104, 124), "#": (58, 70, 88), "~": (150, 112, 84), "/": (42, 36, 36), "*": (154, 242, 122), "^": (132, 124, 110),
            "(": (86, 80, 72), ")": (172, 120, 70), "<": (124, 164, 84), ">": (204, 194, 164), "$": (112, 92, 66), "|": (70, 54, 40)})

def capucha(col, som):
    """capucha con el embozo oscuro: solo se ven los ojos"""
    return ["...kkkkk...",
            "..k%s%s%s%s%sk.." % (col, col, col, col, som),
            ".k%s%s%s%s%s%sk." % (col, col, col, col, som, som),
            ".k%s%skkkkk%sk" % (col, col, som),
            ".k%sk/o//o/k" % col,
            ".k%sk//////k" % col,
            ".k%s%sk/////k" % (col, som),
            "..k%s%s///kk." % (col, som),
            "...kkkkkk..."]

SOMBRERO_ALA = [".....kkkkk....",
                "....k$$$$$k...",
                "...k$$!!!$$k..",
                "kkk$$$$$$$$$kk",
                "k$$$$$$$$$$$$k",
                ".kkk~~~~~~kkk.",
                "...k/o///o/k..",
                "...k///////k..",
                "....k/////k...",
                ".....kkkkk...."]

CAPELINA = ["...kkkkk....",
            "..kHSSSsk...",
            ".kHSSSSssk..",
            "kkkkkkkkkkk.",
            "kSSSSSSsssdk",
            "..k~o~~~ok..",
            "..k///////k.",
            "..k//////k..",
            "...kkkkkk..."]

def bandolera(c, p, col="e", cosa="*"):
    (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
    c.linea((nx + 3, ny + 1), (cx - 4, cy - 2), col, "_bandolera")
    for t in (0.3, 0.6, 0.85):
        c.pon(nx + 3 + (cx - 4 - nx - 3) * t, ny + 1 + (cy - 2 - ny - 1) * t, cosa, "_bandolera")

def lanza_jabali(c, culo, punta, a):
    """la lanza de jabalí: asta, hoja ancha y el travesaño que frena a la bestia"""
    asta(c, culo, punta); punta_acero(c, punta, a, 5)
    ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
    tx, ty = punta[0] - ux, punta[1] - uy
    for k in (-2, -1, 1, 2): c.pon(tx + vx * k, ty + vy * k, "S" if k < 0 else "s", "arma")
    c.pon(punta[0] + ux + vx, punta[1] + uy + vy, "S", "arma"); c.pon(punta[0] + ux - vx, punta[1] + uy - vy, "S", "arma")

# --------------------------------------------------------------------------------------------- Alanceador de caza
POS_JAB = dict(CUERPO_ESTOCADA)                     # agachado ante el jabalí y la lanza que sube desde la cadera
POS_JAB["a0"] = dict(cadera=(19, 30), cuello=(21, 21), rodilla_d=(24, 32), pie_d=(27, 37), rodilla_t=(15, 33), pie_t=(11, 37))
POS_JAB["a1"] = dict(cadera=(21, 28), cuello=(24, 18), rodilla_d=(26, 31), pie_d=(29, 37), rodilla_t=(16, 33), pie_t=(11, 37))
POS_JAB["a2"] = dict(cadera=(22, 27), cuello=(25, 17), rodilla_d=(27, 31), pie_d=(30, 37), rodilla_t=(17, 33), pie_t=(12, 37))

def alanceador():
    """Alanceador de caza: capucha parda, abrigo de cuero con trofeos (colmillos y huesos colgados), la lanza de jabalí con
    travesaño. Avanza con la lanza baja; estocada a fondo."""
    def torso(c, p):
        torso_simple("%", "&")(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        for (dx, dy) in ((1, 4), (3, 5), (-1, 6)): c.pon(nx + dx, ny + dy, "O", "_trofeo")
        c.pon(nx + 2, ny + 3, "e", "_trofeo")
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        lanza_jabali(c, (mt[0] - ux * 12, mt[1] - uy * 12), (md[0] + ux * 8, md[1] + uy * 8), a)
        tip = (md[0] + ux * 13, md[1] + uy * 13)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("%", "&"), "cabeza": capucha("&", "|"), "ancla": (-5, -12), "bota": "eee",
                  "torso": torso, "arma": arma, "arma_encima": True, "poses": POS_JAB, "puno": "~",
                  "manos": {"idle": ((21, 25), (26, 22)), "w1": ((21, 26), (26, 23)), "w2": ((20, 25), (25, 22)),
                            "a0": ((17, 29), (22, 27)), "a1": ((22, 26), (28, 21)), "a2": ((24, 24), (30, 18))}})

# --------------------------------------------------------------------------------------------- Batidor de caza
def batidor_caza():
    """Batidor de caza: sombrero de ala ancha, casaca rojo parda y la capa verde de montero; el arco largo y el carcaj.
    Firme y de perfil: encoca, tensa con el codo alto hasta la barbilla y suelta."""
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(17, 32), pie_t=(14, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"a0": FIRME, "a1": dict(FIRME, cuello=(19, 17)), "a2": dict(FIRME, cuello=(19, 17))}
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]; vu = {"w1": 1, "w2": 2}.get(f, 0)
        c.poli([(nx - 3, ny), (nx + 1, ny), (cx - 2, cy + 5), (cx - 8 - vu, cy + 6), (cx - 6, cy)], "+", "capa", lambda x, y: "+" if x > cx - 5 else "=")
        c.poli([(nx - 6, ny - 5), (nx - 3, ny - 6), (nx - 1, ny + 7), (nx - 4, ny + 8)], "L", "carcaj", lambda x, y: "L" if x < nx - 3 else "l")
        for (dx, dy) in ((-7, -6), (-6, -7), (-5, -6), (-4, -7)): c.pon(nx + dx, ny + dy, "P", "plumas")
    def arma(c, p, f, mt, md):
        tira = {"a0": (md[0] - 3, md[1]), "a1": mt}.get(f)
        arco(c, md, tira, 11)
        if f in ("a0", "a1"):
            c.linea(tira, (md[0] + 4, md[1]), "W", "_flecha"); c.rejilla(md[0] + 4, md[1] - 1, ["H.", "HH", "H."], "_flecha")
        if f == "a2":
            EF.flecha(c, 43, md[1] - 1, 0, pluma=(110, 150, 84))                        # plumas verdes de montero
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("!", "?"), "cabeza": SOMBRERO_ALA, "ancla": (-6, -13),
                  "torso": torso_simple("!", "?"), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "flex": (-1, 1), "puno": "~",
                  "manos": {"idle": ((19, 26), (28, 26)), "w1": ((20, 26), (29, 26)), "w2": ((19, 25), (29, 25)),
                            "a0": ((26, 18), (30, 18)), "a1": ((18, 15), (31, 17)), "a2": ((14, 13), (31, 17))}})

# --------------------------------------------------------------------------------------------- Alquimista de cazadores
MASCARA_FILTROS = ["...kkkkk...",
                   "..k&&&&|k..",
                   ".k&&&&&||k.",
                   ".k&kkkkkk|k",
                   ".k&k*kk*k|k",
                   ".k&kk(kkkk.",
                   ".k&&k((kk..",
                   "..k&&kkk(k.",
                   "...kkkk.kk."]

def alquimista():
    """Alquimista de cazadores: capucha parda y la máscara de filtros con los cristales verdes, la bandolera de frascos.
    Camina con cuidado; saca un frasco, lo lanza en arco y revienta en una nube verde."""
    def torso(c, p):
        torso_simple("&", "|")(c, p); bandolera(c, p, "e", "*")
    def arma(c, p, f, mt, md):
        if f in ("idle", "w1", "w2", "a0"):
            c.rejilla(md[0] - 1, md[1] - 3, [".k.", "k*k", "k*k"], "frasco")
        if f == "a1":
            EF.frasco(c, md[0] + 8, md[1] - 7, giro=1, estela=[(md[0] + 3, md[1] - 3), (md[0] + 5, md[1] - 5)])   # el frasco vuela dando vueltas
        if f == "a2":
            # el frasco revienta: una nube verde de veneno, con burbujas
            EF.humo(c, (md[0] + 11, md[1] - 3), 4, semilla=6, cols=((200, 250, 150), (120, 200, 90), (70, 130, 60)), fuerza=220)
            for (dx, dy) in ((6, -5), (16, -4), (9, 1), (15, 0)): EF.fx(c, md[0] + dx, md[1] + dy, (226, 244, 248), 230)   # los cristales rotos
            for (dx, dy) in ((8, -7), (14, -6), (12, -9)): EF.fx(c, md[0] + dx, md[1] + dy, (220, 255, 190)); EF.fx(c, md[0] + dx + 1, md[1] + dy, (120, 200, 90), 160)
    POS = {"a0": dict(cuello=(19, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(22, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": (154, 242, 122), "pierna": ("&", "|"), "brazo": ("&", "|"), "cabeza": MASCARA_FILTROS, "ancla": (-5, -12),
                  "torso": torso, "arma": arma, "arma_encima": True, "poses": POS, "puno": "(",
                  "manos": {"idle": ((18, 25), (26, 23)), "w1": ((18, 26), (26, 24)), "w2": ((17, 25), (25, 23)),
                            "a0": ((17, 24), (30, 17)), "a1": ((17, 23), (29, 17)), "a2": ((17, 22), (30, 20))}})

# --------------------------------------------------------------------------------------------- Escudero de cacería (grande)
def escudo_torre(c, x, y, alto=15):
    """escudo de torre visto casi de canto: alto y estrecho, de tablas de acero, con tres zarpazos de una bestia"""
    for j in range(alto):
        for i in range(4):
            k = "H" if i == 0 else ("S" if i < 3 else "s")
            if j in (0, alto - 1): k = "d"
            c.pon(x + i, y + j, k, "escudo")
    for (i, j) in ((1, 3), (2, 4), (1, 5), (2, 6), (2, 8), (1, 9), (2, 10)): c.pon(x + i, y + j, "d", "_zarpazo")
    for j in range(1, alto - 1): c.pon(x + 4, y + j, "d", "escudo")

def escudero_caceria():
    """Escudero de cacería (grande): capelina de acero, embozo, la armadura azulada; el escudo de torre con zarpazos por
    delante y el hacha de asta. Aguanta tras el escudo; asoma el hacha por encima y descarga de arriba abajo."""
    # al paso, el hacha cuelga junto a la pierna (alzada por detrás hacía joroba); para atacar clava el escudo de torre en
    # el suelo, como ante una bestia que carga, y descarga el hacha por encima de él
    ANG = {"idle": 1.25, "w1": 1.2, "w2": 1.3, "a0": -2.4, "a1": -2.4, "a2": 0.3}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 5, cy - 1), (cx + 6, cy + 4), (cx - 6, cy + 4)], "#", "faldon", lambda x, y: "#" if (x + y) % 3 else "@")
        c.poli([(nx - 6, ny + 1), (nx + 6, ny + 1), (nx + 6, ny + 7), (cx + 5, cy), (cx - 4, cy), (nx - 6, ny + 7)], "@", "peto",
               lambda x, y: "S" if x < nx - 1 else "@" if x < nx + 3 else "#")
        c.linea((cx - 4, cy - 1), (cx + 5, cy - 1), "e", "_cinto")
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        culo = (mt[0] - ux * 5, mt[1] - uy * 5); cab = (mt[0] + ux * 11, mt[1] + uy * 11)
        asta(c, culo, cab)
        for k in range(-1, 3):
            for j in range(1, 4): c.pon(cab[0] - ux * k + vx * j, cab[1] - uy * k + vy * j, "S" if j == 3 else "H", "arma")
        c.pon(cab[0] + ux, cab[1] + uy, "S", "arma")
        if f == "a2": EF.media_luna(c, mt, 13, a - 1.3, a, 3.5); EF.impacto(c, cab[0] + vx * 2, cab[1] + vy * 2, 4)
    def encima(c, p, f):
        nx, ny = p["cuello"]
        ade = {"a2": -1, "a1": 2}.get(f, 0); baja = {"a1": 4, "a2": 4}.get(f, 0)
        escudo_torre(c, nx + 8 + ade, ny + 3 + baja)
        if f == "a1":                                                              # el escudo se clava en el suelo
            x0 = nx + 10 + ade; EF.impacto(c, x0, 37, 3, cols=((236, 226, 200), (190, 176, 150), (130, 120, 100)))
            for (dx, s_) in ((-3, 2), (4, 3)): EF.humo(c, (x0 + dx, 36), 2.2, semilla=s_, cols=((206, 194, 170), (160, 148, 124), (110, 100, 84)), fuerza=170)
    return a_pie({"ojo": OJO, "pierna": ("#", "d"), "brazo": ("@", "#"), "cabeza": CAPELINA, "ancla": (-4, -11), "bota": "dddd",
                  "lienzo": (44, 44), "desplaza": (2, 5), "escala": 1.2, "grueso": 1,
                  "torso": torso, "arma": arma, "arma_detras": True, "arma_delante_en": ("a2",), "encima": encima, "poses": CUERPO_GOLPE, "puno": "e",
                  "manos": {"idle": ((19, 27), (26, 24)), "w1": ((20, 28), (26, 25)), "w2": ((19, 27), (25, 24)),
                            "a0": ((14, 12), (25, 24)), "a1": ((14, 13), (27, 27)), "a2": ((27, 22), (28, 25))}})

# --------------------------------------------------------------------------------------------- Rastreador
PIEL_LOBO = ["..k.....k..",
             ".k^k...k^k.",
             ".k^^kkk^^k.",
             "k^^^^^^^^(k",
             "k^^k/o/o/(k",
             "k^^k/////(k",
             ".k^^kkkk((k",
             "..k^^((((k.",
             "...kkkkkk.."]

def rastreador():
    """Rastreador: la piel de lobo sobre la cabeza y los hombros, agachado y al acecho; dos cuchillos de desollar. Se
    escurre a ras de suelo; salta y desuella con los dos."""
    AGACHADO = dict(cadera=(19, 29), cuello=(22, 20), rodilla_t=(15, 33), pie_t=(11, 37), rodilla_d=(25, 31), pie_d=(27, 37))
    POS = {"idle": AGACHADO,
           "w1": dict(AGACHADO, rodilla_d=(26, 32), pie_d=(30, 37), rodilla_t=(15, 33), pie_t=(10, 36)),
           "w2": dict(AGACHADO, rodilla_t=(22, 32), pie_t=(25, 37), rodilla_d=(20, 33), pie_d=(15, 36)),
           "a0": dict(cadera=(18, 30), cuello=(19, 21), rodilla_t=(14, 33), pie_t=(10, 37), rodilla_d=(23, 32), pie_d=(25, 37)),
           "a1": dict(cadera=(22, 28), cuello=(27, 20), rodilla_t=(16, 32), pie_t=(11, 37), rodilla_d=(28, 31), pie_d=(31, 37)),
           "a2": dict(cadera=(23, 28), cuello=(28, 20), rodilla_t=(17, 32), pie_t=(12, 37), rodilla_d=(29, 31), pie_d=(32, 37))}
    def capa(c, p, f):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; vuelo = {"a1": 3, "a2": 4, "w1": 1, "w2": 1}.get(f, 0)
        c.poli([(nx - 4, ny), (nx + 3, ny - 1), (cx + 2, cy + 1), (cx - 4, cy + 3), (cx - 11 - vuelo, cy + 4 - vuelo), (cx - 8, cy - 3)], "^", "piel",
               lambda x, y: "^" if (x + y) % 5 else "(")
        c.pon(cx - 11 - vuelo, cy + 5 - vuelo, "(", "piel")
    def cuchillo(c, m, a):
        for k in range(1, 5): c.pon(m[0] + math.cos(a) * k, m[1] + math.sin(a) * k, "H" if k < 3 else "S", "arma")
        c.pon(m[0] - math.cos(a), m[1] - math.sin(a), "e", "arma")
    CUERDA = (196, 176, 128)
    def red(c, cx, cy, w, h, al=220):
        """la red de caza: un rombo de cuerdas cruzadas, con los plomos en las puntas"""
        for i in range(-w, w + 1, 2):
            for t in range(-h, h + 1):
                for s_ in (1, -1):
                    x = cx + i + s_ * t * w / (2 * h); y = cy + t
                    if abs(x - cx) / w + abs(y - cy) / h <= 1.05: EF.fx(c, x, y, CUERDA, al)
        for (dx, dy) in ((-w, 0), (w, 0), (0, -h), (0, h)): EF.fx(c, cx + dx, cy + dy, (90, 90, 96), 255)
    def arma(c, p, f, mt, md):
        # el cazador de monstruos no salta a ciegas: le echa la red encima y, con la presa enredada, la desuella
        a = {"a0": 1.3, "a1": 0.9, "a2": 0.3}.get(f, -0.4)
        cuchillo(c, md, a)
        if f in ("idle", "w1", "w2"): cuchillo(c, mt, a + 0.4)
        if f == "a0": c.rejilla(mt[0] - 1, mt[1] - 1, ["(^(", "^(^", "(^("], "red")          # la red recogida en la mano
        if f == "a1": red(c, mt[0] + 8, mt[1] - 2, 5, 4, 250)                                  # la red, abierta en el aire
        if f == "a2":
            red(c, md[0] + 7, md[1] - 1, 5, 5, 235); EF.media_luna(c, md, 7, -1.0, 0.4, 2.5); EF.impacto(c, md[0] + 6, md[1] + 1, 3)
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("(", "|"), "cabeza": PIEL_LOBO, "ancla": (-4, -9),
                  "torso": torso_simple("(", "|", cinto=True), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "~",
                  "manos": {"idle": ((22, 27), (28, 25)), "w1": ((23, 27), (29, 25)), "w2": ((22, 26), (28, 24)),
                            "a0": ((20, 29), (24, 27)), "a1": ((31, 20), (27, 25)), "a2": ((28, 26), (32, 24))}})

# --------------------------------------------------------------------------------------------- Ballestero pesado
CELADA = ["...kkkkk...",
          "..k@@@@#k..",
          ".k@SS@@##k.",
          ".k@S@@@##k.",
          "kkkkkkkkkkk",
          "k@k/o//o/kk",
          "kkkkkkkkkkk",
          ".k@@@@@@#k.",
          ".k@@@@@##k.",
          "..kkkkkkk.."]

def ballestero_pesado():
    """Ballestero pesado: celada cerrada, armadura azulada y cota de malla; la ballesta de torno, grande y lenta. Apunta
    con la culata al hombro, dispara (el virote grueso sale) y gira el torno para volver a cargar."""
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(17, 32), pie_t=(14, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"a0": FIRME, "a1": dict(FIRME, cuello=(19, 17)), "a2": dict(FIRME, cuello=(20, 18))}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 4, ny), (nx - 1, ny), (nx - 5, ny + 4)], "@", "torso",
               lambda x, y: "m" if (x + y) % 2 and y > ny + 3 else ("@" if x < (cx + nx) / 2 else "#"))
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), "e", "_cinto")
    def arma(c, p, f, mt, md):
        if f in ("a0", "a1", "a2"):
            y = md[1]; x0, x1 = mt[0] - 4, md[0] + 5
            c.linea((x0, y), (x1, y), "W", "arma"); c.linea((x0, y + 1), (x1 - 2, y + 1), "w", "arma")
            for k in range(-5, 6): c.pon(x1 - abs(k) * 0.3, y + k, "S" if abs(k) < 5 else "s", "arma")
            c.rejilla(x0 - 3, y, ["kk", "dk", "kk"], "torno")
            if f == "a0": c.linea((x1 - 1, y - 5), (x1 - 7, y), "p", "_cuerda"); c.linea((x1 - 1, y + 5), (x1 - 7, y), "p", "_cuerda"); c.linea((x1 - 7, y - 1), (x1 + 2, y - 1), "H", "_virote")
            else: c.linea((x1 - 1, y - 5), (x1 - 1, y + 5), "p", "_cuerda")
            if f == "a1": EF.virote(c, x1 + 12, y - 1, 0, pesado=True)                # el virote grueso de torno
            if f == "a2": EF.impacto(c, x1 + 13, y - 1, 3)
            if f == "a2":
                c.linea((x0 - 3, y - 3), (x0 - 1, y + 1), "d", "_manivela")
        else:
            a = 0.55; ux, uy = math.cos(a), math.sin(a)
            c.linea((md[0] - ux * 6, md[1] - uy * 6), (md[0] + ux * 6, md[1] + uy * 6), "W", "arma")
            tip = (md[0] + ux * 6, md[1] + uy * 6)
            for k in range(-4, 5): c.pon(tip[0] + uy * k, tip[1] - ux * k, "S", "arma")
    return a_pie({"ojo": OJO, "pierna": ("#", "d"), "brazo": ("@", "#"), "cabeza": CELADA, "ancla": (-5, -12), "bota": "ddd", "grueso": 0.5,
                  "torso": torso, "arma": arma, "arma_encima": True, "poses": POS, "flex": (-1, 1), "puno": "d",
                  "manos": {"idle": ((20, 26), (25, 25)), "w1": ((21, 26), (26, 25)), "w2": ((20, 25), (25, 24)),
                            "a0": ((22, 19), (28, 19)), "a1": ((22, 19), (28, 19)), "a2": ((20, 20), (27, 20))}})

# --------------------------------------------------------------------------------------------- Halconero
PAL.update({"{": (122, 88, 56), "}": (226, 210, 176)})          # el halcón: dorso pardo, pecho crema moteado
HALCON = {"posado": ["..kk..", ".k{{kk", ".k{}og", "k{{}}k", "k{}}}k", ".k{{k.", "..jj.."],
          "vuela": ["kk.......kk", "k{k.....k{k", ".k{kk.kk{k.", "..k{}}}og..", "...k{{{k...", "....kjk...."],
          "ataca": ["kkk......", "k{{k.....", ".k{{kkk..", "..k{}}}og", ".k{{}}kk.", "k{{k.j.j.", "kkk......"]}

def halconero():
    """Halconero: capucha verde, embozo, el guante de cuero grueso con el halcón posado. Camina con el puño en alto;
    alza el brazo, el halcón sale volando y cae sobre la presa con las garras por delante."""
    def arma(c, p, f, mt, md):
        x, y = md
        c.rejilla(x - 1, y - 1, ["LL", "LL"], "guante")
        if f in ("idle", "w1", "w2", "a0"): c.rejilla(x - 1, y - 5, HALCON["posado"], "halcon")
        elif f == "a1": c.rejilla(x + 3, y - 8, HALCON["vuela"], "halcon"); EF.velocidad(c, (x + 4, y - 6), -0.6, 7)
        else:                                            # el halcón cae con las garras por delante y desgarra
            c.rejilla(x + 8, y - 3, HALCON["ataca"], "halcon"); EF.velocidad(c, (x + 9, y - 2), -0.3, 7)
            EF.media_luna(c, (x + 12, y - 2), 4, -1.0, 1.0, 2)
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]; vu = {"w1": 1, "w2": 2}.get(f, 0)
        c.poli([(nx - 3, ny), (nx + 1, ny), (cx - 1, cy + 6), (cx - 7 - vu, cy + 7), (cx - 6, cy)], "=", "capa", lambda x, y: "=" if x > cx - 5 else "+")
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(21, 17)), "a2": dict(cuello=(22, 17), cadera=(21, 27))}
    POS.update({"w1": zancada("d"), "w2": zancada("t")})
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("+", "="), "cabeza": capucha("+", "="), "ancla": (-5, -12), "lienzo": (50, 40),
                  "torso": torso_simple("+", "="), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "L",
                  "manos": {"idle": ((19, 26), (29, 19)), "w1": ((19, 27), (29, 20)), "w2": ((18, 26), (28, 19)),
                            "a0": ((18, 25), (32, 15)), "a1": ((18, 25), (30, 15)), "a2": ((18, 25), (29, 18))}})

# --------------------------------------------------------------------------------------------- Curandero de cacería (sanador)
def curandero():
    """Curandero de cacería: capucha verde oliva, embozo, la bolsa de hierbas y el cuchillo de desollar al cinto; vendas
    manchadas. Es sanador y no ataca: sus tres fotogramas de acción son curar: machaca las hierbas, las aplica con la
    venda y suben motas verdes."""
    def torso(c, p):
        torso_simple("+", "=")(c, p)
        cx, cy = p["cadera"]; c.pon(cx + 2, cy - 1, "H", "_cuchillo"); c.pon(cx + 3, cy, "S", "_cuchillo")
    def capa(c, p, f):
        cx, cy = p["cadera"]; c.rejilla(cx - 7, cy - 2, [".k.", "kLk", "k<l", ".k."], "bolsa")
    def arma(c, p, f, mt, md):
        x, y = md
        c.rejilla(x - 1, y - 1, [">>", ">q"], "venda")
        if f == "a0":
            for (dx, dy) in ((1, -2), (2, -3)): EF.fx(c, x + dx, y + dy, (170, 240, 130))
        if f in ("a1", "a2"):
            for k in range({"a1": 5, "a2": 8}[f]): c.pon(x + 2 + k, y + (k // 3), ">" if k % 2 else "q", "_venda")
        if f == "a2":                                    # al curar, suben motas verdes
            for (dx, dy) in ((4, -3), (7, -5), (10, -2), (6, -8), (11, -6)):
                EF.fx(c, x + dx, y + dy, EF.VERDE[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, x + dx + ex, y + dy + ey, EF.VERDE[1], 160)
    POS = {"a0": dict(cuello=(21, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(22, 17), cadera=(21, 27)),
           "w1": zancada("d"), "w2": zancada("t")}
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("+", "="), "cabeza": capucha("=", "|"), "ancla": (-5, -12),
                  "torso": torso, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "~",
                  "manos": {"idle": ((19, 25), (26, 24)), "w1": ((19, 26), (26, 25)), "w2": ((18, 25), (25, 24)),
                            "a0": ((22, 22), (25, 21)), "a1": ((20, 22), (28, 20)), "a2": ((20, 22), (29, 21))}})

# --------------------------------------------------------------------------------------------- Maestro Cazador
def maestro():
    """Maestro Cazador: sombrero de ala ancha, el abrigo largo de cuero rojo pardo hasta la rodilla y, al cinto, la cabeza
    cortada de un monstruo; el machete de monte. Pasea despacio; carga el golpe por encima del hombro y tajo abajo."""
    # el golpe de gracia del cazador de monstruos: se agacha, salta y cae sobre la bestia clavando el machete de punta
    ANG = {"idle": -1.2, "w1": -1.15, "w2": -1.25, "a0": 1.45, "a1": 1.5, "a2": 1.35}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 5, ny), (nx + 4, ny), (cx + 5, cy + 6), (cx - 6, cy + 6)], "!", "abrigo", lambda x, y: "!" if x < (cx + nx) / 2 else "?")
        c.linea((nx + 1, ny + 1), (cx + 1, cy + 5), "?", "_abertura")
        c.linea((cx - 5, cy - 1), (cx + 4, cy - 2), "e", "_cinto")
        c.rejilla(cx - 7, cy - 1, [".kk.", "k((k", "k(ok", ".kOk"], "cabeza_monstruo")
    def arma(c, p, f, mt, md):
        mandoble(c, md, ANG[f], 9); a = ANG[f]
        tip = (md[0] + math.cos(a) * 12, md[1] + math.sin(a) * 12)
        if f == "a1":                                                               # en el aire, cayendo
            EF.velocidad(c, (tip[0], tip[1] - 2), 1.5, 7, 2)
        if f == "a2":                                                               # la punta se clava y revienta el suelo
            EF.impacto(c, tip[0], tip[1], 5)
            for (dx, s_) in ((-4, 3), (4, 4)): EF.humo(c, (tip[0] + dx, tip[1]), 2.4, semilla=s_, cols=((206, 194, 170), (160, 148, 124), (110, 100, 84)), fuerza=180)
    POS = dict(CUERPO_GOLPE)
    POS["a0"] = dict(cadera=(19, 31), cuello=(21, 22), rodilla_d=(25, 31), pie_d=(26, 37), rodilla_t=(15, 33), pie_t=(13, 37))   # agachado
    POS["a1"] = dict(cadera=(22, 24), cuello=(24, 14), rodilla_d=(27, 27), pie_d=(27, 32), rodilla_t=(19, 29), pie_t=(16, 33))   # en el aire
    POS["a2"] = dict(cadera=(22, 31), cuello=(25, 22), rodilla_d=(26, 31), pie_d=(28, 37), rodilla_t=(17, 34), pie_t=(13, 37))   # cae
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("!", "?"), "cabeza": SOMBRERO_ALA, "ancla": (-6, -13), "bota": "eee",
                  "torso": torso, "arma": arma, "arma_encima": True, "poses": POS, "puno": "~",
                  "manos": {"idle": ((22, 25), (26, 22)), "w1": ((22, 26), (26, 23)), "w2": ((22, 26), (26, 23)),
                            "a0": ((26, 26), (27, 25)), "a1": ((29, 18), (30, 17)), "a2": ((30, 26), (31, 25))}})

# --------------------------------------------------------------------------------------------- Lancero de jabalíes
def lancero():
    """Lancero de jabalíes: capelina, embozo, la brigantina azul oscuro con sus remaches; la lanza de cruceta, larga, para
    frenar la carga de las bestias. Avanza en fila; se planta, clava el regatón y recibe la carga con la punta baja."""
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 4, ny), (nx - 1, ny), (nx - 5, ny + 4)], "#", "torso",
               lambda x, y: "G" if (x + 2 * y) % 5 == 0 else ("#" if x < (cx + nx) / 2 else "/"))
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), "e", "_cinto")
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        lanza_jabali(c, (mt[0] - ux * 14, mt[1] - uy * 14), (md[0] + ux * 6, md[1] + uy * 6), a)
        tip = (md[0] + ux * 11, md[1] + uy * 11)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
    POS = dict(CUERPO_ESTOCADA)
    POS["a2"] = dict(cadera=(21, 29), cuello=(23, 19), rodilla_d=(26, 32), pie_d=(29, 37), rodilla_t=(16, 34), pie_t=(11, 37))   # se planta
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("#", "/"), "cabeza": CAPELINA, "ancla": (-4, -11), "bota": "eee",
                  "torso": torso, "arma": arma, "poses": POS, "puno": "~",
                  "manos": {"idle": ((21, 25), (26, 21)), "w1": ((21, 26), (26, 22)), "w2": ((20, 25), (25, 21)),
                            "a0": ((15, 26), (21, 24)), "a1": ((21, 26), (28, 23)), "a2": ((22, 27), (29, 26))}})

# --------------------------------------------------------------------------------------------- los jinetes
SOMBRERO_MONTERO = ["......kk....",
                    "....kk)k....",
                    "...k$$$$k...",
                    "kkk$$$$$$kk.",
                    "k$$$$$$$$$$k",
                    "..k/o//o/k..",
                    "..k//////k..",
                    "...k////k...",
                    "....kkkk...."]

def perro(c, f, x0, y0):
    """el perro de presa de la jauría, corriendo a ras de suelo; en el ataque salta y muerde"""
    salto = {"a1": -4, "a2": -2}.get(f, 0); dx = {"a1": 4, "a2": 7}.get(f, 0); fase = {"w1": 1, "w2": -1}.get(f, 0)
    x, y = x0 + dx, y0 + salto
    c.poli([(x, y), (x + 9, y - 1), (x + 10, y + 3), (x + 1, y + 4)], ")", "perro", lambda xx, yy: ")" if yy < y + 2 else "&")
    c.rejilla(x + 8, y - 3, [".kk..", "k))kk", "k)o))k", ".k))k.", "..kk.."], "perro_cabeza")
    if f == "a2": c.rejilla(x + 13, y, ["P.", ".P"], "_dientes")
    c.linea((x, y), (x - 3, y - 2 + fase), "&", "perro_cola")
    for (px_, s) in ((x + 1, fase), (x + 8, -fase)):
        c.linea((px_, y + 4), (px_ - s * 2, y + 7), "&", "perro_pata"); c.linea((px_ + 1, y + 4), (px_ + 1 + s * 2, y + 7), ")", "perro_pata")

def montero():
    """Montero: caballo tordo; el jinete de sombrero con pluma, embozo y casaca verde con la lanza de monte; a su lado
    corre el perro de presa. Galopa con la jauría; en el ataque el perro salta y muerde y el montero baja la lanza."""
    fotos = {}
    LANZA = {"idle": (-1.0, (31, 17)), "w1": (-0.9, (31, 17)), "w2": (-0.95, (31, 16)), "a0": (-1.2, (31, 15)), "a1": (-0.25, (32, 17)), "a2": (-0.1, (33, 18))}
    for f in FOTOS:
        c = Lienzo(58, 48, OJO, EQ); c.fuerte = ("lanza", "brazo", "mano", "perro")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "S", "s", "d", "d", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(22, 20), (32, 20), (33, 26), (21, 26)]), "T", "manta", lambda x, y: "T" if y < 24 + dy else "t")
        c.tramo((27, 21 + dy), (31, 26 + dy), 3, "&", "|", "pierna_j")
        c.poli(g([(23, 12), (30, 11), (32, 16), (30, 22), (24, 22), (22, 16)]), "+", "jinete", lambda x, y: "+" if x < 27 else "=")
        c.rejilla(21, 2 + dy, SOMBRERO_MONTERO, "cabeza")
        ang, mano = LANZA[f]; mano = (mano[0], mano[1] + dy); ux, uy = math.cos(ang), math.sin(ang)
        lanza_jabali(c, (mano[0] - ux * 10, mano[1] - uy * 10), (mano[0] + ux * 16, mano[1] + uy * 16), ang)
        tip = (mano[0] + ux * 21, mano[1] + uy * 21)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 12)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
        brazo(c, (28, 14 + dy), ik((28, 14 + dy), mano, 3.5, 3.5, 1), mano, "+", "=", "brazo_d", "~")
        perro(c, f, 38, 38)
        fotos[f] = c.imagen()
    return fotos

def ballestero_montado():
    """Ballestero montado: caballo de monte castaño, el jinete de capucha parda y casaca azul; la ballesta ligera. Al paso,
    la ballesta en el regazo; para atacar la sube al hombro, apunta por delante y dispara."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("arma", "brazo", "mano")
        dy = {"w2": 1}.get(f, 0)
        caballo(c, f, "4", "5", "e", "e", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(22, 20), (32, 20), (33, 26), (21, 26)]), "T", "manta", lambda x, y: "T" if y < 24 + dy else "t")
        c.tramo((27, 21 + dy), (31, 26 + dy), 3, "&", "|", "pierna_j")
        c.poli(g([(24, 12), (31, 11), (33, 16), (31, 22), (25, 22), (23, 16)]), "@", "jinete", lambda x, y: "@" if x < 28 else "#")
        c.rejilla(23, 3 + dy, capucha("&", "|"), "cabeza")
        alto = f in ("a0", "a1", "a2")
        y = 13 + dy if alto else 19 + dy; x0, x1 = (29, 40) if alto else (27, 36)
        c.linea((x0, y), (x1, y), "W", "arma"); c.linea((x0, y + 1), (x1 - 2, y + 1), "w", "arma")
        for k in range(-3, 4): c.pon(x1 - abs(k) * 0.4, y + k, "S", "arma")
        if f == "a0": c.linea((x1 - 1, y - 3), (x1 - 5, y), "p", "_cuerda"); c.linea((x1 - 1, y + 3), (x1 - 5, y), "p", "_cuerda")
        if f == "a1": EF.virote(c, x1 + 11, y - 1, 0)
        if f == "a2": EF.impacto(c, x1 + 12, y - 1, 3)
        brazo(c, (30, 14 + dy), ik((30, 14 + dy), (x1 - 4, y + 1), 3.5, 3.5, 1), (x1 - 4, y + 1), "@", "#", "brazo_d", "~")
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Alanceador de caza", alanceador), ("cazador", "Batidor de caza", batidor_caza), ("arcanista", "Alquimista", alquimista),
          ("paladin", "Escudero de cacería", escudero_caceria), ("picaro", "Rastreador", rastreador), ("ballestero", "Ballestero pesado", ballestero_pesado),
          ("halconero", "Halconero", halconero), ("curandero", "Curandero de cacería", curandero), ("lider", "Maestro Cazador", con_habilidad(maestro, FAC)),
          ("piquero", "Lancero de jabalíes", lancero), ("jinete", "Montero", montero), ("hostigador", "Ballestero montado", ballestero_montado)]

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = [(k, n, f()) for k, n, f in TROPAS if not pedidos or k in pedidos]
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista); print("ok", FAC, [k for k, _, _ in lista])
