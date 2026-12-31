"""Los Santos de Asmodeo en el tablero: seis fotogramas por tropa (ocho el que vuela), con tablero_anim.py. Cruzados y
clérigos: grandes yelmos de acero con la cruz de oro, sobrevestes blancas con el sol rojo, hábitos negros, casullas
blancas y rojas, mitras y báculos. Marchan solemnes y erguidos; el Confesor y el Inquisidor, en sombra.
Uso: python tablero_santos.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tropas_px import PAL
import efectos as EF

FAC = "santos-de-asmodeo"
OJO = (255, 240, 176)
PAL.update({"%": (230, 224, 208), "&": (176, 168, 152), "+": (46, 42, 46), "=": (28, 26, 30), "!": (196, 42, 38), "?": (128, 26, 26),
            "^": (255, 236, 170), "~": (204, 160, 128), "#": (150, 110, 86), "*": (255, 176, 70), "<": (196, 192, 182), "/": (30, 26, 28)})

def sol(c, x, y, pieza="_sol"):
    for (dx, dy) in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)): c.pon(x + dx, y + dy, "!", pieza)
    for (dx, dy) in ((-1, -1), (1, 1), (1, -1), (-1, 1)): c.pon(x + dx * 2, y + dy * 2, "?", pieza)

def sobreveste(base="%", som="&", ancho=5):
    """sobreveste blanca hasta medio muslo, con el sol rojo de Asmodeo en el pecho"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - ancho, cy + 3), (cx + ancho - 1, cy + 3), (nx + ancho - 1, ny + 3), (nx + ancho - 1, ny), (nx - 1, ny), (nx - ancho, ny + 4)], base, "torso",
               lambda x, y: base if x < (cx + nx) / 2 else som)
        c.linea((cx - ancho, cy - 2), (cx + ancho - 2, cy - 3), "e", "_cinto")
        sol(c, (nx + cx) // 2 + 1, (ny + cy) // 2)
    return t

GRAN_YELMO = ["..kkkkkk..",
              ".kHSSgSsk.",
              "kHSSSgSssk",
              "kSSSSgSssk",
              "kkokkgkokk",
              "kSSSSgSssk",
              "kSSSSgSssk",
              ".kSSSSssk.",
              "..kkkkkk.."]

# --------------------------------------------------------------------------------------------- Cruzado
def cruzado():
    """Cruzado: gran yelmo de acero con la cruz de oro, la sobreveste blanca con el sol rojo, la cota de malla; la espada.
    Marcha erguido; alza la espada por encima del hombro y tajo de arriba abajo."""
    # el rito del cruzado: alza la espada en vertical ante el yelmo (la empuñadura es su cruz), la descarga a dos manos
    # y la clava por delante: donde da, se enciende la luz del juicio
    ANG = {"idle": -1.2, "w1": -1.15, "w2": -1.25, "a0": -1.57, "a1": -0.7, "a2": 0.75}
    def arma(c, p, f, mt, md):
        mandoble(c, md, ANG[f], 11); a = ANG[f]
        if f == "a0": EF.brillo(c, (md[0] + 1, md[1] - 12), 2.5, EF.LUZ[0], 200)            # la punta, como una vela
        if f == "a1": EF.media_luna(c, md, 13, a - 0.9, a, 3.5, cols=EF.LUZ)
        if f == "a2":
            x, y = md[0] + math.cos(a) * 14, md[1] + math.sin(a) * 14
            EF.impacto(c, x, y, 5, cols=EF.LUZ); EF.haz(c, (x, y - 1), 7, -math.pi / 2, cols=EF.LUZ, chispas_=False)
    return a_pie({"ojo": OJO, "pierna": ("m", "n"), "brazo": ("m", "n"), "cabeza": GRAN_YELMO, "ancla": (-4, -11), "bota": "ddd",
                  "torso": sobreveste(), "arma": arma, "poses": CUERPO_GOLPE, "puno": "d",
                  "manos": {"idle": ((22, 25), (26, 22)), "w1": ((22, 26), (26, 23)), "w2": ((21, 25), (25, 22)),
                            "a0": ((26, 24), (27, 23)), "a1": ((27, 19), (29, 19)), "a2": ((28, 24), (30, 24))}})

# --------------------------------------------------------------------------------------------- Vigía del Camino
CAPELINA_VIGIA = ["...kkkkk....",
                  "..kHSSSsk...",
                  ".kHSSSSssk..",
                  "kkkkkkkkkkk.",
                  "kSSSSSSsssdk",
                  "..k&o&&&ok..",
                  "..k&&&&&&k..",
                  "..k&&&&&k...",
                  "...kkkkkk..."]

def vigia():
    """Vigía del Camino: capelina de hierro, embozo gris, sobreveste con el sol; el arco largo y el farol al cinto, que
    brilla. Firme y de perfil: encoca, tensa con el codo alto y suelta."""
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(17, 32), pie_t=(14, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"a0": FIRME, "a1": dict(FIRME, cuello=(19, 17)), "a2": dict(FIRME, cuello=(19, 17))}
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]
        c.poli([(nx - 6, ny - 5), (nx - 3, ny - 6), (nx - 1, ny + 7), (nx - 4, ny + 8)], "L", "carcaj", lambda x, y: "L" if x < nx - 3 else "l")
        for (dx, dy) in ((-7, -6), (-6, -7), (-5, -6), (-4, -7)): c.pon(nx + dx, ny + dy, "P", "plumas")
        c.rejilla(cx - 7, cy - 1, ["kk", "*^", "kk"], "farol")
    def arma(c, p, f, mt, md):
        tira = {"a0": (md[0] - 3, md[1]), "a1": mt}.get(f)
        arco(c, md, tira, 11)
        if f in ("a0", "a1"):
            c.linea(tira, (md[0] + 4, md[1]), "W", "_flecha"); c.rejilla(md[0] + 4, md[1] - 1, ["H.", "HH", "H."], "_flecha")
        if f == "a1": EF.brillo(c, (md[0] + 5, md[1]), 2, EF.LUZ[0], 190)                # la punta, encendida en el farol
        if f == "a2":
            EF.flecha(c, 43, md[1] - 1, 0); EF.brillo(c, (43, md[1] - 1), 2.5, EF.LUZ[0], 200)   # la flecha bendecida, con su luz
    return a_pie({"ojo": OJO, "pierna": ("m", "n"), "brazo": ("&", "i"), "cabeza": CAPELINA_VIGIA, "ancla": (-4, -11),
                  "torso": sobreveste("&", "i"), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "flex": (-1, 1), "puno": "d",
                  "manos": {"idle": ((19, 26), (26, 26)), "w1": ((20, 26), (27, 26)), "w2": ((19, 25), (26, 25)),
                            "a0": ((26, 18), (30, 18)), "a1": ((18, 15), (31, 17)), "a2": ((14, 13), (31, 17))}})

