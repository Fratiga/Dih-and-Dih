"""Los Clanes de Okran en el tablero: seis fotogramas por tropa (ocho el Águila, que vuela), con tablero_anim.py. Como en
los retratos retocados por el usuario: piel morena, pieles pardas y negras, hueso, hachas de acero gris, ojos amarillos;
los goliath de piel gris, el bruto con cabeza de bisonte, el acechador hombre lobo, el berserker de rastas rojizas y el
eco de los ancestros con su capucha de cuernos. Se mueven como gente de las Tierras Altas: pasos largos y pesados, los
golpes de arriba abajo con todo el cuerpo.
Uso: python tablero_okran.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tablero_criaturas import cuerpo, cuatro_patas
from tropas_px import PAL
import efectos as EF

FAC = "okran"
OJO = (255, 210, 74)
PAL.update({"%": (110, 80, 58), "&": (80, 58, 42), "|": (54, 40, 30),          # piel morena
            "+": (92, 76, 60), "=": (64, 52, 42), "/": (40, 33, 28),           # pieles pardas
            "!": (140, 144, 150), "?": (104, 108, 116), "(": (70, 74, 82),     # goliath, piel gris
            "^": (216, 206, 182), "~": (160, 150, 128),                        # hueso
            "$": (92, 66, 44), ")": (62, 44, 30),                              # bisonte
            "<": (124, 120, 114), ">": (88, 84, 82), "#": (56, 54, 54),        # lobo gris
            "*": (154, 242, 122), "@": (156, 48, 38),                          # brillo verde del chamán, pintura de guerra
            "{": (124, 88, 56), "}": (84, 58, 38), "[": (206, 190, 156), "]": (160, 144, 112),   # águila: pardo y crema
            ";": (40, 30, 24), ":": (118, 56, 36),                             # pelo negro, rastas rojizas
            "'": (178, 182, 186), '"': (132, 136, 142), "`": (92, 96, 102), "_": (14, 14, 18),   # el eco: humo gris y la cara negra
            "-": (234, 224, 198)})                                             # marfil

# --------------------------------------------------------------------------------------------- cabezas
PELO_LARGO = ["...kkkkk...",
              "..k;;;;;k..",
              ".k;;;;;;;k.",
              ".k;;%%%%%k.",
              ".k;;@o%@ok.",
              ".k;;%%%%&k.",
              ".k;;;%%&&k.",
              "..k;;;&&k..",
              "..k;;kkk..."]

TRENZAS_PINTURA = ["...kkkkk....",       # guerrera: trenzas largas por delante del hombro, con cuentas de hueso, y los tajos rojos
                   "..k;;;;;k...",       # de pintura sobre los ojos
                   ".k;;;;;;;k..",
                   ".k;;@%@%%k..",
                   ".k;;%o%%o;k.",
                   ".k;;@%@%&;k.",
                   ".k;;;%%&&^k.",
                   "..k;;;&&k;k.",
                   "..k;;kkkk^..",
                   ".........;..",
                   ".........^.."]

TRENZA = ["...kkkkk....",                # lanzadora: una trenza larga que cae por delante, con cuentas de hueso
          "..k;;;;;k...",
          ".k;;;;;;;k..",
          ".k;;%%%%%;k.",
          ".k;%o%%o%;k.",
          ".k;%%%%%&^k.",
          "..k;%&&&k;..",
          "...kkkkk.;..",
          ".........^..",
          ".........;.."]

PLUMAS_CHAMANA = ["^.^.^.^....",
                  "k^k^k^k....",
                  ".kk;;;;kk..",
                  ".k;;;;;;;k.",
                  ";k;;%%%%%k.",
                  ";k;;%o%%ok.",
                  "^k;;*%%%*k.",
                  ";k;;%%%%&k.",
                  ";.k;;&&&k..",
                  "^..kkkkk...",
                  ";.........."]

RASTAS_LARGAS = [":.:.:.:.:..",
                 ".:::::::::.",
                 "::kkkkkkk::",
                 ":k:%%%%%%k:",
                 ":k%o%%%o%k:",
                 ":k%%%%%%&k:",
                 ":k%%kk%%&k:",
                 ":.k%&&&&k.:",
                 ":..kkkkk..:",
                 ":.........:"]

GOLIATH_CICATRIZ = ["...kkkkk...",
                    "..k!!!!!k..",
                    ".k!!!!!(?k.",
                    ".k!!!!(!?k.",
                    ".k!o!!!o?k.",
                    ".k!!!!!!?k.",
                    ".k(!!!!?(k.",
                    "..k(???(k..",
                    "...kkkkk..."]

MOÑO = ["....k.k....",
        "...k^k;k...",
        "...kk;;kk..",
        "..k;;;;;;k.",
        ".k;;%%%%%k.",
        ".k;%o%%o%k.",
        ".k;%%%%%&k.",
        "..k;%&&&k..",
        "...kkkkk..."]

GOLIATH = ["...kkkkk...",
           "..k!!!!!k..",
           ".k!!!!!!?k.",
           ".k!!!!!!?k.",
           ".k!o!!!o?k.",
           ".k!!!!!!?k.",
           ".k(!!!!?(k.",
           "..k(???(k..",
           "...kkkkk..."]

CRANEO_CIERVO = ["^.^.....^.^",
                 ".^^.....^^.",
                 "..^kkkkk^..",
                 "..k^^^^^k..",
                 ".k^^^^^^^k.",
                 ".k^kok^kok.",
                 ".k^^^^^^~k.",
                 "..k^~^~^k..",
                 "..k~^~^~k..",
                 "...kkkkk..."]

PLUMAS_CHAMAN = ["^.^.^.^....",
                 "k^k^k^k....",
                 ".kk;;;;kk..",
                 ".k;;;;;;;k.",
                 ".k;;%%%%%k.",
                 ".k;;%o%%ok.",
                 ".k;;*%%%*k.",
                 ".k;;%%%%&k.",
                 "..k;;&&&k..",
                 "...kkkkk..."]

OSO = [".kk....kk..",
       "k++k..k++k.",
       "k+++++++++k",
       "k++/+++++++k",
       ".k+++++++/+k",
       ".k;%%%%%%k.",
       ".k;%o%%o%k.",
       ".k;%%%%%&k.",
       "..k;&&&&k..",
       "...kkkkk..."]

RASTAS = [":.:.:.:.:..",
          ".:::::::::.",
          "::kkkkkkk::",
          ":k:%%%%%%k:",
          ":k%o%%%o%k.",
          ".k%%%%%%&k:",
          ":k%%kk%%&k.",
          ".:k%&&&&k.:",
          "..:kkkkk:.."]

BISONTE = ["^^k......k^^.",
           "k^^k....k^^k.",
           ".kk^kkkkk^kk.",
           ".k$$$$$$$$k..",
           "k$$$$$$$$$$k.",
           "k$$o$$$$o$$k.",
           "k)$$$$$$$$$$k",
           "k))$$$$$$$$$k",
           ".k))$$$kkkkk.",
           "..k)))$$k....",
           "...kkkkkk...."]

HOMBRE_LOBO = ["..k...k....",
               ".k<k.k<k...",
               ".k<<k<<<kk.",
               "k<<<<<<<<<k",
               "k<<o<<<o<<kk",
               ".k<<<<<<<>>k",
               "..k>><<>>kk.",
               "...kk>>kk...",
               "....kkkk...."]

CAPUCHA_ANCESTRO = ["^k.......k^",
                    "k^k.kkk.k^k",
                    ".k^k'''k^k.",
                    "..k''''\"k..",
                    ".k''____\"k.",
                    ".k'__o_o_\"k",
                    ".k'______\"k",
                    ".k'_k_k__\"k",
                    ".k''____\"\"k",
                    "..k''\"\"\"\"k.",
                    "..k'''\"\"\"k."]

# --------------------------------------------------------------------------------------------- herramientas
def pieles(col, som, piel="%", piel_s="&"):
    """el torso desnudo con un manto de pieles sobre los hombros y el cinto"""
    def t(c, p):
        torso_simple(piel, piel_s)(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        c.poli([(nx - 6, ny + 5), (nx - 5, ny - 1), (nx + 5, ny - 1), (nx + 6, ny + 4), (nx + 2, ny + 3), (nx - 2, ny + 5)], col, "pieles",
               lambda x, y: som if (x + y) % 4 == 0 or x > nx + 2 else col)
        for k in (-5, -2, 1, 4): c.pon(nx + k, ny + 5 - (k > 0), som, "pieles")
    return t

def collar_dientes(c, p):
    (nx, ny) = p["cuello"]
    for (dx, dy) in ((-2, 2), (0, 3), (2, 3), (4, 2)): c.pon(nx + dx, ny + dy, "^", "_collar")

def hacha(c, mano, ang, largo=10, atras=3, doble=False, hoja=4, pieza="arma"):
    """hacha de asta: el mango de madera desde un poco detrás de la mano y la hoja de acero al final, con el filo hacia
    delante del golpe; doble = de dos hojas (la de atrás más pequeña)"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    culo = (mano[0] - ux * atras, mano[1] - uy * atras); cab = (mano[0] + ux * largo, mano[1] + uy * largo)
    asta(c, culo, cab, pieza=pieza)
    for j in range(1, hoja + 1):
        a = 1 + (j >= hoja - 1)
        for k in range(-a, a + 1):
            c.pon(cab[0] - ux * k + vx * j, cab[1] - uy * k + vy * j, "H" if j == hoja else ("S" if k <= 0 else "s"), pieza)
    if doble:
        for j in range(1, hoja - 1):
            for k in range(-1, 2): c.pon(cab[0] - ux * k - vx * j, cab[1] - uy * k - vy * j, "S" if j < hoja - 2 else "H", pieza)
    c.pon(cab[0] + ux, cab[1] + uy, "s", pieza)

