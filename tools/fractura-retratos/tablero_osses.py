"""El Trono de Ceniza (Osses) en el tablero: seis fotogramas por tropa (ocho los voladores), con tablero_anim.py.
No muertos y monstruos: los caminantes arrastran los pies y golpean torpes, los esqueletos van rígidos y traquetean,
los necrófagos van agachados y se lanzan de golpe, las abominaciones y el coloso pesan.
Uso: python tablero_osses.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tropas_px import PAL
import efectos as EF

FAC = "trono-de-ceniza"
OJO = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
PAL.update({"%": (112, 128, 104), "&": (78, 92, 74), "+": (214, 204, 170), "=": (160, 148, 118), "*": (150, 255, 120),
            "~": (40, 36, 42), "^": (64, 58, 68), "!": (140, 52, 48), "?": (96, 34, 34), "@": (122, 78, 46), "<": (196, 214, 204),
            ">": (132, 152, 146), "#": (52, 60, 52), "$": (92, 84, 72), "|": (34, 30, 40), "/": (70, 66, 78),
            "ŝ": (104, 96, 124), "Ş": (138, 130, 160)})          # pizarra violácea y su filo de luz (el peto de Ceniza Coronada)

# --------------------------------------------------------------------------------------------- Caminante
CABEZA_CAMINANTE = ["...kkkkk...",
                    "..kSSSssk..",
                    ".kSSSSSssk.",
                    "kkkkkkkkkkk",
                    ".k%%%%%&k..",
                    ".k%ok%o&k..",
                    ".k%%%&&&k..",
                    ".k%kkkk&k..",
                    "..k%&&&k..."]

ARRASTRA = {"idle": dict(cuello=(22, 18)),                                         # encorvado, la cabeza adelantada
            "w1": dict(cuello=(23, 18), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(17, 33), pie_t=(14, 37)),
            "w2": dict(cuello=(22, 19), cadera=(20, 28), rodilla_d=(21, 33), pie_d=(20, 37), rodilla_t=(19, 32), pie_t=(22, 36)),
            "a0": dict(cuello=(20, 17), rodilla_d=(23, 32), pie_d=(25, 37), rodilla_t=(17, 32), pie_t=(14, 37)),
            "a1": dict(cuello=(24, 18), cadera=(21, 28), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(17, 33), pie_t=(13, 37)),
            "a2": dict(cuello=(25, 20), cadera=(21, 28), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(17, 33), pie_t=(13, 37))}

def caminante():
    """Caminante: cadáver con el capacete y el jubón con que murió; la piel gris verdosa. Arrastra los pies, encorvado,
    con el brazo de atrás colgando hacia delante; alza la espada oxidada y la deja caer de un golpe torpe."""
    # el muerto no alza la espada: la arrastra por detrás y la sube de un tirón, de abajo arriba, con el brazo desencajado
    # (en el codo asoma la luz verde que lo mueve), y cae de un golpe seco
    ANG = {"idle": 0.9, "w1": 0.8, "w2": 1.0, "a0": 2.6, "a1": -1.1, "a2": 0.8}
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a)
        c.linea(md, (md[0] + ux * 9, md[1] + uy * 9), "@", "arma"); c.linea((md[0] + 1, md[1]), (md[0] + ux * 9 + 1, md[1] + uy * 9), "s", "arma")
        c.pon(md[0] - uy * 2, md[1] + ux * 2, "e", "arma"); c.pon(md[0] + uy * 2, md[1] - ux * 2, "e", "arma")
        if f == "a0": EF.humo(c, (md[0] - 6, md[1] + 7), 2, semilla=2, cols=((186, 176, 160), (140, 130, 114), (100, 92, 80)), fuerza=150)   # la punta raspa el suelo
        if f in ("a1", "a2"):
            hx, hy = p["cuello"][0] + 2, p["cuello"][1] + 5; mx, my = (hx + md[0]) / 2, (hy + md[1]) / 2
            EF.brillo(c, (mx, my), 1.8, ((210, 255, 190), (150, 255, 120), (80, 170, 70))[1], 190)
        if f == "a1": EF.media_luna(c, md, 10, a + 1.3, a, 3)
        if f == "a2": EF.impacto(c, md[0] + ux * 10, md[1] + uy * 10, 4)
    def torso(c, p):
        torso_simple("R", "r")(c, p)
        cx, cy = p["cadera"]
        for (dx, dy) in ((-3, 2), (2, 1), (-1, 3)): c.pon(cx + dx, cy + dy, "q", "_jirones")
    return a_pie({"ojo": OJO("#9af27a"), "pierna": ("$", "e"), "brazo": ("%", "&"), "cabeza": CABEZA_CAMINANTE, "ancla": (-4, 0),
                  "torso": torso, "arma": arma, "poses": ARRASTRA, "puno": "&",
                  "manos": {"idle": ((26, 25), (25, 27)), "w1": ((27, 24), (25, 28)), "w2": ((26, 26), (24, 27)),
                            "a0": ((25, 24), (17, 28)), "a1": ((27, 25), (30, 19)), "a2": ((27, 27), (30, 25))}})

# --------------------------------------------------------------------------------------------- Legión de huesos
CABEZA_LEGION = ["...kkk....",
                 "..k///k...",
                 ".k//|||k..",
                 "k//|kkkk..",
                 "k/|k++=kk.",
                 "k/k+ko+okk",
                 "k/k%++==k.",
                 ".kk+k+k+k.",
                 "..kk=+=k.."]

def torso_costillas(c, p, hueso="+", sombra="="):
    """caja de costillas de esqueleto: columna, costillas en arco y la pelvis"""
    cx, cy = p["cadera"]; nx, ny = p["cuello"]
    c.linea((nx, ny), (cx, cy), sombra, "columna")
    for k in range(4):
        t = (k + 1) / 5; x = nx + (cx - nx) * t; y = ny + 1 + (cy - ny - 2) * t
        w = 4 - (k // 2)
        c.linea((x - w, y + 1), (x + w, y + 1), hueso, "costillas"); c.pon(x - w, y + 2, sombra, "costillas"); c.pon(x + w, y + 2, sombra, "costillas")
    c.poli([(cx - 3, cy - 1), (cx + 3, cy - 1), (cx + 2, cy + 2), (cx - 2, cy + 2)], hueso, "pelvis", lambda x, y: hueso if x < cx else sombra)

def torso_legion(c, p):
    """carne gris con un costado abierto (las costillas de hueso asoman) y la túnica negra hecha jirones"""
    cx, cy = p["cadera"]; nx, ny = p["cuello"]
    c.poli([(cx - 4, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 3, ny), (nx - 1, ny), (nx - 4, ny + 4)], "%", "torso", lambda x, y: "%" if x < (cx + nx) / 2 else "&")
    for k in range(3):
        y = ny + 3 + k * 2; x = nx + (cx - nx) * (k + 1) / 5
        c.linea((x, y), (x + 3, y), "+", "_costilla"); c.pon(x + 3, y + 1, "=", "_costilla")
    c.poli([(cx - 5, cy - 2), (cx + 4, cy - 3), (cx + 5, cy + 4), (cx + 2, cy + 2), (cx, cy + 5), (cx - 2, cy + 2), (cx - 5, cy + 4)], "/", "jirones", lambda x, y: "/" if x < cx else "|")
    c.poli([(nx - 4, ny), (nx + 2, ny), (nx - 1, ny + 4), (nx - 5, ny + 5)], "/", "capucha_espalda", lambda x, y: "|")

def legion():
    """Legión de huesos: capucha negra rota, carne gris con las costillas al aire, túnica hecha jirones y espada oxidada. Rígido, traqueteando: el paso es corto y seco. Ataca
    con un tajo de lado a lado, todo el cuerpo gira con la espada."""
    ANG = {"idle": -1.0, "w1": -0.9, "w2": -1.1, "a0": 3.0, "a1": -0.05, "a2": 0.9}
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a)
        c.linea(md, (md[0] + ux * 10, md[1] + uy * 10), "@", "arma"); c.linea((md[0] + uy * 0.8, md[1] - ux * 0.8), (md[0] + ux * 9, md[1] + uy * 9), "s", "arma")
        c.linea((md[0] - uy * 2, md[1] + ux * 2), (md[0] + uy * 2, md[1] - ux * 2), "e", "arma")
        if f == "a1": EF.media_luna(c, md, 11, a + 1.3, a, 3)                       # el tajo de lado, a la cintura
        if f == "a2":
            EF.media_luna(c, md, 11, a + 1.2, a, 3.5, alfa=210); EF.impacto(c, md[0] + ux * 11, md[1] + uy * 11, 3)
            cx, cy = p["cadera"]                                                    # traquetea: le saltan astillas de hueso
            for (dx, dy) in ((-3, -6), (-5, -3), (-2, -9)): EF.fx(c, cx + dx, cy + dy, (236, 228, 200), 230); EF.fx(c, cx + dx - 1, cy + dy + 1, (160, 148, 118), 170)
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]
        c.poli([(nx - 5, ny), (nx + 3, ny), (nx + 2, ny + 4), (nx - 1, ny + 6), (nx - 4, ny + 5), (nx - 6, ny + 7)], "$", "capa_rota", lambda x, y: "$" if x < nx else "@")
    POS = {"w1": dict(rodilla_d=(22, 32), pie_d=(25, 37), rodilla_t=(18, 32), pie_t=(16, 37), cuello=(21, 16)),
           "w2": dict(rodilla_d=(23, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37), cuello=(21, 17)),
           "a0": dict(cuello=(18, 17), cadera=(19, 27)), "a1": dict(cuello=(24, 17), cadera=(21, 27), rodilla_d=(26, 32), pie_d=(28, 37)),
           "a2": dict(cuello=(24, 18), cadera=(21, 28), rodilla_d=(26, 32), pie_d=(29, 37), rodilla_t=(16, 33), pie_t=(12, 37))}
    return a_pie({"ojo": OJO("#9af27a"), "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": CABEZA_LEGION, "ancla": (-5, 0), "bota": "&&", "grueso": -1.2,
                  "torso": torso_legion, "arma": arma, "poses": POS, "puno": "&",
                  "manos": {"idle": ((18, 25), (27, 22)), "w1": ((19, 24), (27, 21)), "w2": ((17, 25), (26, 22)),
                            "a0": ((15, 23), (15, 25)), "a1": ((19, 23), (29, 22)), "a2": ((19, 24), (29, 25))}})

# --------------------------------------------------------------------------------------------- Lancero sin carne
CABEZA_LANCERO = ["....kkkk....",
                  "...k@@@@k...",
                  "kkk@@@@@@kkk",
                  "k@@@@@@@@@@k",
                  ".kkk+++=kkk.",
                  "...k+kk=k...",
                  "...k+ok=k...",
                  "...k+++=k...",
                  "...k+k+k....",
                  "....k=k....."]

def lancero():
    """Lancero sin carne: esqueleto alto con sombrero de ala y la pica oxidada. Rígido: avanza con la pica en alto y
    empuja la estocada con todo el cuerpo recto, como un poste que se inclina."""
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 12, mt[1] - uy * 12); punta = (md[0] + ux * 6, md[1] + uy * 6)
        asta(c, culo, punta, "$", "e"); punta_acero(c, punta, a, 4)
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 11)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
    POS = dict(CUERPO_ESTOCADA)
    POS["idle"] = dict(cuello=(20, 15)); POS["w1"] = dict(zancada("d"), cuello=(20, 16)); POS["w2"] = dict(zancada("t"), cuello=(20, 16))
    return a_pie({"ojo": OJO("#9af27a"), "pierna": ("+", "="), "brazo": ("+", "="), "cabeza": CABEZA_LANCERO, "ancla": (-6, 0), "bota": "==", "grueso": -1.6,
                  "torso": torso_costillas, "arma": arma, "poses": POS, "puno": "=",
                  "manos": {"idle": ((21, 25), (24, 16)), "w1": ((21, 26), (24, 17)), "w2": ((20, 25), (23, 16)),
                            "a0": ((15, 26), (21, 24)), "a1": ((21, 26), (28, 23)), "a2": ((24, 25), (31, 23))}})

# --------------------------------------------------------------------------------------------- necrófagos: Acechador y Carroñero
CABEZA_NECROFAGO = ["k.......k",
                    "&k.kkk.k&",
                    ".&k%%%k&.",
                    ".k%%%%%%k",
                    "k%%ko%ko&",
                    "k%%%%%%%&",
                    ".k%kkkkk&",
                    ".k%+k+k&k",
                    "..kkkkkk."]

AGACHADO = dict(cadera=(18, 29), cuello=(23, 21), rodilla_t=(14, 33), pie_t=(11, 37), rodilla_d=(24, 31), pie_d=(26, 37))

def torso_flaco(c, p):
    cx, cy = p["cadera"]; nx, ny = p["cuello"]
    c.poli([(cx - 3, cy), (cx + 2, cy - 1), (nx + 3, ny + 2), (nx, ny - 1), (nx - 4, ny + 2)], "%", "torso", lambda x, y: "%" if x < (cx + nx) / 2 else "&")
    for k in range(3):                                                          # las costillas se marcan en la piel
        t = 0.3 + k * 0.2; x = nx + (cx - nx) * t; y = ny + (cy - ny) * t
        c.linea((x - 1, y), (x + 2, y), "&", "_costilla")
    c.poli([(cx - 3, cy - 1), (cx + 3, cy - 1), (cx + 3, cy + 2), (cx - 3, cy + 2)], "e", "taparrabos")

def acechador():
    """Acechador: necrófago encorvado y calvo, de orejas en punta, que lanza esquirlas de hueso. Se mueve agachado; para
    atacar se echa atrás con la esquirla y la lanza de un latigazo de brazo."""
    POS = {"idle": AGACHADO, "w1": dict(AGACHADO, rodilla_d=(26, 32), pie_d=(29, 37), pie_t=(10, 36)),
           "w2": dict(AGACHADO, rodilla_t=(21, 32), pie_t=(24, 37), rodilla_d=(20, 33), pie_d=(16, 36)),
           "a0": dict(AGACHADO, cuello=(20, 20)), "a1": dict(AGACHADO, cuello=(26, 21), cadera=(20, 29)), "a2": dict(AGACHADO, cuello=(26, 22), cadera=(20, 29))}
    def arma(c, p, f, mt, md):
        if f in ("idle", "w1", "w2", "a0"): c.rejilla(md[0], md[1] - 3, ["+", "+=", "="], "arma")
        if f == "a1":                                   # suelta las astillas de hueso
            EF.esquirlas(c, md[0] + 10, md[1] - 4, -0.4, estela=3)
        if f == "a2":                                   # vuelan con su estela y dan
            EF.esquirlas(c, 39, p["cuello"][1] - 1, 0, estela=7); EF.impacto(c, 42, p["cuello"][1] - 1, 3, cols=((236, 228, 200), (214, 204, 170), (160, 148, 118)))
    return a_pie({"ojo": OJO("#b6f26a"), "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": CABEZA_NECROFAGO, "ancla": (-3, 0), "bota": "&&",
                  "torso": torso_flaco, "arma": arma, "arma_encima": True, "poses": POS, "puno": "&",
                  "manos": {"idle": ((25, 29), (28, 26)), "w1": ((26, 29), (29, 27)), "w2": ((25, 28), (28, 25)),
                            "a0": ((24, 28), (15, 25)), "a1": ((26, 27), (31, 22)), "a2": ((26, 28), (33, 24))}})

def carronero():
    """Carroñero: necrófago flaco y rápido, de garras largas. Corre casi a cuatro patas, con las manos rozando el suelo;
    salta y desgarra con las dos zarpas."""
    BAJO = dict(cadera=(17, 28), cuello=(25, 24), rodilla_t=(13, 32), pie_t=(10, 37), rodilla_d=(22, 32), pie_d=(24, 37))
    POS = {"idle": BAJO, "w1": dict(BAJO, rodilla_d=(24, 32), pie_d=(28, 37), pie_t=(9, 36)),
           "w2": dict(BAJO, rodilla_t=(20, 32), pie_t=(23, 37), rodilla_d=(17, 33), pie_d=(13, 36)),
           "a0": dict(BAJO, cuello=(22, 26), cadera=(15, 31)),
           "a1": dict(cadera=(21, 26), cuello=(28, 19), rodilla_t=(15, 30), pie_t=(11, 35), rodilla_d=(25, 28), pie_d=(25, 33)),
           "a2": dict(cadera=(23, 27), cuello=(29, 21), rodilla_t=(17, 31), pie_t=(13, 36), rodilla_d=(28, 30), pie_d=(30, 36))}
    def zarpa(c, m, a, pieza, L=6):
        """tres garras de hueso abiertas en abanico desde los nudillos: gruesas en la base, curvas como uñas y afiladas
        en la punta, con aire entre una y otra para que se lean como garras y no como una rejilla"""
        HUESO, HUESO_S, PUNTA = (206, 196, 168), (140, 128, 104), (240, 236, 220)
        for k in (-1, 0, 1):
            g = a + k * (0.5 if L > 4 else 0.35)
            ux, uy = math.cos(g), math.sin(g); vx, vy = -uy, ux
            if (vx + vy) < 0: vx, vy = -vx, -vy                                  # la uña se curva hacia abajo y delante
            b = (m[0] + ux * 1.5, m[1] + uy * 1.5)
            mid = (b[0] + ux * L * 0.55, b[1] + uy * L * 0.55)
            tip = (mid[0] + ux * L * 0.35 + vx * L * 0.3, mid[1] + uy * L * 0.35 + vy * L * 0.3)
            c.tramo(b, mid, 1.9 if L > 4 else 1.5, HUESO, HUESO_S, pieza + str(k + 1))
            c.linea(mid, tip, HUESO, pieza + str(k + 1)); c.pon(tip[0], tip[1], PUNTA, pieza + str(k + 1))
    def arma(c, p, f, mt, md):
        ad = {"idle": 0.3, "w1": 0.2, "w2": 0.3, "a0": 2.6, "a1": 0.9, "a2": -0.15}[f]
        at = {"idle": 0.4, "w1": 0.3, "w2": 0.4, "a0": 2.8, "a1": -2.4, "a2": 0.7}[f]
        L = 3 if f in ("idle", "w1", "w2") else 6                               # al correr, las garras recogidas
        zarpa(c, mt, at, "garra_t", L); zarpa(c, md, ad, "garra_d", L)
        if f == "a1": EF.media_luna(c, (md[0] + 2, md[1]), 7, -1.4, 0.8, 2.5)      # el zarpazo de arriba abajo
        if f == "a2":                                                          # y el segundo, cruzado
            EF.media_luna(c, (md[0] + 2, md[1]), 7, 1.2, -0.9, 2.5); EF.media_luna(c, (md[0] + 3, md[1]), 7, -1.4, 0.8, 2, alfa=150)
    return a_pie({"ojo": OJO("#ff8a5a"), "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": CABEZA_NECROFAGO, "ancla": (-3, 0), "bota": "&&",
                  "torso": torso_flaco, "arma": arma, "arma_encima": True, "poses": POS, "puno": "&",
                  "manos": {"idle": ((27, 34), (31, 35)), "w1": ((30, 35), (33, 34)), "w2": ((26, 34), (29, 35)),
                            "a0": ((14, 28), (17, 29)), "a1": ((22, 17), (33, 22)), "a2": ((32, 25), (36, 21))}})

# --------------------------------------------------------------------------------------------- túnicas: Nigromante, Embalsamador, Eco
CAPIROTE_NIGROMANTE = ["....k....",
                       "...k~k...",
                       "...k~^k..",
                       "..k~~^k..",
                       "..k~~^^k.",
                       ".k~~~^^k.",
                       ".k~+++=k.",
                       "k~+ko+ok.",
                       "k~++==+k.",
                       "k~+k=k=k.",
                       ".k~~~~~k."]

def nigromante():
    """Nigromante de la Cátedra: toga negra y capirote, cara de calavera, báculo con calavera y llama verde. Camina
    lento; alza el báculo y suelta una llama verde por delante."""
    def arma(c, p, f, mt, md):
        top = (md[0] + 1, md[1] - 11); bot = (md[0] - 1, md[1] + 8)
        if f in ("a1", "a2"): top = (md[0] + 6, md[1] - 8); bot = (md[0] - 4, md[1] + 7)
        c.linea(bot, top, "@", "arma"); c.linea((bot[0] + 1, bot[1]), (top[0] + 1, top[1]), "e", "arma")
        c.rejilla(int(top[0]) - 1, int(top[1]) - 3, [".++.", "+ko+", "+==+", ".kk."], "calavera")
        llama = (top[0] + 1, top[1] - 4)
        if f in ("idle", "w1", "w2"): EF.llamas(c, (llama[0], llama[1] + 1), -math.pi / 2, 3, semilla=1, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70)))
        if f == "a0": EF.llamas(c, (llama[0], llama[1] + 1), -math.pi / 2, 5, semilla=2, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70))); EF.brillo(c, llama, 3, (150, 255, 120), 180)
        if f == "a1": EF.llamas(c, (llama[0], llama[1] + 1), -1.1, 6, semilla=3, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70))); EF.brillo(c, llama, 3, (210, 255, 190), 220)
        if f == "a2":                                   # suelta la bola de fuego verde, que estalla
            EF.llamas(c, (llama[0] + 1, llama[1] + 2), -0.15, 12, semilla=4, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70)))
            EF.impacto(c, llama[0] + 13, llama[1] + 1, 4, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70)))
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO("#b6f26a"), "pierna": ("~", "|"), "brazo": ("~", "|"), "cabeza": CAPIROTE_NIGROMANTE, "ancla": (-4, 0),
                  "torso": tunica("^", "~", "|"), "sin_piernas": True, "arma": arma, "poses": POS, "puno": "+",
                  "manos": {"idle": ((17, 24), (27, 24)), "w1": ((18, 25), (27, 25)), "w2": ((17, 24), (26, 24)),
                            "a0": ((16, 23), (26, 18)), "a1": ((17, 22), (29, 21)), "a2": ((16, 21), (30, 21))}})

CAPIROTE_EMBALSAMADOR = ["....k....",
                         "...k~k...",
                         "...kPk...",
                         "..k~P~k..",
                         "..k~~^k..",
                         ".k~~~^^k.",
                         ".k~+++=k.",
                         "k~+ko+ok.",
                         "k~++==+k.",
                         ".k~~~~~k."]

def embalsamador():
    """Embalsamador: capirote negro con la cruz blanca, vendas en los brazos y el tarro de resinas. Es sanador y no ataca:
    sus tres fotogramas de acción son los de recomponer o revivir: alza el tarro, lo vuelca hacia abajo y la resina
    verde cae por delante mientras suben motas verdes."""
    def arma(c, p, f, mt, md):
        c.rejilla(md[0] - 1, md[1] - 4, [".@.", "k*k", "*=*", "**k"], "tarro")
        gotas = {"a1": [(1, 2), (1, 5), (2, 8)], "a2": [(1, 2), (1, 5), (1, 8), (2, 11), (0, 13)]}.get(f, [])
        for (dx, dy) in gotas: EF.fx(c, md[0] + dx, md[1] + dy, (190, 255, 160)); EF.fx(c, md[0] + dx, md[1] + dy - 1, (120, 210, 100), 170)
        if f == "a2":
            for (dx, dy) in ((4, 9), (6, 5), (-3, 7), (5, 12)):
                EF.fx(c, md[0] + dx, md[1] + dy, (210, 255, 190))
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, md[0] + dx + ex, md[1] + dy + ey, (150, 255, 120), 150)
    def encima(c, p, f):                                                      # las vendas en los brazos
        nx, ny = p["cuello"]
        for k in range(3): c.pon(nx + 3 + k, ny + 4 + k, "P", "_vendas")
    POS = {"idle": dict(cuello=(22, 18)), "a0": dict(cuello=(21, 17)), "a1": dict(cuello=(23, 17), cadera=(21, 27)), "a2": dict(cuello=(24, 18), cadera=(21, 27)),
           "w1": dict(cuello=(22, 18), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(cuello=(22, 19), rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO("#9af27a"), "pierna": ("~", "|"), "brazo": ("P", "p"), "cabeza": CAPIROTE_EMBALSAMADOR, "ancla": (-4, 0),
                  "torso": tunica("^", "~", "|"), "sin_piernas": True, "arma": arma, "encima": encima, "poses": POS, "puno": "p",
                  "manos": {"idle": ((18, 25), (27, 24)), "w1": ((19, 26), (27, 25)), "w2": ((18, 25), (26, 24)),
                            "a0": ((17, 23), (28, 13)), "a1": ((18, 22), (29, 16)), "a2": ((17, 22), (29, 18))}})

CAPUCHA_ECO_CATEDRA = ["....kkk.....",
                       "...k<<<k....",
                       "..k<<<<>k...",
                       ".k<<|||>>k..",
                       ".k<|<|<|>k..",
                       ".k<||o||>k..",
                       ".k<|<|<|>k..",
                       ".k<||||>>k..",
                       ".k<<<>>>>k..",
                       "..k<<>>>k..."]

def eco_catedra():
    """Eco de la Cátedra: espectro de nigromante bajo un velo pálido con puntos de luz, que todavía recita. Flota y se
    mece; al atacar abre los brazos y la letanía sale en una ráfaga de luz verde."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-1, -1), "a1": (1, 0), "a2": (2, 0)}
    for f in FOTOS:
        dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, (233, 251, 255), EQ); c.fuerte = ("brazo",)
        cola = {"w1": 2, "w2": -1, "a1": 2, "a2": 3}.get(f, 0)
        c.poli([d(15, 17), d(26, 17), d(29, 26), d(27, 32), d(22, 35), d(15, 36), d(9 - cola, 34), d(12, 28), d(13, 22)], "<", "velo",
               lambda x, y: "<" if x < 18 + dx else (">" if y > 30 + dy or x > 25 + dx else "<"))
        for k in range(6): c.pon(*d(15 + (k * 7) % 11, 22 + (k * 5) % 11), "P", "_luces")
        c.linea(d(16, 22), d(24, 21), ">", "_cadena")
        c.rejilla(15 + dx, 7 + dy, CAPUCHA_ECO_CATEDRA, "cabeza")
        abre = {"a0": -2, "a1": 2, "a2": 3}.get(f, 0)
        mano = d(28 + abre, 23 - abre)
        brazo(c, d(24, 20), ik(d(24, 20), mano, 4, 4, 1), mano, "<", ">", "brazo_d", ">")
        if f == "a0": EF.brillo(c, (mano[0] + 1, mano[1]), 3, (150, 255, 120), 200)
        if f == "a1": EF.haz(c, (mano[0] + 2, mano[1]), 5, 0, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70)), chispas_=False)
        if f == "a2": EF.haz(c, (mano[0] + 2, mano[1]), 11, 0, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70))); EF.impacto(c, mano[0] + 13, mano[1], 4, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70)))
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Abominación (grande)
CABEZA_ABOMINACION = [".kkkkkkk..",
                      "k%%%%%%&k.",
                      "k%k%%%k&&k",
                      "k%ko%%ok&k",
                      "k%%%%%%%&k",
                      "k%kkkkkk&k",
                      "k%+k+k+k&k",
                      ".kkkkkkkk."]