# --------------------------------------------------------------------------------------------- Oficiante del Alba
CAPUCHA_PUNTA = [".......kk..",
                 "......k%%k.",
                 ".....k%%k..",
                 "...kk%%%k..",
                 "..k%%%%&&k.",
                 ".k%%kkkk&k.",
                 ".k%k/o/ok&k",
                 ".k%k////k&k",
                 ".k%%k///k&k",
                 "..k%%kkk&k.",
                 "...kkkkkk.."]

def oficiante():
    """Oficiante del Alba: capucha blanca de punta doblada, el rostro en sombra, la casulla blanca y roja; el incensario
    encendido que se mece en su cadena. Camina solemne; voltea el incensario y suelta una bocanada de brasas y humo."""
    def arma(c, p, f, mt, md):
        giro = {"idle": 0.4, "w1": 0.1, "w2": 0.7, "a0": -1.0, "a1": -0.2, "a2": 0.2}[f]; L = 5
        x, y = md[0] + math.sin(giro) * L, md[1] + math.cos(giro) * L
        c.linea(md, (x, y), "j", "_cadena")
        c.rejilla(int(x) - 1, int(y), [".k.", "kGk", "kjk", ".k."], "incensario")
        if f != "a0": EF.fx(c, x, y - 1, EF.FUEGO[0]); EF.fx(c, x, y - 2, EF.FUEGO[1], 150)   # la brasa (al alzarlo queda junto a la cara)
        if f == "a1": EF.humo(c, (x + 3, y - 4), 2.5, semilla=2, fuerza=170)
        if f == "a2":                                  # la bocanada de humo con brasas
            EF.humo(c, (x + 6, y - 5), 4, semilla=3, fuerza=200)
            for (dx, dy) in ((5, -3), (8, -6), (10, -2), (4, -7)): EF.fx(c, x + dx, y + dy, EF.FUEGO[1]); EF.fx(c, x + dx, y + dy - 1, EF.FUEGO[0], 180)
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO, "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": CAPUCHA_PUNTA, "ancla": (-5, -13),
                  "torso": tunica("%", "&", "&", raya=lambda nx: (nx, nx + 1)), "sin_piernas": True, "arma": arma, "arma_encima": True,
                  "encima": lambda c, p, f: [c.pon(p["cuello"][0] + 1, p["cuello"][1] + k, "!", "_estola") for k in range(3, 14)], "poses": POS, "puno": "~",
                  "manos": {"idle": ((17, 24), (27, 22)), "w1": ((18, 25), (27, 23)), "w2": ((17, 24), (26, 22)),
                            "a0": ((16, 23), (28, 16)), "a1": ((17, 22), (30, 18)), "a2": ((16, 21), (31, 19))}})