def jabalina(c, mano, ang, largo=9, pieza="arma"):
    """jabalina de hueso: el asta clara y la punta de hueso afilada"""
    ux, uy = math.cos(ang), math.sin(ang)
    c.linea((mano[0] - ux * 5, mano[1] - uy * 5), (mano[0] + ux * largo, mano[1] + uy * largo), "~", pieza)
    for k in range(3): c.pon(mano[0] + ux * (largo + k), mano[1] + uy * (largo + k), "^", pieza)

def baston_sonajas(c, mano, ang, col="W", pieza="arma"):
    """bastón con sonajas y amuletos colgados de la cabeza"""
    ux, uy = math.cos(ang), math.sin(ang)
    culo = (mano[0] - ux * 10, mano[1] - uy * 10); cab = (mano[0] + ux * 6, mano[1] + uy * 6)
    asta(c, culo, cab, col, "w", pieza)
    c.rejilla(int(cab[0]) - 1, int(cab[1]) - 2, [".^.", "^~^", ".^."], pieza)
    for (dx, dy) in ((-2, 2), (2, 2), (-2, 3), (2, 4)): c.pon(cab[0] + dx, cab[1] + dy, "^" if dy % 2 else "~", pieza)

def chispas_verdes(c, x, y, puntos, pieza="_motas"):
    """las chispas del chamán: motas verdes que brillan, sin perfil (efectos.py)"""
    for i, (dx, dy) in enumerate(puntos):
        EF.fx(c, x + dx, y + dy, (214, 255, 190) if i % 2 else (154, 242, 122))
        for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, x + dx + ex, y + dy + ey, (110, 200, 90), 120)

def zarpazo3(c, centro, r=6, a0=-1.3, a1=0.6, alfa=255):
    """el zarpazo de tres garras: tres arcos juntos"""
    for k in (-2, 0, 2): EF.media_luna(c, (centro[0] + k * 0.5, centro[1] + k), r, a0, a1, 1.8, alfa=alfa)

GOLPE_MANOS = {"idle": ((21, 26), (25, 24)), "w1": ((21, 27), (25, 25)), "w2": ((20, 26), (24, 24)),
               "a0": ((18, 17), (20, 15)), "a1": ((25, 19), (28, 18)), "a2": ((27, 25), (30, 25))}
GOLPE_ANG = {"idle": -0.9, "w1": -0.85, "w2": -0.95, "a0": -2.6, "a1": -0.6, "a2": 0.5}

# --------------------------------------------------------------------------------------------- Guerrero de clan
def guerrero(cabeza=None, piel=("%", "&"), puno="&"):
    """Guerrero de clan: el pelo largo y negro, la pintura de guerra roja en la cara, el manto de pieles sobre el torso
    desnudo; el hacha de dos manos de doble hoja. Camina con el hacha al hombro; la alza detrás de la cabeza y descarga."""
    # el salto de la horda: se agacha con el hacha atrás y abajo, salta con ella alzada por delante y cae partiendo el suelo
    ANG = dict(GOLPE_ANG, a0=2.5, a1=-1.05, a2=0.95)
    MANOS = dict(GOLPE_MANOS, a0=((17, 28), (19, 27)), a1=((29, 14), (31, 13)), a2=((27, 28), (30, 29)))
    POS = dict(CUERPO_GOLPE)
    POS["a0"] = dict(cadera=(20, 30), cuello=(20, 20), rodilla_d=(24, 33), pie_d=(26, 37), rodilla_t=(16, 33), pie_t=(13, 37))
    POS["a1"] = dict(cadera=(22, 24), cuello=(24, 14), rodilla_d=(27, 26), pie_d=(26, 31), rodilla_t=(18, 28), pie_t=(15, 31))
    POS["a2"] = dict(cadera=(22, 30), cuello=(25, 21), rodilla_d=(27, 32), pie_d=(29, 37), rodilla_t=(17, 34), pie_t=(12, 37))
    def arma(c, p, f, mt, md):
        a = ANG[f]; hacha(c, md, a, 9, 4, doble=True)
        cab = (md[0] + math.cos(a) * 10, md[1] + math.sin(a) * 10)
        if f == "a0": EF.humo(c, (p["pie_t"][0] - 2, 37), 2, semilla=3, cols=((206, 190, 160), (160, 144, 116), (110, 98, 78)), fuerza=150)
        if f == "a1": EF.velocidad(c, (p["pie_t"][0] + 2, 32), -math.pi / 2, 6, 2)          # el salto
        if f == "a2":
            EF.media_luna(c, md, 11, a - 1.6, a, 4, alfa=200); EF.impacto(c, cab[0], cab[1], 5)
            for (dx, s_) in ((-4, 2), (3, 3), (8, 4)): EF.humo(c, (cab[0] + dx, 37), 2.5, semilla=s_, cols=((206, 190, 160), (160, 144, 116), (110, 98, 78)), fuerza=190)
    return a_pie({"ojo": OJO, "pierna": ("=", "/"), "brazo": piel, "cabeza": cabeza or PELO_LARGO, "ancla": (-5, -12), "bota": "///",
                  "torso": pieles("+", "=", *piel), "arma": arma, "poses": POS, "puno": puno, "manos": MANOS})