def abominacion():
    """Abominación: varios cuerpos cosidos en uno, enorme y encorvado, con placas atornilladas y costuras. Tropa grande:
    anda pesado, balanceándose; recoge el puño atrás, lo lanza recto y el golpe revienta por delante."""
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 8, ny + 1), (nx + 6, ny), (nx + 8, ny + 6), (cx + 6, cy), (cx - 6, cy + 1), (nx - 9, ny + 8)], "%", "torso",
               lambda x, y: "%" if x < nx else "&")
        for k in range(4): c.pon(nx - 6 + k * 3, ny + 5 + (k % 2), "k", "_costura"); c.pon(nx - 5 + k * 3, ny + 6 - (k % 2), "k", "_costura")
        c.poli([(nx - 2, ny + 6), (nx + 5, ny + 5), (nx + 5, ny + 10), (nx - 1, ny + 11)], "s", "placa", lambda x, y: "S" if x < nx + 1 else "s")
        for (x, y) in ((nx - 1, ny + 7), (nx + 4, ny + 6), (nx + 4, ny + 9)): c.pon(x, y, "H", "_tornillo")
        c.poli([(cx - 6, cy - 1), (cx + 6, cy - 1), (cx + 6, cy + 3), (cx - 6, cy + 3)], "e", "faldon", lambda x, y: "l" if (x + y) % 4 == 0 else "e")
    POS = {"idle": dict(cuello=(22, 17)), "w1": dict(zancada("d"), cuello=(23, 18)), "w2": dict(zancada("t"), cuello=(21, 17)),
           "a0": dict(cuello=(20, 17), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(16, 32), pie_t=(13, 37)),
           "a1": dict(cuello=(25, 18), cadera=(22, 27), rodilla_d=(26, 32), pie_d=(29, 37), rodilla_t=(17, 33), pie_t=(12, 37)),
           "a2": dict(cuello=(27, 19), cadera=(23, 27), rodilla_d=(28, 32), pie_d=(31, 37), rodilla_t=(18, 33), pie_t=(13, 37))}
    # no pega puñetazos: embiste. Se echa atrás con los brazos colgando, arranca con todo el peso y revienta contra lo
    # que tiene delante con el hombro y la placa del pecho
    def arma(c, p, f, mt, md):
        for m in (mt, md): c.rejilla(int(m[0]) - 2, int(m[1]) - 2, [".kk.", "k%&k", "k&&k", ".kk."], "puno" + str(m))
        nx, ny = p["cuello"]
        if f == "a1": EF.velocidad(c, (nx - 6, ny + 8), 0, 10, 3)
        if f == "a2":
            EF.impacto(c, nx + 12, ny + 7, 6); EF.ondas(c, (nx + 12, ny + 7), (3, 5), 2.2)
            EF.humo(c, (nx + 2, 43), 2.5, semilla=3, cols=((186, 176, 160), (140, 130, 114), (100, 92, 80)), fuerza=160)
    return a_pie({"ojo": OJO("#ff5a3a"), "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": CABEZA_ABOMINACION, "ancla": (-4, 0), "bota": "&&&",
                  "lienzo": (46, 46), "desplaza": (2, 6), "escala": 1.3, "grueso": 2,
                  "torso": torso, "arma": arma, "arma_encima": True, "poses": POS, "puno": "&", "flex": (-1, 1),
                  "manos": {"idle": ((25, 29), (28, 30)), "w1": ((26, 29), (29, 31)), "w2": ((24, 29), (27, 30)),
                            "a0": ((22, 30), (18, 31)), "a1": ((26, 29), (30, 29)), "a2": ((27, 28), (32, 28))}})