# --------------------------------------------------------------------------------------------- Paladín de la Pureza (grande)
def escudo_sol(c, cx, cy, rx=3.4, ry=7.4):
    """el escudo visto de canto: blanco con el sol rojo comprimido, el borde de oro y el umbo"""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 3):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1:
                borde = ((x - cx) / (rx - 1)) ** 2 + ((y - cy) / (ry - 1.2)) ** 2 > 1
                k = ("g" if x < cx and y < cy else "G") if borde else ("%" if x < cx + 1 else "&")
                if not borde and abs(y - cy) < 2.2 and abs(x - cx) < 1.6: k = "!"
                c.pon(x, y, k, "escudo")
            elif ((x - cx - 1.2) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                c.pon(x, y, "j", "escudo")

def paladin_pureza():
    """Paladín de la Pureza (grande): armadura blanca completa, el gran yelmo con la cruz y el halo de metal encima; el
    escudo con el sol y la maza. La alza por encima del hombro, golpea de arriba abajo y en el remate aparta el escudo."""
    ANG = {"idle": -1.9, "w1": -1.8, "w2": -2.0, "a0": -2.5, "a1": -0.6, "a2": 0.5}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 5, cy - 1), (cx + 6, cy + 4), (cx - 6, cy + 4)], "&", "faldon", lambda x, y: "%" if (x + y) % 3 else "&")
        c.poli([(nx - 6, ny + 1), (nx + 6, ny + 1), (nx + 6, ny + 7), (cx + 5, cy), (cx - 4, cy), (nx - 6, ny + 7)], "%", "peto",
               lambda x, y: "P" if x < nx - 1 else "%" if x < nx + 3 else "&")
        c.linea((nx, ny + 2), (nx, cy - 1), "g", "_cruz"); c.linea((nx - 2, ny + 4), (nx + 2, ny + 4), "g", "_cruz")
        c.linea((cx - 4, cy - 1), (cx + 5, cy - 1), "e", "_cinto")
    def arma(c, p, f, mt, md):
        maza(c, mt, ANG[f]); a = ANG[f]; cab = (mt[0] + math.cos(a) * 7, mt[1] + math.sin(a) * 7)
        if f == "a1": EF.media_luna(c, mt, 9, a - 1.3, a, 3, cols=EF.LUZ)
        if f == "a2": EF.impacto(c, cab[0] + 1, cab[1] + 1, 5, cols=EF.LUZ); EF.ondas(c, (cab[0] + 1, cab[1] + 1), (3,), 2.5, cols=EF.LUZ)
    def encima(c, p, f):
        nx, ny = p["cuello"]
        for k in range(10):
            a = k * math.pi / 5; c.pon(nx + 1 + math.cos(a) * 4, ny - 9 + math.sin(a) * 1.2, "g" if k % 2 else "G", "_halo")
        if f in ("a1", "a2"):                                  # al golpear, el halo se enciende (la pureza)
            for k in range(10):
                a = k * math.pi / 5
                if math.sin(a) <= 0: EF.fx(c, nx + 1 + math.cos(a) * 5, ny - 10 + math.sin(a) * 1.8, EF.LUZ[0], 170)
        c.poli([(nx - 6, ny + 2), (nx - 2, ny + 1), (nx - 1, ny + 4), (nx - 5, ny + 5)], "%", "hombrera", lambda x, y: "P" if y < ny + 3 else "%")
        ade = {"a2": -3, "a1": 1}.get(f, 0)
        escudo_sol(c, nx + 10 + ade, ny + 12)
        if f == "a2": maza(c, (nx + 5, ny + 5), 0.55, "maza_encima")
    return a_pie({"ojo": OJO, "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": GRAN_YELMO, "ancla": (-4, -11), "bota": "&&&&",
                  "lienzo": (44, 46), "desplaza": (2, 7), "escala": 1.2, "grueso": 1,
                  "torso": torso, "arma": arma, "arma_detras": True, "arma_delante_en": ("a1", "a2"), "encima": encima, "poses": CUERPO_GOLPE, "puno": "&",
                  "manos": {"idle": ((14, 15), (27, 26)), "w1": ((14, 16), (27, 27)), "w2": ((15, 15), (26, 26)),
                            "a0": ((13, 11), (25, 26)), "a1": ((23, 11), (27, 27)), "a2": ((27, 23), (29, 27))}})

# --------------------------------------------------------------------------------------------- Confesor
CAPUCHA_NEGRA = ["...kkkkk...",
                 "..k+++++k..",
                 ".k+++++==k.",
                 ".k++kkkkk=k",
                 ".k+k/o//o/k",
                 ".k+k//////k",
                 ".k++k/////k",
                 "..k++===kk.",
                 "...kkkkkk.."]