# --------------------------------------------------------------------------------------------- Lanzador de huesos
def cazador(cabeza=None):
    """Lanzador de huesos: el moño con una pluma, el collar de dientes y el haz de jabalinas de hueso a la espalda. Echa
    el brazo atrás con la jabalina, la lanza y sale volando."""
    POS = {"a0": dict(cuello=(19, 17), cadera=(20, 27)), "a1": dict(cuello=(23, 17), cadera=(21, 27), rodilla_d=(25, 32), pie_d=(28, 37)),
           "a2": dict(cuello=(23, 18), cadera=(21, 28), rodilla_d=(25, 32), pie_d=(28, 37)), "w1": zancada("d"), "w2": zancada("t")}
    def torso(c, p):
        torso_simple("%", "&")(c, p); collar_dientes(c, p)
    def capa(c, p, f):
        nx, ny = p["cuello"]
        for k in range(4): c.linea((nx - 6 + k, ny + 8), (nx - 9 + k, ny - 5 + (k % 2)), "~" if k % 2 else "^", "haz")
        c.linea((nx - 7, ny + 3), (nx - 3, ny + 3), "e", "haz")
    def arma(c, p, f, mt, md):
        if f == "a0": jabalina(c, md, -0.08, 7)                  # de costado: el brazo atrás a la altura del pecho
        elif f == "a1": jabalina(c, md, -0.1, 8)
        elif f == "a2": EF.jabalina(c, md[0] + 16, md[1] - 2, 0, hueso=True)          # la jabalina de hueso, volando
        else: jabalina(c, md, -1.35, 7)
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("%", "&"), "cabeza": cabeza or MOÑO, "ancla": (-5, -11), "bota": "///",
                  "torso": torso, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "&",
                  "manos": {"idle": ((19, 26), (26, 23)), "w1": ((19, 27), (26, 24)), "w2": ((18, 26), (26, 23)),
                            "a0": ((19, 25), (11, 23)), "a1": ((19, 25), (27, 21)), "a2": ((19, 24), (30, 21))}})

# --------------------------------------------------------------------------------------------- Chamán de huesos
def arcanista():
    """Chamán de huesos: el cráneo de ciervo por máscara, con las astas, y los ojos verdes dentro; pieles negras hasta los
    pies y el bastón de sonajas. Sacude el bastón y lanza un espíritu verde de hueso por delante."""
    VERDE = (154, 242, 122)
    def arma(c, p, f, mt, md):
        ang = {"a0": -1.45, "a1": -0.9, "a2": -0.5}.get(f, -1.45)
        baston_sonajas(c, md, ang)
        cx, cy = md[0] + math.cos(ang) * 6, md[1] + math.sin(ang) * 6
        if f == "a1": chispas_verdes(c, cx, cy, ((2, -1), (3, 1), (1, 2), (4, -2)))
        if f == "a2":                                 # el espíritu verde: una calavera de luz con su estela de fuego fantasma
            EF.llamas(c, (cx + 11, cy), math.pi, 9, semilla=5, cols=((214, 255, 190), (154, 242, 122), (80, 160, 70)))
            EF.brillo(c, (cx + 12, cy), 3.5, (154, 242, 122), 220)
            for (dx, dy) in ((11, -1), (12, -1), (13, -1), (11, 0), (13, 0), (12, 1)): EF.fx(c, cx + dx, cy + dy, (230, 255, 220))
            EF.fx(c, cx + 11, cy, (40, 70, 40)); EF.fx(c, cx + 13, cy, (40, 70, 40))
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(22, 17), cadera=(21, 27)),
           "w1": zancada("d"), "w2": zancada("t")}
    return a_pie({"ojo": VERDE, "pierna": ("/", "/"), "brazo": ("=", "/"), "cabeza": CRANEO_CIERVO, "ancla": (-5, -12), "bota": "kkk",
                  "torso": tunica("=", "/", "/"), "arma": arma, "arma_encima": True, "poses": POS, "puno": "&",
                  "manos": {"idle": ((19, 25), (26, 23)), "w1": ((19, 26), (26, 24)), "w2": ((18, 25), (27, 23)),
                            "a0": ((18, 24), (27, 19)), "a1": ((19, 24), (28, 20)), "a2": ((19, 24), (29, 21))}})