# --------------------------------------------------------------------------------------------- Ceniza Coronada
CORONA_CENIZA = ["k...k.k...k",
                 "/k.k/k/k.k/",
                 "//k///////k",
                 "k/////////k",
                 "kkkkkkkkkkk",
                 ".k+++++=k..",
                 ".k+ko+ok=k.",
                 ".k++++==k..",
                 ".k+k+k+k...",
                 "..k=====k.."]

def ceniza_coronada():
    """Ceniza Coronada: armadura de hierro negro, cráneo con corona de hierro y manto de ceniza. Avanza despacio, sin
    prisa; el espadón en guardia baja: lo alza a dos manos y lo descarga de arriba abajo."""
    ANG = {"idle": 0.9, "w1": 0.85, "w2": 0.95, "a0": -1.6, "a1": -0.8, "a2": 0.45}
    def capa(c, p, f):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; vu = {"w1": 1, "w2": 2, "a1": 2, "a2": 3}.get(f, 0)
        # el manto cae pegado a la espalda y se abre solo abajo (antes se abría a la altura del pecho y, con su parte oscura
        # del mismo tono que el peto, hacía un bloque enorme); todo moteado de ceniza, con el borde de atrás más oscuro
        c.poli([(nx - 3, ny + 2), (nx + 1, ny + 2), (cx - 1, cy + 6), (cx - 4, cy + 13), (cx - 10 - vu, cy + 13), (cx - 6 - vu, cy + 4)], "$", "manto",
               lambda x, y: "=" if (x * 3 + y) % 7 == 0 else ("~" if x < cx - 8 - vu + (y - cy) * 0.15 else "$"))
    def torso(c, p):
        """el peto de hierro negro con volumen: hombreras con el filo de pizarra violácea, una sombra bajo la clavícula,
        un pliegue en diagonal que baja hacia el lado contrario al brazo del arma y un filo de luz arriba a la izquierda
        (antes era un bloque plano con puntos sueltos que no se leía)"""
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        # el peto en V: hombros de 10 px que se estrechan a una cintura de 6, sin bajar de la cadera (antes era un barril de 13)
        c.poli([(nx - 4, ny + 1), (nx + 5, ny + 1), (nx + 5, ny + 4), (cx + 3, cy - 1), (cx - 2, cy - 1), (nx - 4, ny + 4)], "/", "peto",
               lambda x, y: "/" if x < nx else "|")
        for x in range(nx - 4, nx + 6): c.pon(x, ny + 1, "Ş" if x < nx - 1 else "ŝ", "peto")                 # el filo de las hombreras
        for x in range(nx - 3, nx + 5): c.pon(x, ny + 3, "k" if nx - 1 <= x <= nx + 2 else "~", "peto")      # la sombra bajo la clavícula
        for k in range(6):                                                                       # el pliegue en diagonal
            c.pon(nx + 2 - k * 0.6, ny + 4 + k, "ŝ", "peto"); c.pon(nx + 3 - k * 0.6, ny + 4 + k, "~", "peto")
        for k in range(3): c.pon(nx - 4, ny + 2 + k, "ŝ", "peto")                                # el filo de luz arriba a la izquierda
        for x in range(cx - 2, cx + 4): c.pon(x, cy - 1, "=" if x == cx else "~", "_cinto")       # el cinto marca el talle

    def arma(c, p, f, mt, md):
        mandoble(c, md, ANG[f], 15); a = ANG[f]
        if f == "a1": EF.media_luna(c, md, 15, a - 0.8, a, 4, cols=((230, 226, 220), (170, 164, 160), (110, 104, 104)))              # el tajo, que suelta ceniza
        if f == "a2": EF.media_luna(c, md, 17, a - 1.4, a, 5, cols=((230, 226, 220), (170, 164, 160), (110, 104, 104)), alfa=210); EF.humo(c, (md[0] + math.cos(a) * 18, md[1] + math.sin(a) * 18), 3, semilla=5, cols=((230, 226, 220), (170, 164, 160), (110, 104, 104)), fuerza=170)
    return a_pie({"ojo": OJO("#ff5a3a"), "pierna": ("/", "|"), "brazo": ("ŝ", "|"), "cabeza": CORONA_CENIZA, "ancla": (-5, 0), "bota": "||||",
                  "torso": torso, "capa": capa, "arma": arma, "arma_detras": True, "arma_delante_en": ("idle", "w1", "w2", "a1", "a2"),
                  "poses": CUERPO_GOLPE, "puno": "|", "lienzo": (44, 44), "desplaza": (2, 4), "hombro_d": 4,
                  "manos": {"idle": ((24, 27), (26, 27)), "w1": ((24, 28), (26, 28)), "w2": ((23, 27), (25, 27)),
                            "a0": ((27, 22), (28, 21)), "a1": ((28, 18), (29, 18)), "a2": ((27, 25), (28, 25))}})