def confesor():
    """Confesor: hábito negro con capucha, el rostro en sombra; el breviario en la mano, con el punzón escondido dentro.
    Camina despacio, las manos juntas; abre el libro y apuñala de golpe con el punzón."""
    def arma(c, p, f, mt, md):
        x, y = mt
        abierto = f in ("a0", "a1", "a2")
        c.rejilla(x - 1, y - 2, ["kkkk", "kRRk", "kRgk", "kkkk"] if not abierto else ["kkkkkk", "kPkPPk", "kPkPPk", "kkkkkk"], "breviario")
        if f in ("a1", "a2"):
            for k in range(1, 6): c.pon(md[0] + k, md[1] - (k // 3), "H" if k < 5 else "S", "punzon")
            if f == "a1": EF.velocidad(c, (md[0] + 4, md[1] - 1), -0.15, 8)
            if f == "a2": EF.impacto(c, md[0] + 6, md[1] - 1, 3)
    POS = dict(CUERPO_ESTOCADA)
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("+", "="), "cabeza": CAPUCHA_NEGRA, "ancla": (-5, -12),
                  "torso": tunica("+", "=", "="), "sin_piernas": True, "arma": arma, "arma_encima": True, "poses": POS, "puno": "~",
                  "manos": {"idle": ((24, 24), (25, 23)), "w1": ((24, 25), (25, 24)), "w2": ((23, 24), (24, 23)),
                            "a0": ((22, 23), (24, 22)), "a1": ((24, 23), (29, 21)), "a2": ((25, 23), (31, 22))}})

# --------------------------------------------------------------------------------------------- Consagrador (sanador)
SOMBRERO_CONSAGRADOR = ["....kkkk....",
                        "...k&&&&k...",
                        "kkk!!!!!!kkk",
                        "k&&&&&&&&&&k",
                        "..k//////k..",
                        "..k/o//o/k..",
                        "..k%%%%%%k..",
                        "...k%%%%k...",
                        "....kkkk...."]

def consagrador():
    """Consagrador: sombrero de ala ancha con banda roja, el velo, el hábito blanco con la estola roja; el báculo solar.
    Es sanador y no ataca: sus tres fotogramas de acción son los de curar o revivir: alza el báculo, el sol se enciende y
    caen motas de luz por delante."""
    def arma(c, p, f, mt, md):
        top = (md[0] + 1, md[1] - 10); bot = (md[0] - 1, md[1] + 9)
        c.linea(bot, top, "G", "baculo"); c.linea((bot[0] + 1, bot[1]), (top[0] + 1, top[1]), "j", "baculo")
        brillo = f in ("a1", "a2")
        c.rejilla(int(top[0]) - 1, int(top[1]) - 2, [".g.", "g^g", ".g."] if not brillo else ["g.g.g", ".g^g.", "g^^^g", ".g^g.", "g.g.g"], "sol_baculo")
        if brillo: EF.brillo(c, top, 4 if f == "a1" else 5, EF.LUZ[0], 220)             # el sol del báculo se enciende
        if f == "a2":                                  # y caen motas de luz por delante
            for (dx, dy) in ((4, 2), (6, 6), (3, 9), (7, 11), (5, 14)):
                EF.fx(c, md[0] + dx, md[1] + dy - 6, EF.LUZ[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, md[0] + dx + ex, md[1] + dy - 6 + ey, EF.LUZ[1], 150)
    POS = {"a0": dict(cuello=(21, 17)), "a1": dict(cuello=(21, 16)), "a2": dict(cuello=(22, 16)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO, "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": SOMBRERO_CONSAGRADOR, "ancla": (-6, -12),
                  "torso": tunica("%", "&", "&", raya=lambda nx: (nx, nx + 1)), "sin_piernas": True, "arma": arma, "arma_encima": True,
                  "encima": lambda c, p, f: [c.pon(p["cuello"][0] + 1, p["cuello"][1] + k, "!", "_estola") for k in range(2, 16)], "poses": POS, "puno": "~",
                  "manos": {"idle": ((18, 24), (27, 22)), "w1": ((19, 25), (27, 23)), "w2": ((18, 24), (26, 22)),
                            "a0": ((17, 23), (26, 17)), "a1": ((18, 22), (27, 14)), "a2": ((17, 22), (28, 15))}})

# --------------------------------------------------------------------------------------------- Inquisidor
SOMBRERO_INQUISIDOR = ["....kkkk....",
                       "...k++++k...",
                       "kkk!!!!!!kkk",
                       "k++++++++++k",
                       "..k~o~~o~k..",
                       "..k??????k..",
                       "...k????k...",
                       "....kkkk...."]

def inquisidor():
    """Inquisidor: sombrero negro de ala ancha con la banda roja, el embozo rojo y el abrigo rojo; el hacha grande con el
    sol grabado, a dos manos. Avanza implacable; la alza por encima de la cabeza y la descarga."""
    ANG = {"idle": -1.3, "w1": -1.25, "w2": -1.35, "a0": -1.75, "a1": -0.6, "a2": 0.6}
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        culo = (md[0] - ux * 5, md[1] - uy * 5); cab = (md[0] + ux * 11, md[1] + uy * 11)
        asta(c, culo, cab)
        for k in range(-2, 3):
            for j in range(1, 5 - abs(k)): c.pon(cab[0] - ux * k + vx * j, cab[1] - uy * k + vy * j, "S" if j >= 4 - abs(k) else "H", "arma")
        c.pon(cab[0] + vx * 2, cab[1] + vy * 2, "!", "_sol_hacha")
        if f == "a1": EF.media_luna(c, md, 13, a - 1.2, a, 3.5)                        # el hachazo
        if f == "a2":                                  # el hachazo marca: el sol de Asmodeo queda ardiendo donde da
            EF.media_luna(c, md, 13, a - 1.4, a, 4.5, alfa=210); x, y = cab[0] + vx * 2 + 2, cab[1] + vy * 2 + 1
            EF.impacto(c, x, y, 4, cols=EF.FUEGO)
            for (dx, dy) in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1), (-2, -2), (2, 2), (2, -2), (-2, 2)): EF.fx(c, x + 3 + dx, y + dy, EF.FUEGO[1] if abs(dx) < 2 else EF.FUEGO[2], 230)
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 5, ny), (nx + 4, ny), (cx + 5, cy + 6), (cx - 6, cy + 6)], "R", "abrigo", lambda x, y: "R" if x < (cx + nx) / 2 else "r")
        c.linea((cx - 5, cy - 1), (cx + 4, cy - 2), "e", "_cinto"); c.pon(cx - 1, cy - 1, "G", "_cinto")
    return a_pie({"ojo": OJO, "pierna": ("q", "z"), "brazo": ("R", "r"), "cabeza": SOMBRERO_INQUISIDOR, "ancla": (-6, -11), "bota": "eee",
                  "torso": torso, "arma": arma, "poses": CUERPO_GOLPE, "puno": "~",
                  "manos": {"idle": ((23, 25), (26, 22)), "w1": ((23, 26), (26, 23)), "w2": ((22, 25), (25, 22)),
                            "a0": ((27, 16), (28, 15)), "a1": ((27, 19), (29, 19)), "a2": ((29, 25), (31, 25))}})