# --------------------------------------------------------------------------------------------- Bruto de las Tierras Altas (grande)
def paladin(goliath=False):
    """Bruto de las Tierras Altas: hombre bestia con cabeza de bisonte y cuernos, la joroba de pelo pardo (o el goliath gris);
    un tronco por garrote. Grande, encorvado y de hombros anchos. Lleva el tronco al hombro con una mano; para atacar lo
    coge a dos manos por el mango, lo echa atrás por encima del hombro de atrás, lo pasa por encima de la cabeza y lo
    descarga contra el suelo.

    Todo se mide en píxeles del lienzo (44×44, suelo en y=42) y las medidas no cambian entre fotogramas: muslo y espinilla
    6,3; brazo y antebrazo 6,6; torso 11. Las rodillas y los codos salen de esas medidas (ik), nunca a ojo. Capas, de atrás
    adelante: pierna de atrás, brazo de atrás, torso, pierna de delante, taparrabos, cabeza, brazo de delante, tronco y,
    encima del tronco, los puños que lo agarran. El tronco nunca pisa la cabeza (se comprueba en REGISTRO)."""
    MUSLO, L, CAD = 6.3, 5.5 * 1.2, ((-2, 0), (2, 0))
    REPOSO = ("idle", "w1", "w2")
    # cadera, cuello, pie de atrás, pie de delante, mano de delante, ángulo del tronco, mano de atrás (None: a dos manos).
    # Al hombro, el brazo de atrás cuelga casi recto por el otro lado del cuerpo: queda tapado por el torso y la pierna de atrás
    F = {"idle": ((22, 31), (24, 20), (14, 42), (26, 42), (30, 24), -3.05, (19, 37)),
         "w1":   ((22, 31), (24, 20), (14, 42), (28, 42), (30, 24), -3.05, (19, 37)),
         "w2":   ((22, 30), (24, 19), (17, 42), (23, 42), (30, 23), -3.05, (19, 36)),
         "a0":   ((21, 31), (20, 20), (14, 42), (26, 42), (11, 25), -1.9, None),
         "a1":   ((23, 31), (26, 20), (15, 42), (30, 42), (34, 26), -1.15, None),
         "a2":   ((23, 32), (26, 21), (15, 42), (31, 42), (30, 31), 0.75, None)}
    inv = lambda q: (20 + (q[0] - 22) / 1.2, 37 + (q[1] - 42) / 1.2)       # de píxeles del lienzo a coordenadas del muñeco
    def mano_t(f):
        md, a, mt = F[f][4], F[f][5], F[f][6]
        return mt if mt else (round(md[0] - math.cos(a) * 3), round(md[1] - math.sin(a) * 3))   # 3 px más abajo en el mango
    POS, MANOS, FLEX = {}, {}, {}
    for f, (cad, cue, pt, pd, md, a, mt) in F.items():
        rod = []
        for cadera, pie in ((mas(cad, CAD[0]), pt), (mas(cad, CAD[1]), pd)):   # la rodilla, siempre hacia delante
            rod.append(max((ik(cadera, pie, MUSLO, MUSLO, flex=s) for s in (1, -1)), key=lambda r: r[0]))
        POS[f] = {"cadera": inv(cad), "cuello": inv(cue), "rodilla_t": inv(rod[0]), "pie_t": inv(pt), "rodilla_d": inv(rod[1]), "pie_d": inv(pd)}
        MANOS[f] = (inv(mano_t(f)), inv(md))
        bx, by = cue[0] + (cad[0] - cue[0]) * 0.4 - 1.8, cue[1] + (cad[1] - cue[1]) * 0.4     # los hombros, como en a_pie
        ht, hd = (round(bx - 1.8), round(by)), (round(bx + 1.8), round(by))
        def lado(h, m, colgando=False):                   # el codo abajo; si el brazo cuelga, hacia atrás
            return min((1, -1), key=lambda s: ik(h, m, L, L, flex=s)[0]) if colgando else max((1, -1), key=lambda s: ik(h, m, L, L, flex=s)[1])
        FLEX[f] = (lado(ht, mano_t(f), colgando=bool(mt)), lado(hd, md))
    if goliath: base, luz, som = "?", "!", "("
    else: base, luz, som = ")", "$", "/"
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy + 1), (cx + 4, cy), (nx + 5, ny + 5), (nx + 4, ny), (nx + 1, ny - 2), (nx - 3, ny + 1), (nx - 8, ny + 4), (cx - 7, cy - 4)], base, "torso",
               lambda x, y: som if x > nx + 2 else (luz if y < ny and not goliath and (x + y) % 3 == 0 else (luz if goliath and y < ny + 1 else base)))
        if goliath: c.linea((nx + 4, ny + 1), (cx - 5, cy - 3), "e", "_correa")
        else: c.linea((cx - 5, cy - 1), (cx + 4, cy - 2), "e", "_cinto")
    def faldon(c, p):                        # el taparrabos del goliath, por encima de las piernas
        if not goliath: return
        cx, cy = p["cadera"]
        c.poli([(cx - 6, cy - 1), (cx + 4, cy - 2), (cx + 5, cy + 3), (cx + 1, cy + 4), (cx - 6, cy + 3)], "+", "taparrabos", lambda x, y: "+" if x < cx else "=")
    def puno(m): return [(m[0] + dx, m[1] + dy) for dx, dy in ((0, 0), (1, 0), (0, -1), (1, -1))]
    def encima(c, p, f):
        """el tronco y los puños, lo último: el tronco va delante del cuerpo y los dedos lo rodean"""
        md, a = F[f][4], F[f][5]; mt = mano_t(f)
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        ver_t = [q for q in puno(mt) if c.px.get(q, (0, ""))[1] == "mano_brazo_t"]     # lo que se ve del puño de atrás
        agarre = md if f in REPOSO else mt                 # cogido por el extremo del mango
        culo = (agarre[0] - ux * 1.5, agarre[1] - uy * 1.5)
        pis, choques = {}, []
        def pon(x, y, col, pz):
            q = (int(round(x)), int(round(y))); pz0 = c.px.get(q, (0, "fondo"))[1]; pis[pz0] = pis.get(pz0, 0) + 1
            if pz0 == "cabeza": choques.append((q, pz))
            c.pon(x, y, col, pz)
        for t in range(0, 19):
            x, y = culo[0] + ux * t, culo[1] + uy * t; g = 0.5 if t < 9 else (1 if t < 14 else 1.5)
            for j in (-g, 0, g) if g < 1.5 else (-1.5, -0.5, 0.5, 1.5):
                pon(x + vx * j, y + vy * j, "e" if (t in (11, 15) and j > 0) else ("W" if j <= 0 else "w"), "arma")
        for (k, j) in ((12, 2.5), (16, -2.5)): pon(culo[0] + ux * k + vx * j, culo[1] + uy * k + vy * j, "w", "arma")   # muñones de rama
        if f == "a1": EF.media_luna(c, md, 15, a - 0.55, a, 3.5)                  # el barrido del tronco, por delante de la cabeza
        if f == "a2":                                      # el golpe contra el suelo levanta polvo
            tx, ty = culo[0] + ux * 18, culo[1] + uy * 18
            EF.impacto(c, tx + 1, ty, 5); EF.humo(c, (tx + 1, ty + 1), 3, semilla=7, cols=((200, 184, 150), (160, 142, 110), (120, 104, 80)), fuerza=190)
        brazo_d = c.px.get(md, (0, ""))
        for q in puno(md): c.pon(q[0], q[1], "(" if goliath else "|", "mano_brazo_d")
        for q in ver_t: c.pon(q[0], q[1], "(" if goliath else "|", "mano_brazo_t")
        REGISTRO[(goliath, f)] = {"pisa": pis, "choques": choques, "px": dict(c.px), "manos": (mt, md)}
    cabeza = GOLIATH_CICATRIZ if goliath else BISONTE; ancla = (-5, -11) if goliath else (-6, -13)
    return a_pie({"ojo": OJO, "pierna": ("?", "(") if goliath else (")", "/"), "brazo": ("!", "?") if goliath else ("%", "&"),
                  "cabeza": cabeza, "ancla": ancla, "encima": encima, "bota": "(((" if goliath else ")))",
                  "lienzo": (44, 44), "desplaza": (2, 5), "escala": 1.2, "grueso": 1, "caderas": CAD, "faldon": faldon, "brazo_t_tras_pierna": True,
                  "torso": torso, "arma": lambda c, p, f, mt, md: None, "flex": FLEX, "poses": POS,
                  "puno": "(" if goliath else "|", "manos": MANOS})

REGISTRO = {}          # por (goliath, fotograma): qué piezas pisa el tronco y el mapa de piezas, para revisar choques