# --------------------------------------------------------------------------------------------- Jinete de huesos
YELMO_HUESOS = ["..kkkk..",
                ".k//||k.",
                "k//////k",
                "k/kkkkkk",
                "k/kook|k",
                "k//|||k.",
                ".k||||k."]

def caballo_huesos(c, f, dy=0, cabeza_baja=0):
    """caballo muerto, casi esqueleto: columna, costillas con huecos, pelvis y escápula, cuello de vértebras, cráneo con
    el ojo encendido y patas de hueso; quedan jirones de carne roja"""
    from tablero_anim import PATAS, TRANCO
    from brurland_tablero import pata
    d = lambda pts: [(x, y + dy) for x, y in pts]
    tl, dl, tc, dc = PATAS[TRANCO[f]]
    sube = -2 if TRANCO[f] == "encabritado" else 0; cb = cabeza_baja
    pata(c, d(tl), [3, 2, 2, 2], "=", "$", "$", "pata_t1"); pata(c, d(dl), [3, 2, 2], "=", "$", "$", "pata_d1")
    for k in range(4): c.pon(12 - k * 2, 23 + dy + k, "=", "cola")
    c.poli(d([(12, 20 + sube), (18, 20 + sube), (19, 25), (16, 28), (12, 26)]), "+", "pelvis", lambda x, y: "+" if y < 24 + dy else "=")
    c.linea((14, 21 + dy + sube), (38, 20 + dy + sube), "+", "columna")
    for k in range(6):
        x = 19 + k * 3
        c.linea((x, 21 + dy + sube), (x - 1, 29 + dy - abs(k - 2.5) * 0.4), "+" if k % 2 else "=", "costilla%d" % k)
    c.linea((18, 30 + dy), (34, 29 + dy), "=", "esternon")
    c.poli(d([(32, 20 + sube), (38, 20 + sube), (39, 26), (35, 28)]), "+", "escapula", lambda x, y: "+" if x < 36 else "=")
    for k in range(5):
        t = k / 4; x = 37 + 5 * t; y = 21 + sube - 8 * t + cb * t
        c.bola_ = None
        c.rejilla(int(x) - 1, int(y + dy) - 1, ["++", "+="], "cuello")
    c.poli(d([(42, 11 + sube + cb), (46, 11 + sube + cb), (54, 16 + sube + cb), (54, 18 + sube + cb), (47, 17 + sube + cb), (43, 16 + sube + cb)]), "+", "craneo",
           lambda x, y: "+" if y < 15 + dy + sube + cb else "=")
    c.linea((45, 19 + dy + sube + cb), (53, 20 + dy + sube + cb), "=", "quijada")
    c.pon(45, 13 + dy + sube + cb, "k", "craneo"); c.pon(46, 13 + dy + sube + cb, "o", "craneo"); c.pon(46, 14 + dy + sube + cb, "k", "craneo")
    c.pon(53, 17 + dy + sube + cb, "k", "craneo")
    for (x, y) in ((38, 15), (16, 22), (36, 25)): c.pon(x, y + dy + sube, "!", "_carne"); c.pon(x + 1, y + dy + sube, "?", "_carne")
    pata(c, d(tc), [3, 2, 2, 2], "+", "=", "$", "pata_t2"); pata(c, d(dc), [3, 2, 2], "+", "=", "$", "pata_d2")