# --------------------------------------------------------------------------------------------- Primado de Ithranor
MITRA = ["....kk....",
         "...k%%k...",
         "..k%!%%k..",
         "..k!!!%k..",
         ".k%%!%%%k.",
         ".kGGGGGGk.",
         ".k~~~~~~k.",
         ".k~~o~~ok.",
         ".k~~~#~~k.",
         "..k~~~~k..",
         "...kkkk..."]

def primado():
    """Primado de Ithranor: la mitra blanca con la cruz roja y la banda de oro, la cara del anciano, la capa pluvial roja
    sobre el hábito blanco; el báculo de oro. Camina solemne; alza el báculo y lo baja apuntando, y sale un rayo de luz."""
    def capa(c, p, f):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; vu = {"w1": 1, "w2": 2, "a1": 2, "a2": 3}.get(f, 0)
        c.poli([(nx - 4, ny + 1), (nx + 2, ny + 1), (cx - 1, cy + 8), (cx - 6, cy + 10), (cx - 10 - vu, cy + 9), (cx - 8 - vu, cy + 2)], "C", "capa",
               lambda x, y: "x" if x < cx - 7 else "C")
        c.linea((nx - 3, ny + 2), (cx - 9 - vu, cy + 9), "g", "_ribete")
    def arma(c, p, f, mt, md):
        a = {"a0": -1.6, "a1": -0.9, "a2": -0.15}.get(f, -1.4); ux, uy = math.cos(a), math.sin(a)
        top = (md[0] + ux * 11, md[1] + uy * 11); c.linea((md[0] - ux * 6, md[1] - uy * 6), top, "G", "baculo")
        c.rejilla(int(top[0]) - 1, int(top[1]) - 3, [".gg", "g.g", "..g"], "baculo")
        if f == "a1": EF.brillo(c, top, 3.5, EF.LUZ[0], 220)
        if f == "a2":                                  # el rayo de luz, recto, desde el báculo
            EF.brillo(c, top, 4, EF.LUZ[0], 240); EF.haz(c, (top[0] + 2, top[1]), 10, a, grosor=1)
            EF.impacto(c, top[0] + 2 + math.cos(a) * 11, top[1] + math.sin(a) * 11, 4, cols=EF.LUZ)
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO, "pierna": ("%", "&"), "brazo": ("C", "x"), "cabeza": MITRA, "ancla": (-4, -11),
                  "torso": tunica("%", "&", "&", raya=lambda nx: (nx, nx + 1)), "sin_piernas": True, "capa": capa, "arma": arma, "arma_encima": True,
                  "poses": POS, "puno": "~", "lienzo": (44, 44), "desplaza": (2, 4),
                  "manos": {"idle": ((18, 24), (26, 23)), "w1": ((19, 25), (26, 24)), "w2": ((18, 24), (25, 23)),
                            "a0": ((17, 23), (27, 18)), "a1": ((18, 22), (28, 18)), "a2": ((17, 22), (30, 21))}})

# --------------------------------------------------------------------------------------------- Hermano de la Pica
COFIA_MALLA = ["...kkkkk...",
               "..kmmmmnk..",
               ".kmmmmmnnk.",
               ".kmmkkkkkk.",
               ".kmk&o&&ok.",
               ".kmk&&&&&k.",
               ".kmmk&&&&k.",
               "..kmmnnnk..",
               "...kkkkk..."]