# --------------------------------------------------------------------------------------------- Acechador de estepa
def picaro():
    """Acechador de estepa: hombre lobo flaco, encorvado, con una capa de hierba seca. Se escurre agachado; salta y
    desgarra con las garras."""
    AGACHADO = dict(cadera=(19, 29), cuello=(23, 20), rodilla_t=(15, 33), pie_t=(11, 37), rodilla_d=(25, 31), pie_d=(27, 37))
    POS = {"idle": AGACHADO,
           "w1": dict(AGACHADO, rodilla_d=(26, 32), pie_d=(30, 37), rodilla_t=(15, 33), pie_t=(10, 36)),
           "w2": dict(AGACHADO, rodilla_t=(22, 32), pie_t=(25, 37), rodilla_d=(20, 33), pie_d=(15, 36)),
           "a0": dict(cadera=(18, 30), cuello=(20, 22), rodilla_t=(14, 33), pie_t=(10, 37), rodilla_d=(23, 32), pie_d=(25, 37)),
           "a1": dict(cadera=(23, 24), cuello=(29, 17), rodilla_t=(18, 27), pie_t=(12, 28), rodilla_d=(28, 27), pie_d=(30, 31)),   # en el aire
           "a2": dict(cadera=(24, 29), cuello=(29, 21), rodilla_t=(18, 33), pie_t=(13, 37), rodilla_d=(29, 32), pie_d=(32, 37))}
    def capa(c, p, f):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; vuelo = {"a1": 3, "a2": 4, "w1": 1, "w2": 1}.get(f, 0)
        c.poli([(nx - 4, ny), (nx + 3, ny - 1), (cx + 2, cy + 1), (cx - 4, cy + 3), (cx - 10 - vuelo, cy + 4 - vuelo), (cx - 8, cy - 3)], "a", "hierba",
               lambda x, y: "b" if (x * 3 + y) % 4 == 0 else "a")
        for k in range(4): c.pon(cx - 10 - vuelo + k * 2, cy + 5 - vuelo + (k % 2), "b", "hierba")
    def garras(c, m, a):
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for j in (-1, 0, 1):
            for k in (1, 2): c.pon(m[0] + ux * (k + 1) + vx * j, m[1] + uy * (k + 1) + vy * j, "^" if k == 2 else "~", "arma")
    def arma(c, p, f, mt, md):
        a = {"a0": 0.2, "a1": -0.2, "a2": 0.6}.get(f, 0.3)
        garras(c, md, a); garras(c, mt, a + 0.3)
        if f == "a1": EF.velocidad(c, (p["cadera"][0] - 6, p["cadera"][1] + 2), -0.35, 8, 3)            # el salto, de lejos
        if f == "a2": zarpazo3(c, (md[0] + 2, md[1]), 7, -1.2, 0.8, alfa=230); zarpazo3(c, (md[0] + 4, md[1] + 2), 6, -1.0, 0.9, alfa=150)
    return a_pie({"ojo": OJO, "pierna": ("<", ">"), "brazo": ("<", ">"), "cabeza": HOMBRE_LOBO, "ancla": (-4, -9), "bota": "#k#",
                  "torso": torso_simple("<", ">", cinto=False, ancho=4), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": ">",
                  "manos": {"idle": ((22, 27), (28, 25)), "w1": ((23, 27), (29, 25)), "w2": ((22, 26), (28, 24)),
                            "a0": ((19, 28), (24, 27)), "a1": ((33, 19), (36, 18)), "a2": ((32, 26), (34, 27))}})

# --------------------------------------------------------------------------------------------- Berserker
def berserker(cabeza=None):
    """Berserker: las rastas rojizas, el torso desnudo lleno de cicatrices y un hacha en cada mano. Anda echado hacia
    delante; alza las dos hachas por encima de la cabeza y las baja a la vez."""
    # las hachas siempre en alto y listas, con la hoja arriba: la de delante hacia delante y la de atrás hacia atrás; el
    # torso algo más oscuro que los brazos, para que se vea qué brazo lleva cada hacha
    # el torbellino: recoge las dos hachas cruzadas, gira con los brazos abiertos (una hacha delante y otra detrás, los dos
    # arcos a la vez) y remata con el segundo giro, más bajo
    MANOS = {"idle": ((16, 23), (26, 22)), "w1": ((15, 24), (27, 23)), "w2": ((17, 23), (26, 22)),
             "a0": ((18, 26), (24, 26)), "a1": ((12, 21), (31, 21)), "a2": ((13, 25), (31, 26))}
    ANG = {"idle": -1.05, "w1": -0.95, "w2": -1.1, "a0": 2.3, "a1": -0.25, "a2": 0.35}
    ANG_T = {"idle": -2.1, "w1": -2.2, "w2": -2.0, "a0": 0.9, "a1": 3.3, "a2": 2.9}
    def torso(c, p):
        torso_simple("&", "|")(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        for (a, b) in (((nx - 2, ny + 3), (nx + 1, ny + 6)), ((nx + 2, ny + 2), (nx, ny + 5)), ((cx - 3, cy - 4), (cx, cy - 6))):
            c.linea(a, b, "|", "_cicatriz")
    def capa(c, p, f):                       # el hacha de la mano de atrás, por detrás del cuerpo
        hacha(c, MANOS[f][0], ANG_T[f], 6, 2, hoja=3, pieza="hacha_t")
    def arma(c, p, f, mt, md):
        hacha(c, md, ANG[f], 6, 2, hoja=3); a = ANG[f]
        cx, cy = p["cadera"]
        if f == "a1":                                                              # el giro: un arco delante y otro detrás
            EF.media_luna(c, (cx + 1, cy - 6), 13, -0.9, 0.5, 3); EF.media_luna(c, (cx + 1, cy - 6), 13, 2.2, 3.6, 2.5, alfa=170)
        if f == "a2":
            EF.media_luna(c, (cx + 1, cy - 3), 13, -0.4, 0.9, 3.5); EF.media_luna(c, (cx + 1, cy - 3), 13, 2.6, 3.9, 2.5, alfa=150)
            EF.impacto(c, md[0] + math.cos(a) * 8, md[1] + math.sin(a) * 8, 4)
    POS = dict(CUERPO_GOLPE); POS["idle"] = dict(cuello=(22, 18), cadera=(20, 28))
    POS["a0"] = dict(cadera=(20, 28), cuello=(19, 19), rodilla_d=(24, 32), pie_d=(27, 37), rodilla_t=(16, 32), pie_t=(13, 37))
    POS["a1"] = dict(cadera=(21, 27), cuello=(21, 17), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(16, 32), pie_t=(13, 37))
    POS["a2"] = dict(cadera=(21, 29), cuello=(22, 19), rodilla_d=(26, 32), pie_d=(29, 37), rodilla_t=(16, 33), pie_t=(11, 37))
    return a_pie({"ojo": (255, 90, 58), "flex": {f: ((1, 1) if f in ("a1", "a2") else (-1, 1)) for f in FOTOS}, "pierna": ("+", "="), "brazo": ("%", "&"), "cabeza": cabeza or RASTAS, "ancla": (-5, -11), "bota": "///",
                  "torso": torso, "capa": capa, "arma": arma, "poses": POS, "puno": "&", "manos": MANOS})

# --------------------------------------------------------------------------------------------- Chamán del clan (apoyo)
def chaman(cabeza=None):
    """Chamán del clan: el tocado de plumas y huesos, las lágrimas verdes pintadas bajo los ojos, las pieles; el bastón
    con amuletos. Es apoyo: alza el bastón, lo sacude y suben motas verdes que van hacia los suyos."""
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]
        c.poli([(nx - 4, ny), (nx + 1, ny), (cx - 1, cy + 6), (cx - 7, cy + 7), (cx - 6, cy)], "+", "capa", lambda x, y: "+" if x > cx - 5 else "=")
    def arma(c, p, f, mt, md):
        ang = {"a0": -1.7, "a1": -1.55, "a2": -1.4}.get(f, -1.5)
        baston_sonajas(c, md, ang)
        cx, cy = md[0] + math.cos(ang) * 6, md[1] + math.sin(ang) * 6
        if f == "a1": chispas_verdes(c, cx, cy, ((1, -1), (4, -2), (2, -4), (5, -5)))
        if f == "a2": chispas_verdes(c, cx, cy, ((4, 1), (7, -1), (10, 2), (6, 4), (12, 0), (9, -3), (13, 4)))
    def torso(c, p):
        pieles("+", "=")(c, p); collar_dientes(c, p)
    POS = {"a0": dict(cuello=(21, 17)), "a1": dict(cuello=(21, 16), cadera=(20, 26)), "a2": dict(cuello=(22, 17), cadera=(21, 27)),
           "w1": zancada("d"), "w2": zancada("t")}
    return a_pie({"ojo": (154, 242, 122), "pierna": ("=", "/"), "brazo": ("%", "&"), "cabeza": cabeza or PLUMAS_CHAMAN, "ancla": (-5, -12), "bota": "///",
                  "torso": torso, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "&",
                  "manos": {"idle": ((19, 25), (26, 25)), "w1": ((19, 26), (26, 26)), "w2": ((18, 25), (26, 25)),
                            "a0": ((19, 24), (28, 21)), "a1": ((19, 23), (28, 18)), "a2": ((19, 24), (29, 20))}})

