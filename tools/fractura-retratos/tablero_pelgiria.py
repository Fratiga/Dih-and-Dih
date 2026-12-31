"""Pelgiria, la Hermandad de Cala Ronca, en el tablero: seis fotogramas por tropa, con tablero_anim.py, sacados de los
retratos del usuario (26-dic-2026): piratas de abordaje de pañuelo y embozo, casacas azules, arcabuces y cañones de mano
de latón, el barril de pólvora con su mecha, el contrabandista de capucha verde y las tortugas de guerra.

Reglas de pose (las de siempre y las que el usuario corrigió en Balutia): el arma nunca pisa la cabeza, las manos agarran
el arma por donde toca, el codo del brazo de atrás hacia delante (el brazo cuelga pegado al cuerpo), sin pico de pecho ni
cabeza echada atrás, los faldones de las casacas y el delantal por encima de las piernas y abiertos con cada pierna, y la
ropa con su material. Ataques de abordaje: saltos, ganchos, pólvora, el barril que estalla en área, el cañón de mano con
retroceso y la tortuga que embiste. Al generar, el revisor anota lo que pisa una cabeza.
Uso: python tablero_pelgiria.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tablero_anim import a_pie as _a_pie_comun
def a_pie(spec):
    """el muñeco común con el hombro de atrás pegado al de delante: con la espalda recogida, si nace más atrás el brazo
    asoma por detrás de la espalda y hace joroba"""
    spec.setdefault("hombro_t", 0.3); return _a_pie_comun(spec)
import tropas_px
from tropas_px import PAL
import efectos as EF

FAC = "pelgiria"
OJO = (143, 244, 234)
PAL.update({"%": (158, 46, 40), "&": (108, 30, 28),                                   # pañuelos, embozos y fajines rojos
            "!": (198, 162, 84), "?": (150, 114, 56), "(": (96, 72, 38),             # latón
            "[": (52, 76, 98), "]": (34, 52, 70), ";": (20, 30, 42),                 # casaca azul marino
            "$": (176, 140, 108), ")": (128, 98, 74),                                # piel
            "<": (62, 112, 112), ">": (40, 78, 80),                                  # paño verde azulado
            "{": (120, 88, 58), "}": (84, 62, 42),                                   # cuero
            "~": (196, 184, 150), "^": (150, 138, 108), "=": (104, 96, 74),          # lienzo de las camisas y el delantal
            "*": (46, 64, 48), "+": (30, 44, 34),                                    # capa verde del contrabandista
            "#": (136, 98, 62), "@": (94, 66, 42),                                   # madera del barril y del castillete
            "/": (30, 32, 38),                                                       # embozo negro
            "-": (104, 130, 96), "_": (70, 94, 66), ":": (140, 158, 112),            # piel de tortuga
            "'": (146, 132, 82), '"': (102, 90, 54), "`": (66, 58, 36)})             # caparazón

# --------------------------------------------------------------------------------------------- el revisor
CHOQUES = []; _AHORA = [""]
_pon0 = tropas_px.Lienzo.pon
def _pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza" and not p.startswith("_"): CHOQUES.append((_AHORA[0], p, q))
    _pon0(self, x, y, c, p)
tropas_px.Lienzo.pon = _pon

# --------------------------------------------------------------------------------------------- cabezas
CABEZA_MARINERO = ["...kkkkk..",
                   "..k%%%%&k.",
                   "kkk%%%%&&k",
                   "%&k$$$$$)k",
                   "&kk$o$$o)k",
                   ".kk//////k",
                   "..k/////k.",
                   "...kkkkk.."]
CABEZA_ARCABUCERO = ["..k...kk.k..",
                     ".k{k.k{{k}k.",
                     "k{{{{{{{{}}k",
                     ".kkkkkkkkkk.",
                     "..k$o$$o)k..",
                     "..k%%%%%%k..",
                     "...k%%&&k...",
                     "....kkkk...."]
CABEZA_CANONERO = ["...kkkk...",
                   "..k%%%%k..",
                   ".k%&%%&%k.",
                   ".k%%&%%&k.",
                   "kkkkkkkkk.",
                   "k$$o$$o)k.",
                   "k///////k.",
                   ".k/////k..",
                   "..kkkkk..."]
CAPUCHA_CONTRA = ["...kkkk...",
                  "..k****k..",
                  ".k***+++k.",
                  "k**+kkkk+k",
                  "k*+kkokok.",
                  "k*+kkkkk+k",
                  "k**+kkk++k",
                  ".k**++++k.",
                  "..kkkkkk.."]
CABEZA_BARRILERO = ["...kkkk...",
                    "..k]]]]k..",
                    ".k]]]]];k.",
                    "kkkkkkkkk.",
                    "k$!o!!o!k.",
                    "k%%%%%%%k.",
                    ".k%%%&&k..",
                    "..kkkkk..."]
CABEZA_CIRUJANO = ["...kkkk...",
                   "..k<<<<k..",
                   ".k<<<<<>k.",
                   "<k<<<<>>k.",
                   "kk$o$$o)k.",
                   "k~~~~~~~k.",
                   ".k~%~~^k..",
                   "..kkkkk..."]
CABEZA_CAPITAN = [".......~~~.",
                  ".....~~^...",
                  "..k.kk^kk.k.",
                  ".kgk;;;;kgk.",
                  "k;;;;;;;;;;k",
                  ".kkgggggggk.",
                  "..k$o$$o)k..",
                  "..k//////k..",
                  "...k////k...",
                  "....kkkk...."]
CABEZA_ABORDADOR = ["...kkkk...",
                    "..k]]]]k..",
                    ".k]]]];;k.",
                    "kkkkkkkkk.",
                    "k$$o$$o)k.",
                    "k<<<<<<<k.",
                    ".k<<<>>k..",
                    "..kkkkk..."]
YELMO_ESCUDONTE = ["...kkk...",
                   "..kSSsk..",
                   ".kSSSssk.",
                   "kSSSsssdk",
                   "kSkoskodk",
                   "k%%%s%%%k",
                   ".k%%%%%k.",
                   "..kkkkk.."]

# --------------------------------------------------------------------------------------------- torsos y faldones
def torso(base, sombra, centro=None, fajin="%"):
    """torso sin pico de pecho (la parte de delante sube recta bajo la barbilla); centro: la camisa que asoma entre el
    chaleco o la casaca; fajín a la cintura"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        # la espalda no se abre más que la nuca (una espalda ancha por detrás hacía joroba y dejaba la cabeza echada atrás)
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 3, ny), (nx - 3, ny), (nx - 4, ny + 2)], base, "torso",
               lambda x, y: base if x < (cx + nx) / 2 else sombra)
        if centro:
            c.linea((nx + 1, ny + 1), (cx, cy - 3), centro[0], "_camisa"); c.linea((nx + 2, ny + 1), (cx + 1, cy - 3), centro[1], "_camisa")
        if fajin:
            c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), fajin, "_fajin"); c.linea((cx - 5, cy - 1), (cx + 3, cy - 2), "&", "_fajin")
    return t