def hermano_pica():
    """Hermano de la Pica: la cofia de malla y el embozo gris, el hábito blanco con el sol sobre la cota; la pica.
    Avanza en fila; estocada a fondo."""
    # los hermanos alzan la pica en vertical como un estandarte, la abaten de golpe y cargan detrás de ella
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        atras = 6 if f == "a0" else 15
        culo = (mt[0] - ux * atras, mt[1] - uy * atras); punta = (md[0] + ux * 7, md[1] + uy * 7)
        asta(c, culo, punta); punta_acero(c, punta, a, 4)
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a0":
            for (dx, dy) in ((1, 3), (2, 3), (1, 4), (2, 5)): c.pon(punta[0] + dx, punta[1] + dy, "!", "banderola")   # la banderola roja
        if f == "a1": EF.media_luna(c, md, 9, a - 0.8, a + 0.1, 3, cols=EF.LUZ)
        if f == "a2": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12); EF.impacto(c, tip[0] + 1, tip[1], 4)
    return a_pie({"ojo": OJO, "pierna": ("m", "n"), "brazo": ("m", "n"), "cabeza": COFIA_MALLA, "ancla": (-5, -12), "bota": "ddd",
                  "torso": sobreveste(), "arma": arma, "poses": CUERPO_ESTOCADA, "puno": "d",
                  "manos": {"idle": ((21, 25), (26, 21)), "w1": ((21, 26), (26, 22)), "w2": ((20, 25), (25, 21)),
                            "a0": ((25, 27), (26, 21)), "a1": ((22, 25), (28, 21)), "a2": ((24, 25), (31, 23))}})

# --------------------------------------------------------------------------------------------- Eco del Alba
CAPUCHA_ALBA = [".....kk.....",
                "....kPPk....",
                "...kPPPpk...",
                "..kPPpppPk..",
                "..kPp///pk..",
                ".kPp//////k.",
                ".kPp/o//o/k.",
                ".kPp//////k.",
                ".kPp//////k.",
                ".kPPp///ppk.",
                "..kPPpppPk.."]