# --------------------------------------------------------------------------------------------- Jefe de Vornhaal
def lider():
    """Jefe de Vornhaal: la cabeza de oso por capucha y la capa de oso hasta las corvas; el hacha enorme. Pasea despacio
    con el hacha al hombro; la levanta con las dos manos y parte de arriba abajo."""
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]; vu = {"w1": 1, "w2": 2}.get(f, 0)
        c.poli([(nx - 5, ny - 1), (nx + 2, ny - 1), (cx, cy + 7), (cx - 9 - vu, cy + 8), (cx - 7, cy)], "+", "capa_oso",
               lambda x, y: "=" if (x + 2 * y) % 5 == 0 or x < cx - 6 else "+")
    # el jefe ruge (las ondas le salen de la boca), alza el hacha por delante y la descarga: el suelo tiembla
    ANG = dict(GOLPE_ANG, a0=1.2, a1=-1.15, a2=0.9)
    MANOS = dict(GOLPE_MANOS, a0=((21, 28), (24, 27)), a1=((31, 17), (33, 16)), a2=((27, 27), (30, 28)))
    POS = dict(CUERPO_GOLPE); POS["a0"] = dict(cadera=(20, 27), cuello=(21, 16), rodilla_d=(24, 32), pie_d=(27, 37), rodilla_t=(16, 32), pie_t=(13, 37))
    def arma(c, p, f, mt, md):
        a = ANG[f]; hacha(c, md, a, 11, 4, hoja=5)
        cab = (md[0] + math.cos(a) * 12, md[1] + math.sin(a) * 12)
        nx, ny = p["cuello"]
        if f == "a0": EF.ondas(c, (nx + 7, ny - 5), (2, 4, 6), 0.8, cols=(EF.BLANCO, (255, 210, 180), (220, 120, 90)))   # el rugido
        if f == "a1": EF.velocidad(c, (md[0] + 2, md[1] - 3), -1.1, 6, 2)
        if f == "a2":
            EF.media_luna(c, md, 13, a - 1.7, a, 4.5, alfa=210); EF.impacto(c, cab[0], cab[1], 6)
            EF.ondas(c, (cab[0], 37), (3, 6), 0.6, cols=((230, 214, 180), (180, 160, 124), (120, 104, 80)))       # el suelo que tiembla
            for (dx, s_) in ((-5, 2), (4, 3)): EF.humo(c, (cab[0] + dx, 36), 2.5, semilla=s_, cols=((206, 190, 160), (160, 144, 116), (110, 98, 78)), fuerza=180)
    return a_pie({"ojo": OJO, "pierna": ("=", "/"), "brazo": ("+", "="), "cabeza": OSO, "ancla": (-5, -13), "bota": "///",
                  "torso": pieles("+", "/", "=", "/"), "capa": capa, "arma": arma, "poses": POS, "puno": "&", "manos": MANOS})

# --------------------------------------------------------------------------------------------- Portador de colmillos
def piquero():
    """Portador de colmillos: goliath de piel gris con la correa cruzada; la lanza larga con un colmillo de mamut por
    punta, curvo. Avanza con la lanza baja; se planta y clava."""
    def torso(c, p):
        torso_simple("!", "?", ancho=6)(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        c.linea((nx + 4, ny + 1), (cx - 4, cy - 3), "e", "_correa")
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        base = (md[0] + ux * 5, md[1] + uy * 5)
        asta(c, (mt[0] - ux * 12, mt[1] - uy * 12), base)
        for k in range(8):                                   # el colmillo, curvado hacia arriba
            cur = (k * k) * 0.06
            c.pon(base[0] + ux * k - vx * cur, base[1] + uy * k - vy * cur, "-" if k < 6 else "^", "arma")
            if k < 4: c.pon(base[0] + ux * k - vx * (cur - 1), base[1] + uy * k - vy * (cur - 1), "^", "arma")
        c.pon(base[0], base[1], "e", "arma"); c.pon(base[0] - ux, base[1] - uy, "e", "arma")
        tip = (base[0] + ux * 8, base[1] + uy * 8 - 4)
        if f == "a0": EF.humo(c, (p["pie_d"][0] + 1, 37), 2.2, semilla=4, cols=((206, 190, 160), (160, 144, 116), (110, 98, 78)), fuerza=170)             # el pisotón
        if f == "a1":
            EF.velocidad(c, (tip[0] - 2, tip[1] + 2), a, 11)
            EF.velocidad(c, (p["cadera"][0] - 6, p["cadera"][1] - 2), 0, 7, 3)                                         # la carga
        if f == "a2": EF.impacto(c, tip[0], tip[1] + 1, 5)
    POS = dict(CUERPO_ESTOCADA)
    POS["a2"] = dict(cadera=(21, 29), cuello=(23, 19), rodilla_d=(26, 32), pie_d=(29, 37), rodilla_t=(16, 34), pie_t=(11, 37))
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("!", "?"), "cabeza": GOLIATH, "ancla": (-5, -11), "bota": "///", "grueso": 0.5,
                  "torso": torso, "arma": arma, "poses": POS, "puno": "(",
                  "manos": {"idle": ((21, 25), (26, 21)), "w1": ((21, 26), (26, 22)), "w2": ((20, 25), (25, 21)),
                            "a0": ((15, 26), (21, 25)), "a1": ((21, 26), (28, 23)), "a2": ((22, 27), (29, 22))}})