def faldon_de(col, sombra, largo=0.45, borde=None):
    """faldón por encima de las dos piernas (casaca, camisola): cae sobre cada muslo y se abre con el paso, con una muesca
    entre las piernas"""
    def f(c, p):
        cx, cy = p["cadera"]
        rt = (cx + (p["rodilla_t"][0] - cx) * largo * 1.6, cy + (p["rodilla_t"][1] - cy) * largo * 1.6)
        rd = (cx + (p["rodilla_d"][0] - cx) * largo * 1.6, cy + (p["rodilla_d"][1] - cy) * largo * 1.6)
        mid = ((rt[0] + rd[0]) / 2, min(rt[1], rd[1]) - 1)
        atras = max(rt[0] - 2.5, cx - 6.5)              # el bajo de atrás sigue la línea de la espalda, no sale hacia atrás
        c.poli([(cx - 5, cy - 2), (cx + 4, cy - 3), (rd[0] + 2.5, rd[1]), (rd[0] - 1, rd[1] + 1), mid, (rt[0] + 1, rt[1] + 1), (atras, rt[1])], col, "faldon",
               lambda x, y: (borde if borde and y >= min(rt[1], rd[1]) else (col if x < cx else sombra)))
    return f

def delantal(c, p):
    """el delantal de lienzo manchado del cirujano, por delante del pecho y de los muslos"""
    cx, cy = p["cadera"]; nx, ny = p["cuello"]
    rd = (cx + (p["rodilla_d"][0] - cx) * 0.8, cy + (p["rodilla_d"][1] - cy) * 0.8)
    c.poli([(nx - 1, ny + 3), (nx + 4, ny + 3), (cx + 4, cy - 2), (rd[0] + 2, rd[1] + 1), (cx - 3, rd[1] + 1), (cx - 3, cy - 2)], "~", "faldon",
           lambda x, y: "%" if (x * 3 + y * 5) % 17 == 0 else ("~" if x < cx + 1 else "^"))
    c.linea((nx - 1, ny + 2), (nx + 4, ny + 2), "=", "_cinta")