def jinete_huesos():
    """Jinete de huesos: caballero muerto de armadura negra sobre un caballo esquelético (jirones de carne, costillas huecas);
    la lanza oxidada. Galopa; para atacar el caballo se encabrita y la lanza baja en ristre."""
    fotos = {}
    LANZA = {"idle": (-0.9, (31, 18)), "w1": (-0.75, (31, 18)), "w2": (-0.8, (31, 17)), "a0": (-1.25, (30, 16)), "a1": (-0.08, (32, 18)), "a2": (-0.04, (34, 18))}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO("#ff5a3a"), EQ); c.fuerte = ("lanza", "brazo", "mano")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo_huesos(c, f, dy=dy, cabeza_baja=1 if f in ("a1", "a2") else 0)
        c.poli([(23, 18 + dy), (31, 18 + dy), (32, 22 + dy), (22, 22 + dy)], "T", "manta", lambda x, y: "T" if y < 20 + dy else "t")
        ade = 2 if f in ("a1", "a2") else 0
        c.tramo((26, 20 + dy), (29, 26 + dy), 3, "/", "|", "pierna_j")
        c.poli([(23 + ade, 11 + dy), (30 + ade, 11 + dy), (31 + ade, 17 + dy), (29, 21 + dy), (24, 21 + dy), (22 + ade, 16 + dy)], "/", "jinete", lambda x, y: "/" if x < 27 + ade else "|")
        c.rejilla(22 + ade, 5 + dy, YELMO_HUESOS, "yelmo")
        ang, mano = LANZA[f]; mano = (mano[0] + ade, mano[1] + dy); ux, uy = math.cos(ang), math.sin(ang)
        asta(c, (mano[0] - ux * 12, mano[1] - uy * 12), (mano[0] + ux * 22, mano[1] + uy * 22), "$", "e", pieza="lanza")
        punta_acero(c, (mano[0] + ux * 22, mano[1] + uy * 22), ang, 4, "lanza")
        tip = (mano[0] + ux * 26, mano[1] + uy * 26)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 14)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5)
        brazo(c, (28 + ade, 14 + dy), ik((28 + ade, 14 + dy), mano, 3.5, 3.5, 1), mano, "/", "|", "brazo_d", "|")
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- voladores: Cuervo de osario, Wyvern podrido
def cuervo():
    """Cuervo de osario: cuervo enorme y desplumado, negro azulado, de ojos verdes. Aletea despacio en reposo y rápido
    al moverse; para atacar alza las alas y baja en picado a picotear."""
    fotos = {}
    ALA = {"idle": 0, "w1": 1, "w2": -1, "a0": 1, "a1": -1, "a2": 0, "v1": 1, "v2": -1}
    for f in FOTOS + VUELO:
        c = Lienzo(48, 40, OJO("#9af27a"), EQ); c.fuerte = ("pico", "garra")
        dy = {"w1": -1, "w2": 1, "a0": -3, "a1": 1, "a2": 3, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 2, "a2": 4}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        lejana = {1: [(20, 18), (12, 3), (22, 6), (28, 16)], 0: [(20, 18), (6, 14), (16, 12), (28, 17)], -1: [(20, 19), (8, 30), (18, 28), (28, 20)]}[al]
        c.poli(d(lejana), "|", "ala_t", lambda x, y: "|" if (x + y) % 3 else "~")
        c.poli(d([(12, 20), (4, 22), (2, 26), (9, 25)]), "~", "cola")
        c.poli(d([(12, 18), (28, 16), (33, 20), (30, 26), (16, 27), (11, 23)]), "^", "cuerpo", lambda x, y: "^" if y < 22 + dy else "~")
        for k in range(4): c.pon(15 + k * 4 + dx, 24 + dy, "%", "_desplumado")
        c.poli(d([(29, 13), (36, 12), (38, 17), (33, 21), (28, 19)]), "^", "cabeza", lambda x, y: "^" if y < 16 + dy else "~")
        pic = {"a1": [(37, 14), (45, 17), (37, 17)], "a2": [(37, 15), (46, 20), (37, 18)]}.get(f, [(37, 13), (45, 15), (37, 16)])
        c.poli(d(pic), "=", "pico", lambda x, y: "+" if y < 15 + dy else "=")
        if f == "a1": EF.velocidad(c, d([pic[1]])[0], 0.35, 7)
        if f == "a2": EF.impacto(c, *d([(pic[1][0] + 1, pic[1][1])])[0], 3)
        c.pon(*d([(34, 14)])[0], "o", "ojo"); c.pon(*d([(33, 14)])[0], "o", "ojo")
        for (x, y) in ((20, 27), (24, 27)):
            c.tramo(*d([(x, y), (x + 1, y + 5)]), 2, "=", "$", "garra")
            c.rejilla(x + dx, y + 5 + dy, ["==."], "garra")
        cercana = {1: [(18, 18), (6, 2), (2, 4), (12, 8), (24, 12), (28, 17)], 0: [(18, 19), (4, 16), (0, 20), (10, 21), (24, 19), (28, 18)],
                   -1: [(18, 20), (6, 32), (2, 36), (14, 32), (24, 24), (28, 19)]}[al]
        c.poli(d(cercana), "^", "ala_d", lambda x, y: "/" if (x * 2 + y) % 7 == 0 else ("^" if (x + y) % 4 else "~"))
        fotos[f] = c.imagen()
    return fotos