# --------------------------------------------------------------------------------------------- el lobo de monta
def lobo_montura(c, f, cols, dy=0, luz=None):
    """lobo grande de las Tierras Altas, de perfil hacia la derecha: trota (w1/w2), se agazapa (a0), salta (a1) y muerde
    (a2). cols = (pelo, sombra, oscuro). Devuelve el desplazamiento del lomo para sentar al jinete."""
    col, som, osc = cols
    # de patas más cortas que un caballo, el lomo bajo, la cola tupida colgando y la cabeza grande por delante, a la altura
    # del lomo, con la gorguera de pelo en el cuello
    ade = {"a0": -2, "a1": 3, "a2": 5}.get(f, 0); sube = {"a0": 2, "a1": -3, "a2": 0}.get(f, 0) + dy
    cerca = cuatro_patas(c, f, (13 + ade, 33 + sube), (34 + ade, 32 + sube), 43, cols, largo=8, ancho=(5, 4, 3), salto=f == "a1")
    ola = {"w1": -1, "w2": 1, "a1": -2}.get(f, 0)
    c.poli([(11 + ade, 28 + sube), (5 + ade, 29 + sube + ola), (1 + ade, 34 + sube + ola), (3 + ade, 38 + sube + ola), (7 + ade, 35 + sube + ola), (11 + ade, 32 + sube)],
           col, "cola", lambda x, y: col if x > 6 + ade and y < 31 + sube else (som if (x + y) % 3 else osc))
    cuerpo(c, 23 + ade, 30 + sube, 14, 6.5, col, som, osc, luz=luz)
    c.poli([(31 + ade, 25 + sube), (38 + ade, 20 + sube), (44 + ade, 22 + sube), (42 + ade, 31 + sube), (34 + ade, 34 + sube)], col, "cuello",
           lambda x, y: som if (x + 2 * y) % 7 == 0 or x > 41 + ade else col)
    hx, hy = 43 + ade, 22 + sube + (1 if f in ("a0", "a2") else 0)
    boca = f in ("a1", "a2")
    cab = ["..k..k.......", ".k%kk%k......", "k%%%%%%kk....", "k%%o%%%%%kkk.", "k%%%%%%%%%%%k",
           ".k&&&&&&&&kk." if not boca else ".k&&&&k-k-k..", "..kkkkkkkk..." if not boca else "..kkk........",
           "............." if not boca else "..k&&&k-k-k..", "............." if not boca else "...kkkkkkk..."]
    c.rejilla(hx - 3, hy - 4, [r.replace("%", col).replace("&", som) for r in cab], "cabeza_lobo")
    cerca()
    return ade, sube + 3

def jinete():
    """Jinete de lobo: el lobo gris grande de las Tierras Altas y encima el guerrero del moño, con el hacha de mano. Trota
    con el hacha alta; el lobo salta y muerde y el jinete tira el tajo a la vez."""
    fotos = {}
    ANG = {"idle": -1.3, "w1": -1.25, "w2": -1.35, "a0": -1.5, "a1": -0.6, "a2": 0.5}
    MANO = {"idle": (31, 16), "w1": (31, 16), "w2": (31, 15), "a0": (32, 11), "a1": (33, 13), "a2": (35, 18)}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("arma", "brazo", "mano", "cabeza_lobo")
        ade, sube = lobo_montura(c, f, ("<", ">", "#"))
        g = lambda pts: [(x + ade, y + sube) for x, y in pts]
        c.poli(g([(18, 20), (30, 20), (31, 24), (17, 24)]), "+", "manta", lambda x, y: "+" if y < 22 + sube else "=")
        c.tramo(*g([(25, 18), (29, 23)]), 3, "+", "=", "pierna_j"); c.tramo(*g([(29, 23), (28, 27)]), 2, "+", "=", "pierna_j")
        c.poli(g([(22, 9), (28, 8), (30, 13), (28, 19), (22, 19), (21, 13)]), "%", "jinete", lambda x, y: "%" if x < 26 + ade else "&")
        c.poli(g([(20, 9), (29, 8), (29, 11), (21, 12)]), "+", "pieles")
        c.rejilla(19 + ade, -1 + sube, MOÑO, "cabeza")
        mano = (MANO[f][0] + ade, MANO[f][1] + sube)
        hacha(c, mano, ANG[f], 6, 2, hoja=3)
        if f == "a1": EF.media_luna(c, mano, 8, ANG[f] - 1.2, ANG[f], 3)
        if f == "a2": EF.impacto(c, mano[0] + math.cos(ANG[f]) * 8, mano[1] + math.sin(ANG[f]) * 8, 4)
        h = (26 + ade, 11 + sube)
        brazo(c, h, ik(h, mano, 3.5, 3.5, 1), mano, "%", "&", "brazo_d", "&")
        fotos[f] = c.imagen()
    return fotos