# --------------------------------------------------------------------------------------------- armas
def alfanje(c, mano, ang, L=8, pieza="arma"):
    """el alfanje: hoja ancha y curva, con la guarda de latón"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for k in range(1, L + 1):
        curva = (k / L) ** 2 * 1.6
        x, y = mano[0] + ux * (k + 1) - vx * curva, mano[1] + uy * (k + 1) - vy * curva
        c.pon(x, y, "H" if k < L else "S", pieza)
        if k < L - 1: c.pon(x + vx, y + vy, "S", pieza)
    c.pon(mano[0] + vx, mano[1] + vy, "!", pieza); c.pon(mano[0] + ux - vx, mano[1] + uy - vy, "!", pieza); c.pon(mano[0] - ux, mano[1] - uy, "?", pieza)

def rodela(c, cx, cy, rx=3, ry=6):
    """la rodela de madera con el aro y el umbo de hierro, vista casi de canto"""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1: c.pon(x, y, "s" if d > 0.65 else ("#" if x < cx else "@"), "escudo")
    c.pon(cx + 1, cy, "S", "escudo"); c.pon(cx + 1, cy - 1, "H", "escudo"); c.linea((cx, cy - ry + 2), (cx, cy + ry - 2), "s", "_cruz")

def arma_de_fuego(c, culata, ang, largo, pieza="arma"):
    """arcabuz o pistola: la caja de madera y el cañón de hierro; devuelve la boca"""
    ux, uy = math.cos(ang), math.sin(ang)
    cuerpo = (culata[0] + ux * largo * 0.55, culata[1] + uy * largo * 0.55); boca = (culata[0] + ux * largo, culata[1] + uy * largo)
    c.linea(culata, cuerpo, "W", pieza); c.linea((culata[0], culata[1] + 1), (cuerpo[0] - ux, cuerpo[1] + 1 - uy), "w", pieza)
    c.linea(cuerpo, boca, "s", pieza); c.pon(boca[0], boca[1], "d", pieza)
    c.pon(cuerpo[0] - ux * 2, cuerpo[1] - uy * 2 - 1, "S", pieza)               # la llave
    return boca

def bala_canon(c, x, y, ang=0.0):
    """la bala de cañón: una bola de hierro negra con su brillo y su estela"""
    pix = {}
    for (a, b) in ((0, 0), (1, 0), (0, 1), (1, 1), (-1, 0), (0, -1), (1, -1), (-1, 1), (2, 0), (0, 2)):
        pix[(round(x + a), round(y + b))] = (50, 50, 56)
    pix[(round(x), round(y))] = (150, 150, 158)
    EF.solido(c, pix, 190); EF.velocidad(c, (x - 2, y + 0.5), ang, 9, 2, col=(200, 196, 190))

# --------------------------------------------------------------------------------------------- Marinero de abordaje
SAL = ((255, 250, 232), (255, 214, 140), (214, 140, 70))         # el golpe de Pelgiria: pólvora y astillas de cubierta
ASTILLA = ((176, 126, 76), (120, 82, 48))
def golpe_cubierta(c, x, y, tam=4, astillas=4, semilla=1):
    """el golpe de los piratas: un fogonazo cálido y astillas de madera que saltan hacia delante y arriba"""
    EF.impacto(c, x, y, tam, cols=SAL)
    for k in range(astillas):
        a = -1.2 + k * 0.7 + semilla * 0.13; r = tam + 1 + (k + semilla) % 2
        x2, y2 = x + math.cos(a) * r, y + math.sin(a) * r
        EF.fx(c, x2, y2, ASTILLA[0], 240); EF.fx(c, x2 + math.cos(a), y2 + math.sin(a), ASTILLA[1], 220)

def marinero():
    """Marinero de abordaje: pañuelo rojo anudado, embozo negro, chaleco de cuero sobre la camisa de lienzo y fajín rojo;
    la rodela y el alfanje. Ataca como en un abordaje: se agacha, salta con el alfanje en alto y cae tajando."""
    ANG = {"idle": -1.25, "w1": -1.2, "w2": -1.3, "a0": 2.5, "a1": -0.9, "a2": 0.95}
    def arma(c, p, f, mt, md):
        a = ANG[f]; alfanje(c, md, a)
        tip = (md[0] + math.cos(a) * 9, md[1] + math.sin(a) * 9)
        if f == "a1": EF.humo(c, (20, 37), 2, semilla=1, fuerza=140); EF.humo(c, (26, 37), 1.6, semilla=2, fuerza=120)   # el polvo del salto
        if f == "a2":
            EF.media_luna(c, md, 9, -0.9, a, 3, cols=SAL)
            golpe_cubierta(c, tip[0] + 1, tip[1], 4, 4); EF.humo(c, (20, 37), 2, semilla=2, fuerza=150); EF.humo(c, (32, 37), 1.8, semilla=3, fuerza=150)
    def encima(c, p, f):
        nx, ny = p["cuello"]; ade = {"a1": 1, "a2": 0, "a0": -1}.get(f, 0)
        rodela(c, nx + 4 + ade, ny + 11)
    AGACHA = dict(cadera=(19, 31), cuello=(21, 22), rodilla_t=(14, 34), pie_t=(12, 37), rodilla_d=(25, 33), pie_d=(25, 37))
    SALTO = dict(cadera=(23, 21), cuello=(25, 11), rodilla_t=(19, 25), pie_t=(15, 28), rodilla_d=(28, 24), pie_d=(28, 29))
    CAE = dict(cadera=(24, 31), cuello=(27, 22), rodilla_t=(18, 34), pie_t=(13, 37), rodilla_d=(29, 33), pie_d=(31, 37))
    POS = {"idle": {}, "w1": zancada("d"), "w2": zancada("t"), "a0": AGACHA, "a1": SALTO, "a2": CAE}
    return a_pie({"ojo": OJO, "pierna": ("}", "@"), "brazo": ("~", "^"), "cabeza": CABEZA_MARINERO, "ancla": (-5, -8), "bota": "eee",
                  "torso": torso("{", "}", ("~", "^")), "arma": arma, "encima": encima, "poses": POS, "puno": ")",
                  "manos": {"idle": ((20, 26), (27, 20)), "w1": ((21, 27), (28, 21)), "w2": ((20, 26), (27, 20)),
                            "a0": ((18, 29), (16, 29)), "a1": ((24, 17), (31, 11)), "a2": ((25, 28), (31, 26))}})

# --------------------------------------------------------------------------------------------- Arcabucero de cubierta
def arcabucero():
    """Arcabucero de cubierta: tricornio, embozo rojo y casaca azul larga; el arcabuz. Se planta, se lo encara a la altura
    del hombro (por debajo de la cara), dispara con fogonazo y la bala sale; luego queda el humo y el retroceso."""
    def arma(c, p, f, mt, md):
        if f in ("idle", "w1", "w2"):                      # al paso, a la funerala: la boca hacia el suelo, por delante
            arma_de_fuego(c, (md[0] + 1, md[1] - 1), 1.2, 15); return
        boca = arma_de_fuego(c, (mt[0] - 3, mt[1] + 1), -0.04, 17)
        if f == "a1": EF.llamas(c, (boca[0] + 1, boca[1]), 0, 5, semilla=3); EF.brillo(c, (boca[0] + 2, boca[1]), 3, EF.FUEGO[0], 230); EF.bala(c, boca[0] + 12, boca[1], 0)
        if f == "a2":                                       # la nube de pólvora que queda y sube
            for (dx, dy, r, s_) in ((2, -1, 3.2, 4), (6, -4, 3, 5), (10, -2, 2.6, 6), (4, -7, 2.4, 7)): EF.humo(c, (boca[0] + dx, boca[1] + dy), r, semilla=s_, fuerza=190)
            golpe_cubierta(c, boca[0] + 15, boca[1], 3, 3)
    POS = {"idle": {}, "w1": zancada("d"), "w2": zancada("t"),
           "a0": dict(cadera=(19, 31), cuello=(21, 21), rodilla_t=(17, 37), pie_t=(11, 37), rodilla_d=(25, 31), pie_d=(26, 37)),
           "a1": dict(cadera=(19, 31), cuello=(20, 21), rodilla_t=(17, 37), pie_t=(11, 37), rodilla_d=(25, 31), pie_d=(26, 37)),
           "a2": dict(cadera=(18, 31), cuello=(19, 21), rodilla_t=(16, 37), pie_t=(10, 37), rodilla_d=(24, 31), pie_d=(25, 37))}
    return a_pie({"ojo": OJO, "pierna": ("]", ";"), "brazo": ("[", "]"), "cabeza": CABEZA_ARCABUCERO, "ancla": (-6, -8), "bota": "eee",
                  "torso": torso("[", "]", ("~", "^"), fajin=None), "faldon": faldon_de("[", "]", 0.55), "arma": arma, "arma_encima": True,
                  "poses": POS, "puno": ")",
                  "manos": {"idle": ((19, 26), (24, 22)), "w1": ((20, 27), (25, 23)), "w2": ((19, 26), (24, 22)),
                            "a0": ((24, 25), (30, 25)), "a1": ((23, 25), (29, 25)), "a2": ((22, 24), (28, 24))}})

# --------------------------------------------------------------------------------------------- Cañonero
def canonero():
    """Cañonero: gorro rojo de lana, embozo negro, chaleco verde azulado y fajín rojo; el cañón de mano de latón, que
    humea. Lo apoya en la cadera, se echa atrás, dispara con un fogonazo enorme y el retroceso lo empuja; la bala de
    cañón revienta en área."""
    def arma(c, p, f, mt, md):
        ang = {"a0": -0.15, "a1": -0.12, "a2": -0.05}.get(f, -0.55)
        ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
        culo = (mt[0] - ux * 3, mt[1] - uy * 3); boca = (md[0] + ux * 6, md[1] + uy * 6)
        for s_ in (-1, 0, 1):                                      # el tubo de latón, de tres píxeles de grueso
            c.linea((culo[0] + vx * s_, culo[1] + vy * s_), (boca[0] + vx * s_, boca[1] + vy * s_), "!" if s_ < 0 else ("?" if s_ == 0 else "("), "arma")
        for s_ in (-2, 2): c.pon(boca[0] + vx * s_, boca[1] + vy * s_, "(", "arma")            # el brocal
        c.pon(culo[0] - ux, culo[1] - uy, "(", "arma")
        # la mano de atrás agarra la culata por encima (el brazo de delante lo sostiene por debajo y se pinta después)
        for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)): c.pon(mt[0] + dx, mt[1] + dy - 1, "$" if dy == 0 else ")", "mano_atras")
        if f in ("idle", "w1", "w2"): EF.humo(c, (boca[0] + 1, boca[1] - 3), 1.6, semilla={"w1": 2, "w2": 3}.get(f, 1), fuerza=110)
        if f == "a0": EF.fx(c, culo[0], culo[1] - 2, EF.FUEGO[0]); EF.fx(c, culo[0] + 1, culo[1] - 3, EF.FUEGO[1], 200)   # la mecha
        if f == "a1":
            EF.llamas(c, (boca[0] + 1, boca[1]), ang, 7, semilla=4); EF.brillo(c, (boca[0] + 2, boca[1]), 4, EF.FUEGO[0], 240)
            bala_canon(c, boca[0] + 14, boca[1] - 1, ang)
            EF.velocidad(c, (p["pie_t"][0] + 3, 37), 0, 6, 1, col=SAL[1]); EF.humo(c, (p["pie_d"][0] + 2, 37), 1.8, semilla=7, fuerza=150)   # lo arrastra
        if f == "a2":
            EF.humo(c, (boca[0] + 2, boca[1] - 2), 3.2, semilla=5); x, y = boca[0] + 19, boca[1] + 3
            golpe_cubierta(c, x, y, 5, 6, 2); EF.ondas(c, (x, y), (5,), 3.2, cols=EF.FUEGO)
    POS = {"idle": {}, "w1": zancada("d"), "w2": zancada("t"),
           "a0": dict(cadera=(20, 28), cuello=(19, 18), rodilla_t=(15, 32), pie_t=(12, 37), rodilla_d=(24, 32), pie_d=(27, 37)),
           "a1": dict(cadera=(16, 29), cuello=(16, 19), rodilla_t=(12, 33), pie_t=(8, 37), rodilla_d=(20, 33), pie_d=(23, 37)),
           "a2": dict(cadera=(16, 28), cuello=(16, 18), rodilla_t=(12, 33), pie_t=(8, 37), rodilla_d=(20, 32), pie_d=(23, 37))}
    return a_pie({"ojo": OJO, "pierna": ("}", "@"), "brazo": ("~", "^"), "cabeza": CABEZA_CANONERO, "ancla": (-5, -9), "bota": "eee",
                  "torso": torso("<", ">", ("~", "^")), "arma": arma, "poses": POS, "puno": "$",
                  "manos": {"idle": ((20, 27), (26, 24)), "w1": ((21, 28), (27, 25)), "w2": ((20, 27), (26, 24)),
                            "a0": ((21, 26), (28, 25)), "a1": ((17, 27), (24, 26)), "a2": ((17, 26), (24, 25))}})

# --------------------------------------------------------------------------------------------- Contrabandista
def contrabandista():
    """Contrabandista: la capa verde con capucha y la cara en sombra; el puñal en una mano y la bolsa en la otra. Juega
    sucio: tira un puñado de polvo de la bolsa a los ojos y apuñala por debajo del humo."""
    AG = dict(cadera=(20, 28), cuello=(21, 18), rodilla_t=(16, 32), pie_t=(13, 37), rodilla_d=(24, 31), pie_d=(27, 37))
    POS = {"idle": AG, "w1": dict(AG, rodilla_d=(25, 32), pie_d=(29, 37), rodilla_t=(15, 33), pie_t=(11, 36)),
           "w2": dict(AG, rodilla_t=(21, 32), pie_t=(23, 37), rodilla_d=(20, 33), pie_d=(16, 36)),
           "a0": dict(AG, cuello=(23, 19)), "a1": dict(cadera=(21, 28), cuello=(25, 19), rodilla_t=(16, 32), pie_t=(12, 37), rodilla_d=(26, 31), pie_d=(29, 37)),
           "a2": dict(cadera=(24, 31), cuello=(28, 23), rodilla_t=(18, 34), pie_t=(12, 37), rodilla_d=(29, 33), pie_d=(32, 37))}
    def arma(c, p, f, mt, md):
        a = {"a2": 0.05}.get(f, 1.0); ux, uy = math.cos(a), math.sin(a)
        for k in range(1, 5): c.pon(md[0] + 1 + ux * k, md[1] + uy * k, "H" if k < 4 else "S", "arma")
        c.pon(md[0] + 1, md[1] - 1, "}", "arma")
        if f == "a2": golpe_cubierta(c, md[0] + 7, md[1], 3, 0)
    def capa(c, p, f):                                         # la bolsa en la mano de atrás, y el polvo que tira
        m = POS_M[f][0]; c.rejilla(m[0] - 1, m[1] - 1, [".k.", "k{k", "k}k", ".k."], "bolsa")
        if f == "a1":
            for (dx, dy, s_) in ((6, -4, 2), (10, -5, 3), (13, -3, 4)): EF.humo(c, (m[0] + dx, m[1] + dy), 2.2, semilla=s_, cols=((214, 200, 170), (176, 160, 128), (130, 116, 90)), fuerza=170)
        if f == "a2":
            for (dx, dy, s_) in ((10, -12, 5), (14, -9, 6)): EF.humo(c, (m[0] + dx, m[1] + dy), 3, semilla=s_, cols=((214, 200, 170), (176, 160, 128), (130, 116, 90)), fuerza=120)
    POS_M = {"idle": ((20, 28), (26, 26)), "w1": ((21, 28), (27, 26)), "w2": ((20, 27), (26, 25)),
             "a0": ((19, 25), (24, 27)), "a1": ((27, 21), (25, 27)), "a2": ((24, 30), (34, 28))}
    return a_pie({"ojo": OJO, "pierna": ("+", "/"), "brazo": ("*", "+"), "cabeza": CAPUCHA_CONTRA, "ancla": (-5, -10), "bota": "eee",
                  "torso": torso("*", "+", fajin=None), "faldon": faldon_de("*", "+", 0.5), "capa": capa, "arma": arma, "poses": POS, "puno": "$",
                  "flex": {f: ((1 if f == "a1" else -1), 1) for f in FOTOS}, "manos": POS_M})

# --------------------------------------------------------------------------------------------- Barrilero
def barrilero():
    """Barrilero: gorra azul, embozo rojo, las gafas de latón y la camisa de lienzo con los tirantes; el barril de pólvora
    a la espalda con la mecha encendida. Lo tumba delante de él, lo echa a rodar por la cubierta y el barril estalla en área."""
    def barril_tumbado(c, x, y, pieza, giro=0):
        """el barril de lado: la tapa redonda hacia el que mira, los aros, la mecha encendida que da vueltas al rodar"""
        c.poli([(x, y + 1), (x + 1, y), (x + 7, y), (x + 8, y + 1), (x + 8, y + 6), (x + 7, y + 7), (x + 1, y + 7), (x, y + 6)], "#", pieza,
               lambda xx, yy: "@" if yy > y + 4 else "#")
        for xx in (x + 2, x + 6): c.linea((xx, y), (xx, y + 7), "s", "_aro")
        mx, my = [(x + 4, y - 2), (x + 9, y + 2), (x + 4, y + 9), (x - 1, y + 4)][giro % 4]
        c.pon(mx, my, "e", "_mecha"); EF.fx(c, mx + (mx - x - 4) * 0.3, my - 1, EF.FUEGO[0]); EF.fx(c, mx, my - 2, EF.FUEGO[1], 190)
    def capa(c, p, f):
        if f in ("a0", "a1", "a2"): return
        nx, ny = p["cuello"]
        x0, y0 = nx - 10, ny - 6
        c.poli([(x0, y0 + 1), (x0 + 7, y0), (x0 + 8, y0 + 13), (x0 + 1, y0 + 14)], "#", "barril", lambda x, y: "@" if x > x0 + 5 else "#")
        for yy in (y0 + 3, y0 + 10): c.linea((x0, yy), (x0 + 8, yy - 1), "s", "_aro")
        mecha = (x0 + 6, y0 - 2); c.linea((x0 + 5, y0), mecha, "e", "_mecha")
        EF.fx(c, mecha[0], mecha[1] - 1, EF.FUEGO[0]); EF.fx(c, mecha[0] + 1, mecha[1] - 2, EF.FUEGO[1], 190)
    def arma(c, p, f, mt, md):
        if f == "a0": barril_tumbado(c, 24, 30, "barril", 0)            # agachado, con las dos manos encima del barril
        if f == "a1":                                                    # rodando por la cubierta, lejos, con la mecha dando vueltas
            barril_tumbado(c, 33, 30, "barril_vuela", 1); EF.velocidad(c, (31, 34), math.pi, 7, 2, col=SAL[1])
            EF.humo(c, (30, 37), 1.6, semilla=3, fuerza=130)
        if f == "a2":                                                    # y estalla: fuego, onda y humo en área, a ras de suelo
            x, y = 40, 32
            golpe_cubierta(c, x, y, 7, 6, 3); EF.ondas(c, (x, y), (4, 7), 3.2, cols=EF.FUEGO)
            for (dx, dy, s_) in ((-4, 3, 5), (4, 4, 6), (0, -4, 7), (7, -1, 8)): EF.humo(c, (x + dx, y + dy), 2.8, semilla=s_, fuerza=180)
            EF.llamas(c, (x, y + 2), -math.pi / 2, 6, semilla=9)
    def encima(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]
        c.linea((nx - 1, ny + 1), (cx - 3, cy - 2), "{", "_tirante"); c.linea((nx + 3, ny + 1), (cx + 2, cy - 2), "{", "_tirante")
    POS = {"idle": {}, "w1": zancada("d"), "w2": zancada("t"),
           "a0": dict(cadera=(20, 31), cuello=(23, 22), rodilla_t=(15, 34), pie_t=(12, 37), rodilla_d=(24, 33), pie_d=(23, 37)),
           "a1": dict(cadera=(22, 30), cuello=(26, 21), rodilla_t=(16, 34), pie_t=(11, 37), rodilla_d=(27, 33), pie_d=(29, 37)),
           "a2": dict(cadera=(20, 28), cuello=(20, 18), rodilla_t=(15, 32), pie_t=(12, 37), rodilla_d=(24, 32), pie_d=(26, 37))}
    return a_pie({"ojo": (255, 176, 96), "pierna": ("]", ";"), "brazo": ("~", "^"), "cabeza": CABEZA_BARRILERO, "ancla": (-5, -8), "bota": "eee",
                  "torso": torso("~", "^", fajin="}"), "capa": capa, "arma": arma, "arma_detras": True, "encima": encima, "poses": POS, "puno": ")",
                  "manos": {"idle": ((21, 27), (25, 24)), "w1": ((22, 28), (26, 25)), "w2": ((21, 27), (25, 24)),
                            "a0": ((26, 30), (29, 30)), "a1": ((29, 30), (32, 31)), "a2": ((21, 26), (26, 22))}})

# --------------------------------------------------------------------------------------------- Cirujano de a bordo
def cirujano():
    """Cirujano de a bordo: pañuelo verde azulado, la cara tapada con un trapo, el delantal de lienzo manchado de sangre;
    la sierra en alto y las tenazas. Es sanador y no ataca: alza la sierra, venda y suben motas verdes hacia los suyos."""
    def arma(c, p, f, mt, md):
        ang = {"a0": -1.55, "a1": -1.2, "a2": -1.0}.get(f, -1.45)
        ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
        for k in range(1, 9):                                  # la sierra: hoja ancha con los dientes por un lado
            c.pon(md[0] + ux * k, md[1] + uy * k, "S", "arma"); c.pon(md[0] + ux * k + vx, md[1] + uy * k + vy, "H" if k % 2 else "s", "arma")
        c.pon(md[0] - ux, md[1] - uy, "{", "arma")
        if f in ("a1", "a2"):
            for (dx, dy) in [(5, -2), (8, 2), (3, -6), (10, -4), (7, -8)][: 3 if f == "a1" else 5]:
                EF.fx(c, md[0] + dx, md[1] + dy, EF.VERDE[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, md[0] + dx + ex, md[1] + dy + ey, EF.VERDE[1], 160)
    def capa(c, p, f):                                         # las tenazas en la mano de atrás
        m = MANOS[f][0]; c.linea((m[0] + 1, m[1]), (m[0] + 4, m[1] + 2), "s", "tenazas"); c.linea((m[0] + 1, m[1] + 1), (m[0] + 4, m[1] + 3), "S", "tenazas")
    MANOS = {"idle": ((19, 26), (26, 21)), "w1": ((20, 27), (27, 22)), "w2": ((19, 26), (26, 21)),
             "a0": ((18, 25), (27, 17)), "a1": ((19, 24), (29, 19)), "a2": ((19, 24), (29, 20))}
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": zancada("d"), "w2": zancada("t")}
    return a_pie({"ojo": OJO, "pierna": ("}", "@"), "brazo": ("~", "^"), "cabeza": CABEZA_CIRUJANO, "ancla": (-5, -8), "bota": "eee",
                  "torso": torso("~", "^", fajin=None), "faldon": delantal, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": ")",
                  "manos": MANOS})

# --------------------------------------------------------------------------------------------- Capitán de la Hermandad
def capitan():
    """Capitán de la Hermandad: tricornio negro con el ribete de oro y la pluma, embozo negro, casaca azul larga con
    charreteras; el sable y la pistola. Dispara primero a quemarropa y, entre el humo, entra con el sable a fondo."""
    def arma(c, p, f, mt, md):
        a = {"a0": 0.9, "a1": 0.85, "a2": -0.02}.get(f, 1.15); ux, uy = math.cos(a), math.sin(a)
        for k in range(2, 11): c.pon(md[0] + ux * k, md[1] + uy * k, "H" if k < 10 else "S", "arma")
        c.pon(md[0] + ux - uy, md[1] + uy + ux, "g", "arma"); c.pon(md[0] + ux + uy, md[1] + uy - ux, "g", "arma")
        if f == "a2": EF.velocidad(c, (md[0] + 6, md[1] - 2), 0, 8, 1, col=SAL[0]); golpe_cubierta(c, md[0] + 12, md[1], 3, 0)
    def capa(c, p, f):                                         # la pistola en la mano de atrás
        m = MANOS[f][0]
        if f in ("a0", "a1"):
            boca = arma_de_fuego(c, (m[0] - 1, m[1]), -0.05, 7, "pistola")
            if f == "a1": EF.llamas(c, (boca[0] + 1, boca[1]), 0, 4, semilla=3); EF.brillo(c, (boca[0] + 2, boca[1]), 2.5, EF.FUEGO[0], 220); EF.bala(c, boca[0] + 11, boca[1], 0)
        elif f == "a2":                                         # a fondo, con la pistola humeante en alto atrás para el equilibrio
            arma_de_fuego(c, (m[0], m[1]), -1.2, 6, "pistola"); EF.humo(c, (m[0] + 2, m[1] - 8), 1.8, semilla=4, fuerza=150)
        else: arma_de_fuego(c, (m[0], m[1] - 1), 1.35, 6, "pistola")
    def encima(c, p, f):
        nx, ny = p["cuello"]; c.pon(nx - 3, ny + 1, "g", "_charretera"); c.pon(nx - 2, ny + 1, "g", "_charretera"); c.pon(nx + 3, ny + 1, "g", "_charretera")
    MANOS = {"idle": ((19, 26), (26, 24)), "w1": ((20, 27), (27, 25)), "w2": ((19, 26), (26, 24)),
             "a0": ((29, 21), (23, 27)), "a1": ((29, 21), (23, 27)), "a2": ((16, 21), (33, 25))}
    POS = {"idle": {}, "w1": zancada("d"), "w2": zancada("t"),
           "a0": dict(cadera=(20, 28), cuello=(22, 18), rodilla_t=(16, 32), pie_t=(13, 37), rodilla_d=(25, 32), pie_d=(27, 37)),
           "a1": dict(cadera=(20, 28), cuello=(21, 18), rodilla_t=(16, 32), pie_t=(13, 37), rodilla_d=(25, 32), pie_d=(27, 37)),
           "a2": dict(cadera=(22, 30), cuello=(25, 21), rodilla_d=(29, 32), pie_d=(33, 37), rodilla_t=(16, 33), pie_t=(10, 37))}
    return a_pie({"ojo": OJO, "pierna": (";", "/"), "brazo": ("[", "]"), "cabeza": CABEZA_CAPITAN, "ancla": (-6, -8), "bota": "eee",
                  "torso": torso("[", "]", ("~", "^"), fajin=None), "faldon": faldon_de("[", "]", 0.6, borde="g"), "capa": capa, "arma": arma,
                  "arma_encima": True, "encima": encima, "poses": POS, "puno": ")",
                  "flex": {f: ((1 if f in ("a0", "a1", "a2") else -1), 1) for f in FOTOS}, "manos": MANOS})

# --------------------------------------------------------------------------------------------- Abordador de chuzo
def abordador():
    """Abordador de chuzo: gorra azul, embozo verde azulado, camisa de lienzo y la bandolera; el chuzo de abordaje, con
    la punta y el gancho. Engancha alto, tira hacia sí para derribar y remata con la punta."""
    def arma(c, p, f, mt, md):
        a = {"idle": -1.35, "w1": -1.3, "w2": -1.4, "a0": -0.75, "a1": -0.35, "a2": 0.0}[f]
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        culo = (mt[0] - ux * 8, mt[1] - uy * 8); punta = (md[0] + ux * 9, md[1] + uy * 9)
        asta(c, culo, punta); punta_acero(c, punta, a, 4)
        gx, gy = punta[0] - ux, punta[1] - uy                      # el gancho, curvo hacia atrás
        c.pon(gx + vx, gy + vy, "S", "arma"); c.pon(gx + vx * 2 - ux, gy + vy * 2 - uy, "S", "arma"); c.pon(gx + vx * 2 - ux * 2, gy + vy * 2 - uy * 2, "s", "arma")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 9, tip[1]), math.pi, 7)              # tira hacia sí: las líneas van hacia él
        if f == "a1": golpe_cubierta(c, tip[0] - 1, tip[1] - 1, 2, 3, 4)       # el gancho prende y arranca astillas
        if f == "a2": golpe_cubierta(c, tip[0] + 1, tip[1], 4, 2)
    def encima(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]; c.linea((nx + 3, ny + 1), (cx - 3, cy - 2), "{", "_bandolera")
    POS = {"idle": {}, "w1": zancada("d"), "w2": zancada("t"),
           "a0": dict(CUERPO_ESTOCADA["a1"]),
           "a1": dict(cadera=(17, 29), cuello=(16, 19), rodilla_t=(13, 33), pie_t=(10, 37), rodilla_d=(23, 32), pie_d=(28, 37)),
           "a2": dict(CUERPO_ESTOCADA["a2"])}
    return a_pie({"ojo": OJO, "pierna": ("}", "@"), "brazo": ("~", "^"), "cabeza": CABEZA_ABORDADOR, "ancla": (-5, -8), "bota": "eee",
                  "torso": torso("~", "^", fajin="}"), "arma": arma, "arma_encima": True, "encima": encima, "poses": POS, "puno": ")",
                  "manos": {"idle": ((22, 28), (25, 21)), "w1": ((23, 29), (26, 22)), "w2": ((22, 28), (25, 21)),
                            "a0": ((22, 24), (27, 19)), "a1": ((15, 25), (20, 23)), "a2": ((24, 25), (30, 24))}})

# --------------------------------------------------------------------------------------------- tortugas
def tortuga_cuerpo(c, f, ox=0, oy=0, cuello=None, ojo_col="o", estira=0):
    """una tortuga grande de perfil mirando a la derecha: el caparazón en cúpula con sus placas, el peto claro abajo,
    cuatro patas cortas y gruesas que andan a pasos pesados, la cola, y el cuello con la cabeza de pico.
    Devuelve el punto de la cabeza. cuello: (x, y) de la cabeza; estira: cuánto se adelanta la cabeza al embestir."""
    paso = {"w1": 1, "w2": -1}.get(f, 0)
    d = lambda x, y: (x + ox, y + oy)
    # patas de lejos, en sombra
    for (x, ph) in ((14, -paso), (33, paso)):
        c.tramo(d(x, 31), d(x + ph, 38), 5, "_", "_", "pata_l%d" % x); c.rejilla(x + ph - 2 + ox, 38 + oy, ["k_k_k"], "pata_l%d" % x)
    # la cola
    c.poli([d(9, 30), d(4, 32), d(9, 33)], "-", "cola")
    # el caparazón: una cúpula con las placas en tres tonos
    cx, cy, rx, ry = 22, 31, 15, 13
    for y in range(cy - ry, cy + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1: continue
            u, v = x - cx, y - cy
            placa = (round(u / 5) + round(v / 4)) % 2
            borde = abs((u % 5) - 2.5) > 2 or abs((v % 4) - 2) > 1.6
            k = "`" if borde else ("'" if placa == 0 else '"')
            if y < cy - ry + 4 and not borde: k = "'"
            c.pon(*d(x, y), k, "caparazon")
    for x in range(cx - rx + 1, cx + rx):                          # el borde del caparazón y el peto claro
        c.pon(*d(x, cy + 1), '"', "caparazon"); c.pon(*d(x, cy + 2), ":", "peto")
    # el cuello y la cabeza de pico
    hx, hy = cuello or (44, 24)
    hx += estira
    c.tramo(d(cx + rx - 3, cy - 3), d(hx - 3, hy + 1), 5, "-", "_", "cuello")
    c.poli([d(hx - 4, hy - 2), d(hx + 2, hy - 3), d(hx + 5, hy), d(hx + 4, hy + 3), d(hx - 3, hy + 3)], "-", "cabeza_t",
           lambda x, y: ":" if y > hy + oy + 1 else "-")
    c.pon(*d(hx + 5, hy + 1), "(", "cabeza_t"); c.pon(*d(hx + 4, hy + 2), "(", "cabeza_t")        # el pico
    c.pon(*d(hx + 1, hy - 1), ojo_col, "cabeza_t")
    # patas de cerca
    for (x, ph) in ((17, paso), (36, -paso)):
        c.tramo(d(x, 31), d(x + ph, 38), 5, "-", "_", "pata_c%d" % x); c.rejilla(x + ph - 2 + ox, 38 + oy, ["k:k:k"], "pata_c%d" % x)
    return d(hx, hy)

def tortuga_guerra():
    """Tortuga de guerra: una tortuga enorme con un castillete de madera atado al caparazón, con su tronera y la bandera
    del bando. Anda despacio; para atacar mete la cabeza, arranca y embiste con todo el peso, levantando polvo."""
    fotos = {}
    for f in FOTOS:
        _AHORA[0] = "tortuga"
        c = Lienzo(58, 46, (240, 224, 128), EQ); c.fuerte = ("cabeza_t", "pata")
        ox = {"a0": -2, "a1": 4, "a2": 5}.get(f, 0); est = {"a0": -3, "a1": 2, "a2": 3}.get(f, 0)
        oy = {"w1": 0, "w2": 1}.get(f, 0)
        cab = tortuga_cuerpo(c, f, ox, 2 + oy, estira=est)
        # el castillete: una caja de tablas con almenas, la tronera y el mástil con la bandera
        bx, by = 14 + ox, 7 + oy
        c.poli([(bx, by + 3), (bx + 15, by + 3), (bx + 15, by + 16), (bx, by + 16)], "#", "castillete", lambda x, y: "@" if (x - bx) % 4 == 3 else ("#" if x < bx + 10 else "@"))
        for k in range(0, 16, 4): c.rejilla(bx + k, by + 1, ["##", "##"], "castillete")
        c.rejilla(bx + 6, by + 8, ["kk", "kk"], "_tronera")
        c.linea((bx + 8, by + 1), (bx + 8, by - 7), "}", "mastil")
        ond = {"w1": 1, "w2": -1, "a1": 2, "a2": 2}.get(f, 0)
        c.poli([(bx + 9, by - 7), (bx + 15 + ond, by - 6), (bx + 13 + ond, by - 4), (bx + 15 + ond, by - 2), (bx + 9, by - 3)], "T", "bandera", lambda x, y: "T" if y < by - 4 else "t")
        if f == "a1": EF.velocidad(c, (cab[0] - 4, cab[1] + 1), 0, 10, 3); EF.velocidad(c, (ox + 6, 30), 0, 8, 2)
        if f == "a2":
            EF.impacto(c, cab[0] + 7, cab[1] + 1, 6)
            for (dx, s_) in ((-4, 3), (2, 4), (8, 5)): EF.humo(c, (cab[0] + dx, 41), 2.6, semilla=s_, cols=((206, 194, 170), (160, 148, 124), (110, 100, 84)), fuerza=180)
        fotos[f] = c.imagen()
    return fotos

def escudonte():
    """Jinete de escudonte: el jinete de yelmo de nasal y embozo rojo, montado en una tortuga de cuello largo, tras un
    gran escudo de tablas con la cuerda trenzada; la lanza por encima del escudo. Embiste con el escudo, la tortuga
    lanza el mordisco por encima del borde y el jinete clava la lanza."""
    fotos = {}
    LANZA = {"idle": (-1.1, (31, 13)), "w1": (-1.05, (31, 13)), "w2": (-1.15, (31, 14)), "a0": (-0.55, (29, 13)), "a1": (-0.12, (33, 14)), "a2": (-0.08, (35, 14))}
    for f in FOTOS:
        _AHORA[0] = "paladin"
        c = Lienzo(58, 46, (240, 224, 128), EQ); c.fuerte = ("lanza", "brazo", "escudo", "cabeza_t")
        ox = {"a0": -1, "a1": 2, "a2": 3}.get(f, 0); oy = {"w2": 1}.get(f, 0)
        est = {"a0": -2, "a1": 3, "a2": 4}.get(f, 0)
        cab = tortuga_cuerpo(c, f, ox, 4 + oy, cuello=(46, 16), estira=est)
        # el jinete, sentado en la silla del caparazón
        g = lambda pts: [(x + ox, y + oy) for x, y in pts]
        c.poli(g([(20, 10), (27, 10), (28, 17), (26, 22), (21, 22), (19, 16)]), "]", "jinete", lambda x, y: ";" if (x + y) % 3 == 0 else ("S" if x < 23 + ox else "s"))
        c.rejilla(19 + ox, 2 + oy, YELMO_ESCUDONTE, "cabeza")
        ang, mano = LANZA[f]; mano = (mano[0] + ox, mano[1] + oy); ux, uy = math.cos(ang), math.sin(ang)
        culo = (mano[0] - ux * 9, mano[1] - uy * 9); punta = (mano[0] + ux * 16, mano[1] + uy * 16)
        asta(c, culo, punta, pieza="lanza"); punta_acero(c, punta, ang, 4, "lanza")
        brazo(c, (26 + ox, 12 + oy), ik((26 + ox, 12 + oy), mano, 3.5, 3.5, 1), mano, "S", "s", "brazo_d", "d")
        # el gran escudo de tablas delante del jinete, con la cuerda trenzada y los clavos
        sx, sy = 29 + ox + (1 if f in ("a1", "a2") else 0), 12 + oy
        c.poli([(sx, sy), (sx + 6, sy - 1), (sx + 6, sy + 20), (sx, sy + 20)], "#", "escudo", lambda x, y: "@" if (x - sx) % 3 == 2 else "#")
        for yy in range(sy + 6, sy + 10): c.pon(sx + (yy % 2) * 2 + 1, yy, "-", "_cuerda"); c.pon(sx + 4 - (yy % 2) * 2, yy, "_", "_cuerda")
        for (xx, yy) in ((sx + 1, sy + 3), (sx + 4, sy + 14), (sx + 2, sy + 17)): c.pon(xx, yy, "s", "_clavo")
        # la cabeza de la tortuga asoma a la derecha del escudo: se repinta solo la cabeza; el cuello sigue por detrás del
        # escudo (antes se repintaba también el cuello y pasaba por encima de las tablas)
        hx, hy = cab
        c.poli([(hx - 4, hy - 2), (hx + 2, hy - 3), (hx + 5, hy), (hx + 4, hy + 3), (hx - 3, hy + 3)], "-", "cabeza_t2", lambda x, y: ":" if y > hy + 1 else "-")
        c.pon(hx + 5, hy + 1, "(", "cabeza_t2"); c.pon(hx + 4, hy + 2, "(", "cabeza_t2"); c.pon(hx + 1, hy - 1, "o", "cabeza_t2")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 11)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5); EF.impacto(c, hx + 7, hy + 1, 3)
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Marinero de abordaje", marinero), ("cazador", "Arcabucero de cubierta", arcabucero),
          ("arcanista", "Cañonero", canonero), ("paladin", "Jinete de escudonte", escudonte), ("picaro", "Contrabandista", contrabandista),
          ("barrilero", "Barrilero", barrilero), ("tortuga", "Tortuga de guerra", tortuga_guerra), ("cirujano", "Cirujano de a bordo", cirujano),
          ("lider", "Capitán de la Hermandad", con_habilidad(capitan, FAC)), ("piquero", "Abordador de chuzo", abordador)]

def generar(clave, f):
    _AHORA[0] = clave; return f()

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = [(k, n, generar(k, f)) for k, n, f in TROPAS if not pedidos or k in pedidos]
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista); print("ok", FAC, [k for k, _, _ in lista])
    if CHOQUES:
        from collections import Counter
        print("pisan una cabeza:", Counter((t, p) for t, p, _ in CHOQUES).most_common(12))