def wyvern():
    """Wyvern podrido: un wyvern muerto, de membranas rotas y costillas al aire, con un jinete encapuchado que blande una
    hoz. Aletea despacio en reposo; para atacar se encabrita, y muerde mientras el jinete siega."""
    fotos = {}
    ALA = {"idle": 0, "w1": 1, "w2": -1, "a0": 1, "a1": -1, "a2": 0, "v1": 1, "v2": -1}
    for f in FOTOS + VUELO:
        c = Lienzo(58, 48, OJO("#ff5a3a"), EQ); c.fuerte = ("hoz", "brazo")
        dy = {"w1": -1, "w2": 1, "a0": -2, "a1": 0, "a2": 1, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 1, "a2": 2}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        lejana = {1: [(24, 20), (14, 0), (28, 4), (32, 16)], 0: [(24, 20), (8, 10), (22, 10), (32, 17)], -1: [(24, 21), (10, 36), (22, 32), (32, 20)]}[al]
        c.poli(d(lejana), "#", "ala_t", lambda x, y: "#" if (x + y) % 5 else "|")
        c.tramo(*d([(14, 26), (6, 30)]), 4, "%", "&", "cola"); c.tramo(*d([(6, 30), (1, 36)]), 2, "%", "&", "cola")
        c.poli(d([(14, 22), (36, 20), (40, 26), (36, 31), (18, 32), (12, 27)]), "%", "cuerpo", lambda x, y: "%" if y < 25 + dy else "&")
        for k in range(4): c.linea(*d([(20 + k * 4, 26), (19 + k * 4, 31)]), "+", "_costillas")
        cuello = {"a1": [(34, 22), (44, 18), (47, 22), (38, 27)], "a2": [(34, 22), (45, 20), (47, 25), (38, 28)]}.get(f, [(34, 22), (40, 13), (44, 15), (38, 26)])
        c.poli(d(cuello), "%", "cuello", lambda x, y: "%" if x < 40 + dx else "&")
        hx, hy = d([cuello[2]])[0]
        boca = 2 if f in ("a1", "a2") else 0
        c.poli([(hx - 3, hy - 4), (hx + 6, hy - 2), (hx + 7, hy), (hx + 1, hy), (hx + 6, hy + 1 + boca), (hx, hy + 2 + boca), (hx - 3, hy + 1)], "%", "cabeza_w", lambda x, y: "%" if y < hy else "&")
        c.pon(hx + 1, hy - 2, "o", "cabeza_w")
        for k in range(3): c.pon(hx + 2 + k * 2, hy + boca, "+", "_dientes")
        for (x, y) in ((22, 31), (32, 31)):
            c.tramo(*d([(x, y), (x + 2, y + 6)]), 3, "%", "&", "pata"); c.rejilla(x + 1 + dx, y + 6 + dy, ["+=+"], "pata")
        c.poli(d([(24, 10), (31, 10), (32, 16), (30, 21), (25, 21), (23, 15)]), "~", "jinete", lambda x, y: "~" if x < 28 + dx else "|")
        c.rejilla(23 + dx, 3 + dy, ["...k....", "..k~k...", ".k~~^k..", ".k~kkk..", "k~ko|k..", "k~~||k..", ".k~~~k.."], "capucha")
        ang = {"a0": -2.3, "a1": -0.5, "a2": 0.6}.get(f, -1.4); mano = d([(32, 14)])[0]
        ux, uy = math.cos(ang), math.sin(ang); top = (mano[0] + ux * 10, mano[1] + uy * 10)
        c.linea((mano[0] - ux * 4, mano[1] - uy * 4), top, "@", "hoz")
        c.linea(top, (top[0] + uy * 5 + ux, top[1] - ux * 5 + uy), "s", "hoz"); c.linea((top[0] + 1, top[1]), (top[0] + uy * 5 + ux + 1, top[1] - ux * 5 + uy), "S", "hoz")
        brazo(c, d([(28, 13)])[0], ik(d([(28, 13)])[0], mano, 3, 3, 1), mano, "~", "|", "brazo_d", "+")
        if f == "a1": EF.media_luna(c, mano, 13, ang - 1.3, ang, 3.5, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70)))       # el tajo de la hoz
        if f == "a2": EF.impacto(c, top[0] + uy * 3, top[1] - ux * 3, 4, cols=((210, 255, 190), (150, 255, 120), (80, 170, 70)))
        cercana = {1: [(22, 20), (10, 0), (4, 2), (16, 6), (26, 12), (32, 18)], 0: [(22, 21), (6, 12), (0, 16), (12, 18), (26, 18), (32, 19)],
                   -1: [(22, 22), (8, 38), (2, 42), (16, 38), (28, 26), (32, 20)]}[al]
        c.poli(d(cercana), "#", "ala_d", lambda x, y: "|" if (x * 3 + y) % 11 == 0 else ("#" if (x + y) % 4 else "&"))
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Coloso de huesos (enorme)
def coloso():
    """Coloso de huesos: cientos de huesos atados en un solo cuerpo, más alto que una casa, con la calavera de astas y
    la luz verde que lo mantiene unido. El cuerpo es un haz de huesos sueltos sobre tendones oscuros, con cráneos
    metidos entre ellos; brazos y piernas, manojos de huesos largos atados. Tropa enorme: pasos lentos; alza los dos
    brazos por encima de la cabeza y los descarga juntos contra el suelo."""
    import random
    fotos = {}
    PASO = {"idle": (0, 0, 0), "w1": (3, -2, 0), "w2": (-2, 3, 1), "a0": (0, 0, -2), "a1": (1, 0, 0), "a2": (2, -1, 2)}
    # (codo, puño) de los dos brazos: arriba, bajando, contra el suelo
    BRAZOS = {"idle": (((18, 34), (16, 46)), ((44, 32), (46, 44))), "w1": (((17, 33), (15, 45)), ((45, 31), (48, 43))),
              "w2": (((19, 35), (18, 47)), ((43, 33), (45, 45))),
              "a0": (((20, 12), (26, 2)), ((42, 12), (36, 2))), "a1": (((28, 16), (40, 14)), ((44, 18), (52, 16))),
              "a2": (((34, 32), (40, 52)), ((46, 32), (52, 52)))}
    def haz(c, a, b, n, pieza, rnd):
        """un manojo de n huesos largos atados: casi paralelos, con las cabezas de hueso y las ataduras"""
        dx, dy_ = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy_) or 1; vx, vy = -dy_ / L, dx / L
        for k in range(n):
            o = (k - (n - 1) / 2) * 1.8
            p0 = (a[0] + vx * o, a[1] + vy * o); p1 = (b[0] + vx * o * 0.8, b[1] + vy * o * 0.8)
            c.tramo(p0, p1, 2, "+" if k % 2 == 0 else "=", "$", pieza)
            c.pon(p1[0], p1[1], "+", pieza); c.pon(p0[0], p0[1], "+", pieza)
        for t in (0.3, 0.7):
            x, y = a[0] + dx * t, a[1] + dy_ * t
            c.linea((x - vx * 3, y - vy * 3), (x + vx * 3, y + vy * 3), "$", "_" + pieza + "_ata")
    for f in FOTOS:
        rnd = random.Random(7)
        c = Lienzo(60, 60, OJO("#9af27a"), EQ); c.fuerte = ("brazo", "puno")
        pd, pt, b = PASO[f]
        (ct, mt), (cd, md) = BRAZOS[f]
        haz(c, (27, 40 + b), (23 + pt, 50), 3, "pierna_t", rnd); haz(c, (23 + pt, 50), (21 + pt, 58), 2, "pierna_t", rnd)
        def brazo_t():
            haz(c, (24, 22 + b), ct, 3, "brazo_t", rnd); haz(c, ct, mt, 2, "brazo_t", rnd)
            c.rejilla(int(mt[0]) - 3, int(mt[1]) - 2, [".kkkk.", "k=+=+k", "k=$=$k", ".kkkk."], "puno_t")
        if f not in ("a0", "a1", "a2"): brazo_t()                   # al golpear, los dos brazos van por delante
        # el tronco: tendones oscuros y encima un montón de huesos sueltos, cráneos y la luz verde entre ellos
        c.poli([(22, 18 + b), (40, 18 + b), (42, 30 + b), (38, 42 + b), (24, 42 + b), (20, 30 + b)], "#", "tronco", lambda x, y: "#" if x < 33 else "|")
        for k in range(22):
            x0 = rnd.uniform(22, 39); y0 = rnd.uniform(19, 40) + b; a = rnd.uniform(0, math.pi); L = rnd.uniform(3, 6)
            x1 = x0 + math.cos(a) * L; y1 = y0 + math.sin(a) * L
            if 20 < x1 < 42 and 18 + b < y1 < 42 + b:
                c.linea((x0, y0), (x1, y1), "+" if k % 3 else "=", "_hueso%d" % k); c.pon(x0, y0, "+", "_hueso%d" % k); c.pon(x1, y1, "=", "_hueso%d" % k)
        for (x, y) in ((26, 26), (34, 34)):
            c.rejilla(x, y + b, [".++.", "+kk+", "+==+", ".kk."], "_craneo%d" % x)
        for (x, y) in ((30, 30), (28, 37), (36, 24), (24, 33), (33, 39)): EF.fx(c, x, y + b, (210, 255, 190)); EF.brillo(c, (x, y + b), 2, (150, 255, 120), 130)
        haz(c, (35, 40 + b), (37 + pd, 50), 3, "pierna_d", rnd); haz(c, (37 + pd, 50), (38 + pd, 58), 2, "pierna_d", rnd)
        # la calavera de astas, sobre un cuello de vértebras
        hx, hy = 31, 9 + b
        for y in range(hy + 6, 20 + b): c.pon(hx - 1, y, "+", "vertebras"); c.pon(hx, y, "=", "vertebras"); c.pon(hx + 1, y, "+" if y % 2 else "$", "vertebras")
        c.rejilla(hx - 5, hy, ["..kkkkkk...", ".k++++++k..", "k+++++++=k.", "k+kk++kk=k.", "k+ko++ok=k.", "k++++++==k.", ".k+k+k+=k..", "..kkkkkk..."], "calavera")
        for lado in (-1, 1):
            x0 = hx + lado * 3
            c.linea((x0, hy + 1), (x0 + lado * 4, hy - 4), "+", "astas"); c.linea((x0 + lado * 4, hy - 4), (x0 + lado * 6, hy - 8), "+", "astas")
            c.linea((x0 + lado * 4, hy - 4), (x0 + lado * 8, hy - 5), "=", "astas"); c.linea((x0 + lado * 2, hy - 1), (x0 + lado * 1, hy - 6), "=", "astas")
        if f in ("a0", "a1", "a2"): brazo_t()
        haz(c, (38, 22 + b), cd, 3, "brazo_d", rnd); haz(c, cd, md, 2, "brazo_d", rnd)
        c.rejilla(int(md[0]) - 3, int(md[1]) - 2, [".kkkk.", "k++++k", "k+==+k", ".kkkk."], "puno")
        if f == "a2":
            EF.impacto(c, 46, 54, 6, cols=((236, 228, 200), (214, 204, 170), (160, 148, 118)))                       # el golpe contra el suelo: polvo y astillas
            for (x, semilla) in ((32, 6), (44, 7), (55, 8)): EF.humo(c, (x, 56), 3.5, semilla=semilla, cols=((196, 188, 170), (150, 142, 124), (110, 104, 92)), fuerza=190)
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Caminante", caminante), ("esqueleto", "Legión de huesos", legion), ("piquero", "Lancero sin carne", lancero),
          ("cazador", "Acechador", acechador), ("picaro", "Carroñero", carronero), ("arcanista", "Nigromante", nigromante),
          ("embalsamador", "Embalsamador", embalsamador), ("eco", "Eco de la Cátedra", eco_catedra), ("paladin", "Abominación", abominacion),
          ("lider", "Ceniza Coronada", con_habilidad(ceniza_coronada, FAC)), ("jinete", "Jinete de huesos", jinete_huesos), ("volador", "Cuervo de osario", cuervo),
          ("jinete_alado", "Wyvern podrido", wyvern), ("coloso", "Coloso de huesos", coloso)]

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