def hostigador():
    """Arquero de estepa: un lobo veloz, más claro y flaco, y encima el arquero de pelo recogido con el arco corto de asta.
    Trota con el arco en la mano; tensa, suelta y la flecha sale por delante."""
    fotos = {}
    PAL.update({"1": (150, 138, 118), "2": (112, 102, 86), "3": (74, 66, 56)})     # el lobo de la estepa, pardo claro
    for f in FOTOS:
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("arma", "brazo", "mano", "cabeza_lobo")
        ade, sube = lobo_montura(c, f if f != "a1" else "a0", ("1", "2", "3"))   # al disparar el lobo no salta
        g = lambda pts: [(x + ade, y + sube) for x, y in pts]
        c.tramo(*g([(25, 18), (29, 23)]), 3, "+", "=", "pierna_j"); c.tramo(*g([(29, 23), (28, 27)]), 2, "+", "=", "pierna_j")
        c.poli(g([(22, 9), (28, 8), (30, 13), (28, 19), (22, 19), (21, 13)]), "+", "jinete", lambda x, y: "+" if x < 26 + ade else "=")
        c.rejilla(19 + ade, 0 + sube, PELO_LARGO, "cabeza")
        tira = f in ("a0", "a1")
        arco_m = (34 + ade, 12 + sube) if tira or f == "a2" else (31 + ade, 16 + sube)
        if tira: cuerda = (27 + ade, 12 + sube) if f == "a1" else (30 + ade, 12 + sube)
        else: cuerda = None
        arco(c, arco_m, cuerda, 9)
        if tira: c.linea(cuerda, (arco_m[0] + 3, arco_m[1]), "~", "_flecha"); c.pon(arco_m[0] + 4, arco_m[1], "^", "_flecha")
        if f == "a2": EF.flecha_corta(c, arco_m[0] + 12, arco_m[1], 0)                 # la flecha corta de estepa, punta de hueso
        h = (26 + ade, 11 + sube)
        brazo(c, h, ik(h, arco_m, 4, 4, 1), arco_m, "%", "&", "brazo_d", "&")
        if tira: brazo(c, (24 + ade, 11 + sube), ik((24 + ade, 11 + sube), cuerda, 3, 3, -1), cuerda, "%", "&", "brazo_t", "&")
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Águila de las cumbres (vuela)
def aguila():
    """Águila de las cumbres: un águila del tamaño de un caballo, parda, con el pecho crema moteado, la cabeza de capucha
    parda y el pico amarillo; las garras de hierro. Vuela siempre: aleteo lento en reposo y rápido al moverse; para atacar
    alza las alas y cae con las garras por delante."""
    fotos = {}
    ALA = {"idle": "media", "w1": "arriba", "w2": "abajo", "a0": "arriba", "a1": "abajo", "a2": "media", "v1": "arriba", "v2": "abajo"}
    for f in FOTOS + VUELO:
        c = Lienzo(56, 46, OJO, EQ); c.fuerte = ("garra", "cabeza_a")
        dy = {"w1": -1, "w2": 1, "a0": -3, "a1": 1, "a2": 2, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 2, "a2": 4}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        lejana = {"arriba": [(22, 18), (16, 1), (24, 0), (30, 13)], "media": [(22, 19), (10, 8), (18, 6), (30, 15)], "abajo": [(22, 20), (12, 33), (19, 34), (30, 19)]}[al]
        c.poli(d(lejana), "}", "ala_t", lambda x, y: "}" if (x + y) % 4 else ")")
        c.poli(d([(13, 22), (2, 20), (0, 25), (3, 28), (13, 27)]), "}", "cola", lambda x, y: "[" if (x % 3 == 0 and y > 23 + dy) else "}")
        # las garras: colgando al volar, por delante al atacar
        gar = {"a1": [(30, 28), (37, 31), (42, 31)], "a2": [(30, 28), (38, 29), (45, 28)]}.get(f, [(28, 28), (29, 33), (30, 36)])
        pata(c, d([(gar[0][0] - 3, gar[0][1])] + gar[1:]), [4, 3], "]", "}", "s", "garra_lejana")
        c.poli(d([(12, 22), (24, 18), (36, 18), (40, 23), (36, 29), (20, 30), (12, 27)]), "{", "cuerpo",
               lambda x, y: "[" if x > 30 + dx and y > 21 + dy else ("{" if y < 25 + dy else "}"))
        for (x, y) in ((33, 24), (35, 26), (32, 27), (36, 23)): c.pon(x + dx, y + dy, "]", "_motas")
        pata(c, d(gar), [4, 3], "[", "]", "s", "garra")
        gx, gy = d([gar[-1]])[0]; c.rejilla(int(gx) - 1, int(gy), ["s.s", "S.S"] if f not in ("a1", "a2") else ["ss.", "..S", "ss."], "garra")
        if f == "a1": EF.velocidad(c, (gx, gy + 1), 0.3, 9)
        if f == "a2": zarpazo3(c, (gx + 1, gy + 1), 5, -1.0, 1.0, alfa=230)
        c.poli(d([(35, 19), (40, 12), (46, 12), (45, 20), (40, 24)]), "{", "cuello", lambda x, y: "{" if x < 43 + dx else "}")
        c.rejilla(40 + dx, 8 + dy, ["..kkkk....", ".k{{{{k...", "k{{{{{{kk.", "k{[o{{{ggk", "k}[[[[ggjk", ".k][[[kjk.", "..k]]k.k.."], "cabeza_a")
        cercana = {"arriba": [(20, 20), (10, 6), (6, -2), (18, 0), (28, 8), (32, 16)], "media": [(20, 21), (6, 13), (0, 9), (12, 7), (26, 11), (32, 17)],
                   "abajo": [(20, 22), (8, 32), (4, 39), (16, 37), (28, 26), (32, 19)]}[al]
        c.poli(d(cercana), "{", "ala_d", lambda x, y: "]" if (x * 2 + y) % 11 == 0 else ("{" if (x + y) % 5 else "}"))
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Eco de los ancestros
def eco():
    """Eco de los ancestros: el espíritu de un jefe antiguo, de humo y huesos: la capucha gris con cuernos, la cara negra
    con los ojos blancos, el collar de huesos; sin piernas, flota y deja jirones de humo. Para atacar alza la mano y
    lanza una ráfaga de humo con huesos dentro."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-2, 0), "a1": (2, 0), "a2": (3, 0)}
    MANO = {"idle": (27, 24), "w1": (27, 23), "w2": (27, 25), "a0": (25, 16), "a1": (30, 20), "a2": (31, 21)}
    for f in FOTOS:
        dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, (233, 251, 255), EQ); c.fuerte = ("brazo",)
        cola = {"w1": 2, "w2": -1, "a1": 3, "a2": 4}.get(f, 0)
        c.poli([d(15, 18), d(26, 18), d(29, 25), d(28, 31), d(23, 34), d(16, 36), d(8 - cola, 33 + (cola > 2)), d(12, 28), d(13, 23)], "'", "tunica",
               lambda x, y: "'" if x < 18 + dx and y < 28 + dy else ("`" if y > 31 + dy or x > 26 + dx else '"'))
        for (x, y) in [(9 - cola, 34), (6 - cola, 33), (12, 36), (4 - cola, 32), (15, 36), (19, 35)]: c.pon(*d(x, y), "`", "tunica")
        c.tramo(d(18, 21), d(15, 24), 3, '"', "`", "brazo_t")
        c.rejilla(15 + dx, 6 + dy, CAPUCHA_ANCESTRO, "cabeza")
        for x in range(16, 27, 2): c.pon(*d(x, 18), "^", "_huesos"); c.pon(*d(x + 1, 19), "~", "_huesos")
        mx, my = MANO[f]; mx += dx; my += dy
        brazo(c, d(24, 20), ik(d(24, 20), (mx, my), 4, 4, 1), (mx, my), '"', "`", "brazo_d", "^")
        if f == "a1":
            EF.humo(c, (mx + 4, my), 2.5, semilla=3, cols=((206, 210, 214), (160, 164, 170), (110, 114, 120)), fuerza=180)
        if f == "a2":
            for (dx, r, sem) in ((4, 2.5, 4), (8, 3.5, 5), (12, 3, 6)): EF.humo(c, (mx + dx, my), r, semilla=sem, cols=((206, 210, 214), (160, 164, 170), (110, 114, 120)), fuerza=200)
            for (dx, dy) in ((5, -1), (9, 1), (13, -1)): EF.fx(c, mx + dx, my + dy, (216, 206, 182)); EF.fx(c, mx + dx + 1, my + dy, (160, 150, 128))   # astillas de hueso
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Guerrero de clan", guerrero),
          ("guerrero_f", "Guerrero de clan (mujer)", lambda: guerrero(TRENZAS_PINTURA)),
          ("guerrero_goliath", "Guerrero de clan (goliath)", lambda: guerrero(GOLIATH, ("!", "?"), "(")),
          ("cazador", "Lanzador de huesos", cazador), ("cazador_f", "Lanzador de huesos (mujer)", lambda: cazador(TRENZA)),
          ("arcanista", "Chamán de huesos", arcanista),
          ("paladin", "Bruto de las Tierras Altas", paladin), ("paladin_goliath", "Bruto de las Tierras Altas (goliath)", lambda: paladin(True)),
          ("picaro", "Acechador de estepa", picaro),
          ("berserker", "Berserker", berserker), ("berserker_f", "Berserker (mujer)", lambda: berserker(RASTAS_LARGAS)),
          ("chaman", "Chamán del clan", chaman), ("chaman_f", "Chamán del clan (mujer)", lambda: chaman(PLUMAS_CHAMANA)), ("lider", "Jefe de Vornhaal", con_habilidad(lider, FAC)), ("piquero", "Portador de colmillos", piquero),
          ("jinete", "Jinete de lobo", jinete), ("hostigador", "Arquero de estepa", hostigador), ("aguila", "Águila de las cumbres", aguila),
          ("eco", "Eco de los ancestros", eco)]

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