def eco_alba():
    """Eco del Alba: un santo de luz, la capucha clara con el vacío por cara y los rayos dorados a su alrededor; flota y
    deja jirones de luz. Para atacar junta las manos y suelta un haz de luz por delante."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-2, 0), "a1": (2, 0), "a2": (3, 0)}
    for f in FOTOS:
        dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, OJO, EQ); c.fuerte = ("brazo",)
        cola = {"w1": 2, "w2": -1, "a1": 3, "a2": 4}.get(f, 0)
        for k in range(8):                                   # los rayos, detrás de la cabeza
            a = -math.pi / 2 + (k - 3.5) * 0.42; r0, r1 = 8, 11 + (k % 2) * 2
            c.linea(d(21 + math.cos(a) * r0, 14 + math.sin(a) * r0), d(21 + math.cos(a) * r1, 14 + math.sin(a) * r1), "g", "rayos")
        c.poli([d(16, 19), d(25, 19), d(28, 25), d(27, 31), d(22, 34), d(16, 36), d(8 - cola, 33 + (cola > 2)), d(12, 28), d(13, 23)], "p", "tunica",
               lambda x, y: "P" if x < 17 + dx and y < 28 + dy else ("i" if y > 31 + dy or x > 25 + dx else "p"))
        for (x, y) in [(9 - cola, 34), (6 - cola, 33), (12, 36), (4 - cola, 32), (15, 36)]: c.pon(*d(x, y), "^", "tunica")
        c.rejilla(15 + dx, 9 + dy, CAPUCHA_ALBA, "cabeza")
        c.pon(*d(21, 20), "g", "_colgante")
        mano = {"a0": (25, 20), "a1": (29, 21), "a2": (29, 21)}.get(f, (26, 23)); mano = (mano[0] + dx, mano[1] + dy)
        brazo(c, d(23, 20), ik(d(23, 20), mano, 4, 4, 1), mano, "p", "i", "brazo_d", "P")
        if f == "a0": EF.brillo(c, (mano[0] + 1, mano[1]), 3, EF.LUZ[0], 200)
        if f == "a1": EF.brillo(c, (mano[0] + 1, mano[1]), 3, EF.LUZ[0], 230); EF.haz(c, (mano[0] + 2, mano[1]), 5, 0, chispas_=False)
        if f == "a2": EF.haz(c, (mano[0] + 2, mano[1]), 12, 0); EF.impacto(c, mano[0] + 14, mano[1], 4, cols=EF.LUZ)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- montados
def caballero_vigilia():
    """Caballero de la Vigilia: el caballo bardado en blanco con los soles rojos, el caballero de armadura blanca y gran
    yelmo; la lanza con el pendón del sol. Galopa con la lanza alta y la baja en ristre para la carga."""
    fotos = {}
    LANZA = {"idle": (-0.9, (31, 18)), "w1": (-0.75, (31, 18)), "w2": (-0.8, (31, 17)), "a0": (-1.25, (30, 16)), "a1": (-0.08, (32, 18)), "a2": (-0.04, (34, 18))}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("lanza", "brazo", "mano")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "P", "p", "i", "i", testera="S", dy=dy, cabeza_baja=1 if f in ("a1", "a2") else 0)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(14, 20), (39, 19), (42, 26), (41, 35), (36, 34), (31, 36), (26, 34), (21, 36), (16, 34), (12, 35), (11, 26)]), "%", "gualdrapa",
               lambda x, y: "&" if y >= 33 + dy else "%")
        sol(c, 20, 27 + dy, "_sol1"); sol(c, 33, 27 + dy, "_sol2")
        c.poli(g([(14, 21), (40, 20), (40, 22), (14, 23)]), "T", "franja_bando")
        ade = 2 if f in ("a1", "a2") else 0
        c.tramo((26, 21 + dy), (29, 27 + dy), 3, "%", "&", "pierna_j"); c.tramo((29, 27 + dy), (28, 31 + dy), 2, "%", "&", "pierna_j")
        c.poli(g([(23 + ade, 11), (30 + ade, 11), (31 + ade, 17), (29, 22), (24, 22), (22 + ade, 16)]), "%", "jinete", lambda x, y: "P" if x < 27 + ade else "&")
        sol(c, 27 + ade, 16 + dy, "_sol_pecho")
        c.rejilla(21 + ade, 3 + dy, GRAN_YELMO, "yelmo")
        ang, mano = LANZA[f]; mano = (mano[0] + ade, mano[1] + dy); ux, uy = math.cos(ang), math.sin(ang)
        culo = (mano[0] - ux * 12, mano[1] - uy * 12); punta = (mano[0] + ux * 24, mano[1] + uy * 24)
        asta(c, culo, punta, pieza="lanza"); punta_acero(c, punta, ang, 4, "lanza")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 14)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5)
        bx, by = mano[0] + ux * 15, mano[1] + uy * 15
        c.poli([(bx, by), (bx + ux * 6, by + uy * 6), (bx + ux * 4 + 1, by + uy * 4 + 4), (bx + 1, by + 4)], "%", "pendon")
        c.pon(bx + ux * 3 + 0.5, by + uy * 3 + 2, "!", "_pendon_sol")
        brazo(c, (28 + ade, 14 + dy), ik((28 + ade, 14 + dy), mano, 3.5, 3.5, 1), mano, "%", "&", "brazo_d", "&")
        fotos[f] = c.imagen()
    return fotos

PAL.update({"{": (240, 236, 228), "}": (204, 198, 188), "|": (156, 150, 142), ":": (110, 104, 98),
            "[": (176, 160, 140), "]": (128, 114, 98), ";": (84, 74, 64)})   # el hipogrifo: blanco de águila, pardo gris de caballo

def hipogrifo():
    """Jinete de hipogrifo: el hipogrifo no es un grifo. Por delante es águila (la cabeza blanca de pico curvo, el cuello
    de plumas y las patas delanteras de garras), pero por detrás es caballo: el anca, las patas traseras con su corvejón
    y sus cascos, y la cola larga de crin que ondea. Encima, el paladín de acero con la lanza. Aletea despacio en reposo y
    rápido al moverse; para atacar se lanza con las garras por delante y el paladín clava la lanza."""
    fotos = {}
    ALA = {"idle": "media", "w1": "arriba", "w2": "abajo", "a0": "arriba", "a1": "abajo", "a2": "media", "v1": "arriba", "v2": "abajo"}
    for f in FOTOS + VUELO:
        c = Lienzo(58, 48, OJO, EQ); c.fuerte = ("lanza", "brazo", "mano", "garra", "casco")
        dy = {"w1": -1, "w2": 1, "a0": -2, "a1": 0, "a2": 1, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 1, "a2": 2}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        lejana = {"arriba": [(22, 20), (14, 2), (20, 1), (28, 14)], "media": [(22, 20), (10, 8), (16, 6), (28, 15)], "abajo": [(22, 21), (8, 30), (14, 32), (28, 19)]}[al]
        c.poli(d(lejana), "|", "ala_t", lambda x, y: "|" if (x + y) % 4 else ":")
        # la pata trasera lejana: de caballo, estirada hacia atrás, con el corvejón y el casco
        pata(c, d([(16, 27), (12, 31), (9, 30), (5, 33)]), [5, 3, 2], "]", ";", ";", "pata_t1")
        c.rejilla(3 + dx, 32 + dy, ["kkk", "kkk"], "casco_t1")
        # la cola de caballo: larga, de crin, ondea hacia atrás
        ond = {"w1": -1, "w2": 1, "v1": -1, "v2": 1, "a1": 1, "a2": 2}.get(f, 0)
        c.poli(d([(13, 23), (8, 22 + ond), (3, 24 + ond), (0, 29 + ond), (2, 30 + ond), (6, 27 + ond), (11, 27)]), "}", "cola",
               lambda x, y: ";" if (x + y) % 3 == 0 else "]")
        # la pata delantera lejana: de águila, nace bajo el pecho y en sombra
        lej = {"a1": [(30, 28), (35, 31), (40, 32)], "a2": [(30, 28), (36, 30), (42, 30)]}.get(f, [(30, 28), (32, 33), (35, 36)])
        pata(c, d(lej), [4, 3], "}", "|", "j", "garra_lejana")
        lx, ly = d([lej[-1]])[0]; c.rejilla(int(lx), int(ly) - 1, ["jj", "j.", "j."], "garra_lejana")
        # el cuerpo: el anca redonda de caballo detrás y el pecho de plumas delante
        c.poli(d([(12, 22), (22, 20), (36, 20), (40, 25), (37, 31), (17, 32), (11, 28)]), "{", "cuerpo",
               lambda x, y: ("{" if y < 25 + dy else "}") if x > 24 + dx else ("[" if y < 26 + dy else "]"))
        c.linea(d([(24, 21), (25, 30)])[0], d([(24, 21), (25, 30)])[1], "}", "_muda")          # donde acaban las plumas y empieza el pelo
        # la pata trasera cercana: de caballo, recogida, con el casco
        pt = {"a1": [(19, 28), (15, 33), (12, 32), (8, 35)], "a2": [(19, 28), (14, 32), (10, 31), (6, 33)]}.get(f, [(19, 28), (15, 33), (13, 32), (10, 36)])
        pata(c, d(pt), [6, 3, 2], "[", "]", "]", "pata_t2")
        hx, hy = d([pt[-1]])[0]; c.rejilla(int(hx) - 1, int(hy), ["kkkk", "k;;k"], "casco_t2")
        c.poli(d([(34, 21), (39, 13), (45, 13), (44, 21), (39, 26)]), "{", "cuello", lambda x, y: "{" if x < 42 + dx else "}")
        c.rejilla(40 + dx, 9 + dy, ["..kkkk....", ".k{{{{k...", "k{{{{{{kk.", "k{{fo{{ggk", "k}{{{{ggjk", ".k}}{{kjk.", "..k}}k.k.."], "cabeza_g")
        garra = {"a1": [(35, 27), (41, 29), (46, 29)], "a2": [(35, 27), (42, 28), (48, 27)]}.get(f, [(35, 27), (39, 31), (43, 33)])
        pata(c, d(garra), [4, 3], "{", "}", "j", "garra")
        gx, gy = d([garra[-1]])[0]; c.rejilla(int(gx), int(gy) - 1, ["gg.", "g.g", "g.g"], "garra")
        # el paladín
        c.tramo(*d([(26, 21), (28, 27)]), 3, "s", "d", "pierna_j")
        c.poli(d([(23, 11), (30, 11), (31, 17), (29, 22), (24, 22), (22, 16)]), "S", "jinete", lambda x, y: "S" if x < 27 + dx else "s")
        sol(c, 27 + dx, 16 + dy, "_sol_jinete")
        c.rejilla(21 + dx, 3 + dy, GRAN_YELMO, "yelmo")
        cercana = {"arriba": [(20, 21), (8, 8), (2, 0), (14, 1), (24, 8), (30, 16)], "media": [(20, 21), (6, 14), (0, 10), (12, 8), (24, 12), (30, 17)],
                   "abajo": [(20, 22), (6, 32), (2, 38), (14, 36), (26, 26), (30, 19)]}[al]
        c.poli(d(cercana), "{", "ala_d", lambda x, y: "}" if (x * 2 + y) % 9 == 0 else ("{" if (x + y) % 5 else "|"))
        ang = {"a0": -0.5, "a1": -0.12, "a2": -0.05}.get(f, -0.14)
        mano = d([(31, 16)])[0]; ux, uy = math.cos(ang), math.sin(ang)
        c.linea((mano[0] - ux * 17, mano[1] - uy * 17), (mano[0] + ux * 22, mano[1] + uy * 22), "W", "lanza")
        punta_acero(c, (mano[0] + ux * 22, mano[1] + uy * 22), ang, 4, "lanza")
        tip = (mano[0] + ux * 26, mano[1] + uy * 26)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 14)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5)
        brazo(c, d([(28, 14)])[0], ik(d([(28, 14)])[0], mano, 3, 3, 1), mano, "S", "s", "brazo_d", "d")
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Cruzado", cruzado), ("cazador", "Vigía del Camino", vigia), ("arcanista", "Oficiante del Alba", oficiante),
          ("paladin", "Paladín de la Pureza", paladin_pureza), ("picaro", "Confesor", confesor), ("sanador", "Consagrador", consagrador),
          ("inquisidor", "Inquisidor", inquisidor), ("lider", "Primado de Ithranor", con_habilidad(primado, FAC)), ("piquero", "Hermano de la Pica", hermano_pica),
          ("catafracto", "Caballero de la Vigilia", caballero_vigilia), ("jinete_alado", "Jinete de hipogrifo", hipogrifo), ("eco", "Eco del Alba", eco_alba)]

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
