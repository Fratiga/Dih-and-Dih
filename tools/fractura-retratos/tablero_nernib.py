"""La Oligarquía de Nernib en el tablero: seis fotogramas por tropa (ocho el que vuela), con tablero_anim.py.
Como en los retratos de la hoja del usuario (26-dic-2026): casacas azules, cuero pardo, pañuelos negros y gafas de latón
con las lentes azules que brillan; acero gris de los acorazados, el latón del autómata, la madera del carro de vapor y el
granate del Oligarca. Las máquinas llevan sus luces del color de ojos de su retrato (OJO_PNG en js/fractura-retratos.js).

Reglas de pose (las mismas que las demás facciones): el arma nunca pisa la cabeza, las manos agarran el arma por donde
toca, cada pieza tiene su capa fija y ningún efecto cae sobre una cabeza. El revisor anota lo que pisa una cabeza.
Uso: python tablero_nernib.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tablero_anim
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
import tropas_px
from tropas_px import PAL
import efectos as EF

FAC = "nernib"
OJO = (159, 226, 255)                       # las lentes de las gafas
OJO_LATON = (255, 210, 122)                 # el autómata
OJO_CARRO = (255, 176, 96)                  # la rendija del carro
PAL.update({"%": (84, 116, 136), "&": (60, 86, 104), "|": (40, 58, 72),               # casaca azul
            "{": (122, 90, 62), "}": (88, 64, 44), ":": (60, 44, 30),                # cuero pardo
            "#": (40, 42, 46), "@": (24, 26, 30),                                    # pañuelo negro
            "!": (200, 160, 86), "?": (150, 112, 56), "(": (98, 72, 38),             # latón
            "[": (156, 158, 164), "]": (114, 116, 122), ";": (74, 76, 84),           # acero gris
            "$": (192, 152, 118), ")": (142, 106, 80),                               # piel
            "^": (112, 78, 52), "=": (80, 54, 36),                                   # pelo castaño
            "<": (178, 106, 62), ">": (124, 72, 42),                                 # cobre
            "*": (172, 54, 46), "+": (118, 36, 32),                                  # pañuelo rojo y cinta del sombrero
            "'": (112, 38, 42), '"': (76, 26, 30),                                   # el granate del Oligarca
            "6": (150, 166, 180), "7": (108, 122, 138), "8": (72, 84, 98),           # el espectro de éter
            "9": (196, 176, 134), "`": (144, 126, 92),                               # la lona del ornitóptero
            "-": (224, 222, 216), "_": (172, 170, 166),                              # pelo y barba blancos
            "0": (40, 30, 24)})                                                      # madera oscura del sillón

# --------------------------------------------------------------------------------------------- el revisor
REG = {}; CHOQUES = []; _AHORA = ["", []]
_pon0, _img0 = tropas_px.Lienzo.pon, tropas_px.Lienzo.imagen
def _pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza":
        CHOQUES.append((_AHORA[0], len(_AHORA[1]), p, q))
    _pon0(self, x, y, c, p)
def _img(self, *a, **k):
    _AHORA[1].append(dict(self.px)); return _img0(self, *a, **k)
tropas_px.Lienzo.pon, tropas_px.Lienzo.imagen = _pon, _img

def a_pie_vuelo(spec):
    """a_pie con los dos fotogramas de aleteo de los voladores (v1, v2)"""
    antes = tablero_anim.FOTOS
    tablero_anim.FOTOS = FOTOS + VUELO
    try: return a_pie(spec)
    finally: tablero_anim.FOTOS = antes

def puno_encima(c, m, col, pieza):
    for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)): c.pon(m[0] + dx, m[1] + dy, col, pieza)

def rueda(c, cx, cy, r, giro, pieza, llanta=";", radio_col="[", cubo="!"):
    """una rueda de radios que gira: la llanta oscura, los radios (cambian de ángulo con giro) y el cubo de latón"""
    for y in range(int(cy - r) - 1, int(cy + r) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            d = math.hypot(x - cx, y - cy)
            if r - 1.3 < d <= r: c.pon(x, y, llanta, pieza)
    for k in range(4):
        a = giro + k * math.pi / 4
        c.linea((cx - math.cos(a) * (r - 1.2), cy - math.sin(a) * (r - 1.2)), (cx + math.cos(a) * (r - 1.2), cy + math.sin(a) * (r - 1.2)), radio_col, pieza)
    c.pon(cx, cy, cubo, pieza)

HUMO_GRIS = ((214, 212, 206), (166, 162, 156), (118, 114, 110))
AZUL_E = (EF.BLANCO, (196, 236, 255), (120, 200, 240))
GIRO = {"idle": 0.0, "w1": 0.4, "w2": 0.8, "a0": 0.0, "a1": 0.5, "a2": 0.9}

# --------------------------------------------------------------------------------------------- cabezas
CABEZA_GAFAS = ["..kkkkkk..",
                ".k^^^^^^k.",
                "k^^^^^^^=k",
                "k^=!!!!!!k",
                "k=$!o!!o!k",
                "k=$$$$$$)k",
                "k=######@k",
                ".k#####@k.",
                "..kkkkkk.."]

CABEZA_PANUELO = ["..kkkkkk..",
                  ".k^^^^^^k.",
                  "k^^^^^^^=k",
                  "k^=!!!!!!k",
                  "k=$!o!!o!k",
                  "k=$$$$$$)k",
                  "k*******+k",
                  ".k*****+k.",
                  "..kkkkkk.."]

YELMO_ALABARDERO = ["..kkkkkk..",
                    ".k[[[[[]k.",
                    "k[[[[[]]]k",
                    "k]]]]]];;k",
                    "k$$!o!$$)k",
                    "k$$!!!$$)k",
                    "k######@k.",
                    ".k#####k..",
                    "..kkkkk..."]

YELMO_BUZO = ["...kkkkk...",
              ".kk[[[[]kk.",
              "k[[[[[]]]]k",
              "k[[[!!!!]]k",
              "k[[!#o##!]k",
              "k[[!##o#!]k",
              "k[[[!!!!]]k",
              "k][[[[]]];k",
              ".k]]]]];;k.",
              "..kkkkkkk.."]

CABEZA_GNOMO = [".k.kkk.k..",
                "k-k---k-k.",
                "k--------k",
                "k-!!!-!!!k",
                "k-!o!$!o!k",
                "k-$$$$$)$k",
                "k---$---$k",
                "k-------k.",
                ".k-----k..",
                "..kkkkk..."]

CABEZA_AUTOMATA = ["....k.....",
                   "...k!k....",
                   "..kkkkkkk.",
                   ".k!!!!!??k",
                   ".k!!o!!o?k",
                   ".k!!!!!??k",
                   ".k!kkkkk?k",
                   ".k!!!!!??k",
                   "..kkkkkkk.",
                   "....k?k..."]

YELMO_FORJADO = [".kkkkkkk.",
                 "k[[[[[]]k",
                 "k[[[[[]]k",
                 "k[[[[]]]k",
                 "k[[]kok]k",
                 "k[[[[]]]k",
                 "k[[[[]]]k",
                 "k[[[[]];k",
                 ".k]]]];k."]

CABEZA_OLIGARCA = ["...kkkkk...",
                   "...k@@@@k..",
                   "...k@@@@k..",
                   "...k++++k..",
                   ".kkkkkkkkkk",
                   ".k-$$$$!o!k",
                   ".k-$$$$!!$k",
                   ".k-$$)$$$-k",
                   ".k--------k",
                   "..k------k.",
                   "...kkkkkk.."]

CAPUCHA_ETER = [".....kk.....",
                "....k66k....",
                "...k6667k...",
                "..k667777k..",
                "..k67@@@7k..",
                ".k667@@@@7k.",
                ".k67@@@@@7k.",
                ".k67@@@o@7k.",
                ".k67@o@o@7k.",
                ".k67@@@@@7k.",
                ".k667@@@77k.",
                "..k677777k.."]

# --------------------------------------------------------------------------------------------- Operario acorazado
def operario():
    """Operario acorazado: la escafandra redonda con la mirilla de latón, la armadura de placas gris; el martillo de
    forja a dos manos. Pisa pesado; recoge el martillo atrás a la altura de la cadera, lo sube por delante de la cara y
    lo descarga contra el suelo. El martillo nunca pasa por la escafandra."""
    ANG = {"idle": -0.7, "w1": -0.65, "w2": -0.75, "a0": math.pi - 0.15, "a1": -0.85, "a2": 0.85}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 6, cy), (cx + 5, cy - 1), (nx + 6, ny + 3), (nx + 5, ny), (nx - 3, ny), (nx - 6, ny + 4)], "[", "torso",
               lambda x, y: "[" if x < (cx + nx) / 2 - 1 else "]")
        for k in range(3):
            y = ny + 4 + k * 3; c.linea((nx - 5, y), (nx + 5, y - 1), ";", "_placa")
        c.pon(nx - 3, ny + 2, "!", "_remache"); c.pon(nx + 3, ny + 2, "!", "_remache")
        c.poli([(cx - 6, cy - 1), (cx + 5, cy - 2), (cx + 6, cy + 3), (cx - 6, cy + 3)], "]", "faldon", lambda x, y: "]" if y < cy + 1 else ";")
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 3, mt[1] - uy * 3); cab = (md[0] + ux * 9, md[1] + uy * 9)
        asta(c, culo, cab)
        vx, vy = -uy, ux                                              # la cabeza del martillo, atravesada al mango
        for t in range(-4, 5):
            for s_ in range(-2, 2):
                c.pon(cab[0] + vx * t + ux * s_, cab[1] + vy * t + uy * s_, ("{" if s_ < 0 else "}") if abs(t) < 3 else ("[" if s_ < 0 else ";"), "martillo")
        nx, ny = p["cuello"]
        if f in ("a0", "a1"):                        # la escafandra suelta vapor por las juntas al cargar el martillo
            EF.humo(c, (nx - 9, ny + 5 - (1 if f == "a1" else 0)), 2.2, semilla=5 if f == "a0" else 6, cols=((244, 244, 240), (206, 206, 202), (164, 166, 164)), fuerza=200)
        if f == "a2":
            EF.media_luna(c, md, 11, -1.15, 0.7, 3.2, cols=(EF.BLANCO, (226, 226, 220), (170, 170, 166)))
            EF.impacto(c, cab[0] + 1, cab[1] + 2, 5); EF.chispas(c, (cab[0] + 1, cab[1] + 1), 7, 6, semilla=4, cols=((255, 244, 200), (255, 190, 80), (220, 110, 40)))
            for (dx, sem) in ((-4, 2), (5, 3)): EF.humo(c, (cab[0] + dx, cab[1] + 3), 2.5, semilla=sem, cols=((190, 182, 164), (144, 136, 120), (104, 98, 86)), fuerza=190)
    return a_pie({"ojo": OJO, "pierna": ("[", "]"), "brazo": ("[", "]"), "cabeza": YELMO_BUZO, "ancla": (-5, 0), "bota": ";;;;",
                  "lienzo": (44, 44), "desplaza": (2, 5), "escala": 1.1, "grueso": 1,
                  "torso": torso, "arma": arma, "arma_detras": True, "arma_delante_en": ("idle", "w1", "w2", "a1", "a2"), "poses": CUERPO_GOLPE, "puno": "]",
                  "flex": {f: (-1, -1 if f == "a0" else 1) for f in FOTOS},
                  "manos": {"idle": ((23, 27), (27, 24)), "w1": ((23, 28), (27, 25)), "w2": ((23, 27), (27, 24)),
                            "a0": ((17, 27), (14, 27)), "a1": ((28, 22), (31, 20)), "a2": ((28, 27), (30, 27))}})

# --------------------------------------------------------------------------------------------- Alabardero de Nernib
def alabardero():
    """Alabardero de Nernib: el casco de acero con la lente, el pañuelo negro, el peto de cuero y las mangas azules; la
    alabarda en alto, a un lado de la cabeza. Ataca de estocada, con la punta y el hacha por delante."""
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 4, ny), (nx - 1, ny), (nx - 5, ny + 4)], "{", "torso",
               lambda x, y: "{" if x < (cx + nx) / 2 else "}")
        c.linea((nx - 4, ny + 1), (nx + 3, ny + 1), "%", "_hombros")
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), ":", "_cinto"); c.pon(cx - 1, cy - 2, "!", "_cinto")
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        if vy > 0: vx, vy = -vx, -vy                                   # el hacha, siempre hacia arriba
        culo = (mt[0] - ux * 9, mt[1] - uy * 9); punta = (md[0] + ux * 9, md[1] + uy * 9)
        asta(c, culo, punta); punta_acero(c, punta, a, 4)
        for t in range(0, 4):                                          # la hoja del hacha y el garfio de atrás
            for s_ in range(1, 4 - t // 2):
                c.pon(punta[0] - ux * t + vx * s_, punta[1] - uy * t + vy * s_, "[" if s_ < 3 else "]", "arma")
        c.pon(punta[0] - ux - vx * 2, punta[1] - uy - vy * 2, "]", "arma")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        # la alabarda neumática de Nernib: el pistón del regatón suelta un chorro de vapor que la dispara hacia delante
        if f == "a0": EF.humo(c, (culo[0] - 1, culo[1]), 1.6, semilla=2, cols=((244, 244, 240), (206, 206, 202), (164, 166, 164)), fuerza=150)
        if f == "a1":
            EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12)
            EF.humo(c, (culo[0] - 2, culo[1]), 2.4, semilla=3, cols=((244, 244, 240), (206, 206, 202), (164, 166, 164)), fuerza=210); EF.humo(c, (culo[0] - 5, culo[1] + 1), 1.8, semilla=4, cols=((244, 244, 240), (206, 206, 202), (164, 166, 164)), fuerza=150)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4); EF.chispas(c, (tip[0] + 1, tip[1]), 5, 4, semilla=6, cols=((255, 244, 200), (255, 190, 80), (220, 110, 40)))
    return a_pie({"ojo": OJO, "pierna": ("}", ":"), "brazo": ("%", "&"), "cabeza": YELMO_ALABARDERO, "ancla": (-5, 0), "bota": "@@@",
                  "torso": torso, "arma": arma, "poses": CUERPO_ESTOCADA, "puno": "$",
                  "manos": {"idle": ((25, 27), (28, 20)), "w1": ((25, 28), (28, 21)), "w2": ((24, 27), (27, 20)),
                            "a0": ((15, 26), (21, 24)), "a1": ((21, 26), (28, 23)), "a2": ((24, 25), (31, 23))}})

# --------------------------------------------------------------------------------------------- Artillero de Balistrix
def artillero():
    """Artillero de Balistrix: pelo castaño, gafas y pañuelo negro, la casaca azul con la bandolera; el fusil largo.
    Anda con el fusil cruzado; se planta, se lo encara a la altura del hombro (por debajo de la cara), dispara con
    fogonazo y la bala sale, y el humo de la pólvora se queda."""
    def torso(c, p):
        torso_simple("%", "&")(c, p)
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.linea((nx + 3, ny + 1), (cx - 3, cy - 3), "{", "_bandolera")
    def arma(c, p, f, mt, md):
        if f in ("a0", "a1", "a2"):
            y = md[1]; x0, x1 = mt[0] - 5, md[0] + 10
            c.linea((x0, y), (mt[0] + 1, y), "W", "arma"); c.linea((x0, y + 1), (mt[0], y + 1), "w", "arma")    # la culata
            c.pon(x0, y + 2, "w", "arma")
            c.linea((mt[0] + 2, y), (md[0] + 2, y), "w", "arma")                                         # la caja
            c.linea((mt[0] + 1, y - 1), (x1, y - 1), ";", "arma")                                        # el cañón
            c.pon(x1, y - 2, ";", "arma")
            boca = (x1 + 1, y - 1)
            if f == "a1":
                EF.llamas(c, boca, 0, 5, semilla=3); EF.brillo(c, (boca[0] + 1, boca[1]), 3, EF.FUEGO[0], 230)
                EF.bala(c, boca[0] + 13, boca[1], 0)
            if f == "a2":
                EF.humo(c, (boca[0] + 3, boca[1] - 2), 2.8, semilla=4); EF.humo(c, (boca[0] + 6, boca[1] - 4), 2.2, semilla=5, fuerza=150)
                EF.impacto(c, boca[0] + 17, boca[1], 3)
        else:                                          # cruzado, la boca arriba y a un lado de la cabeza
            a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
            culo = (mt[0] - ux * 4, mt[1] - uy * 4); boca = (md[0] + ux * 9, md[1] + uy * 9)
            c.linea(culo, md, "W", "arma"); c.linea((culo[0] + 1, culo[1]), (md[0] + 1, md[1]), "w", "arma")
            c.linea(md, boca, ";", "arma")
    POS = {"w1": zancada("d"), "w2": zancada("t"), "a0": dict(cuello=(21, 17)), "a1": dict(cuello=(20, 17), cadera=(19, 27)), "a2": dict(cuello=(21, 17))}
    return a_pie({"ojo": OJO, "pierna": ("}", ":"), "brazo": ("%", "&"), "cabeza": CABEZA_GAFAS, "ancla": (-5, 0), "bota": "@@@",
                  "torso": torso, "arma": arma, "arma_encima": True, "poses": POS, "puno": "$",
                  "manos": {"idle": ((20, 27), (27, 21)), "w1": ((21, 28), (28, 22)), "w2": ((20, 27), (27, 21)),
                            "a0": ((22, 21), (28, 22)), "a1": ((21, 21), (27, 22)), "a2": ((22, 21), (28, 22))}})

# --------------------------------------------------------------------------------------------- Mecánico de Nernib
def mecanico():
    """Mecánico de Nernib: gafas y pañuelo negro, la camisa azul y el delantal de cuero; la llave inglesa. Es apoyo y
    no ataca: alza la llave, da un golpe de ajuste que suelta chispas y suben engranajes y motas doradas (repara)."""
    def torso(c, p):
        torso_simple("%", "&", cinto=False)(c, p)
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 3, ny + 3), (nx + 3, ny + 3), (cx + 4, cy + 3), (cx - 5, cy + 3)], "{", "delantal", lambda x, y: "{" if x < (cx + nx) / 2 else "}")
        c.pon(nx, ny + 6, ":", "_bolsillo"); c.pon(nx + 1, ny + 6, ":", "_bolsillo")
    def arma(c, p, f, mt, md):
        a = {"a0": -1.35, "a1": -0.3, "a2": 0.2}.get(f, -1.2); ux, uy = math.cos(a), math.sin(a)
        cab = (md[0] + ux * 6, md[1] + uy * 6)
        c.linea(md, cab, "[", "llave"); c.linea((md[0] + uy * 0.6, md[1] - ux * 0.6 + 1), cab, "]", "llave")
        vx, vy = -uy, ux
        for s_ in (-2, -1, 1, 2): c.pon(cab[0] + vx * s_, cab[1] + vy * s_, "[", "llave")
        c.pon(cab[0] + ux - vx * 2, cab[1] + uy - vy * 2, "[", "llave"); c.pon(cab[0] + ux + vx * 2, cab[1] + uy + vy * 2, "]", "llave")
        if f == "a1": EF.chispas(c, (cab[0] + 2, cab[1]), 7, 4, semilla=3, cols=EF.FUEGO)
        if f == "a2":
            for (dx, dy) in ((5, -3), (8, -7), (3, -9), (10, -2), (7, -12)):
                EF.fx(c, cab[0] + dx, cab[1] + dy, EF.ORO[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, cab[0] + dx + ex, cab[1] + dy + ey, EF.ORO[1], 170)
            for (ex, ey) in ((-1, -1), (1, -1), (-1, 1), (1, 1), (0, -2), (2, 0), (0, 2), (-2, 0)):     # un engranaje de luz
                EF.fx(c, cab[0] + 6 + ex, cab[1] - 6 + ey, EF.ORO[1], 210)
    POS = {"w1": zancada("d"), "w2": zancada("t"), "a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 28))}
    return a_pie({"ojo": OJO, "pierna": ("}", ":"), "brazo": ("%", "&"), "cabeza": CABEZA_GAFAS, "ancla": (-5, 0), "bota": "@@@",
                  "torso": torso, "arma": arma, "poses": POS, "puno": "$",
                  "manos": {"idle": ((19, 26), (27, 25)), "w1": ((20, 27), (27, 26)), "w2": ((19, 26), (26, 25)),
                            "a0": ((18, 25), (28, 19)), "a1": ((19, 25), (30, 20)), "a2": ((18, 26), (30, 25))}})

# --------------------------------------------------------------------------------------------- Ornitóptero
def ornitoptero():
    """Ornitóptero: el piloto de gafas y pañuelo negro atado al arnés, con dos alas de lona sobre varillas a la espalda.
    Vuela siempre (las piernas cuelgan); aletea despacio en reposo y rápido al moverse. Para atacar saca una bomba de
    mecha, la suelta por delante y revienta abajo."""
    ALA = {"idle": -2.2, "w1": -1.75, "w2": -2.85, "v1": -1.9, "v2": -2.6, "a0": -2.1, "a1": -2.4, "a2": -2.1}   # hacia dónde apunta la varilla de delante
    def capa(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx - 2, ny + 2
        a0 = ALA[f]
        for k, (dl, lona, lona_s, vara) in enumerate(((0.6, "`", "`", "w"), (0.0, "9", "`", "W"))):     # el ala de lejos, más oscura y algo desfasada
            base = a0 + dl
            varas = []
            for j_, (da, L) in enumerate(((0.0, 19), (0.5, 15), (1.0, 10))):
                a = base - da; varas.append((hx + math.cos(a) * L, hy + math.sin(a) * L))
            for (pa, pb) in zip(varas, varas[1:]):      # la lona tendida entre varilla y varilla
                c.poli([(hx, hy), pa, pb], lona, "ala%d" % k, lambda x, y, lona=lona, lona_s=lona_s: lona_s if (x - y) % 4 == 0 else lona)
            for q in varas: c.linea((hx, hy), q, vara, "ala%d" % k)
    def torso(c, p):
        torso_simple("%", "&", cinto=False)(c, p)
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 3, ny + 2), (nx + 3, ny + 2), (cx + 3, cy), (cx - 4, cy)], "{", "chaleco", lambda x, y: "{" if x < nx else "}")
        c.linea((nx - 4, ny + 2), (cx + 3, cy - 1), "e", "_arnes"); c.linea((nx + 3, ny + 2), (cx - 4, cy - 1), "e", "_arnes")
    def arma(c, p, f, mt, md):
        if f == "a0":                                   # la bomba en la mano, la mecha encendida
            c.rejilla(md[0], md[1] - 3, [".k.", "k#k", "k#k"], "bomba"); EF.fx(c, md[0] + 1, md[1] - 4, EF.FUEGO[0]); EF.fx(c, md[0] + 2, md[1] - 5, EF.FUEGO[1], 200)
        if f == "a1":                                   # cae por delante
            bx, by = md[0] + 5, md[1] + 5
            EF.solido(c, {(bx, by): (40, 42, 46), (bx + 1, by): (40, 42, 46), (bx, by + 1): (24, 26, 30), (bx + 1, by + 1): (24, 26, 30)})
            EF.fx(c, bx + 1, by - 1, EF.FUEGO[0]); EF.velocidad(c, (bx, by), 1.0, 5, 1)
        if f == "a2":                                   # y revienta abajo
            bx, by = md[0] + 9, md[1] + 11
            EF.llamas(c, (bx, by + 2), -math.pi / 2, 6, semilla=4); EF.impacto(c, bx, by, 5, cols=EF.FUEGO)
            EF.humo(c, (bx - 3, by - 2), 3, semilla=6); EF.humo(c, (bx + 4, by - 3), 2.5, semilla=7, fuerza=150)
    VUELA = dict(cadera=(20, 24), cuello=(21, 14), rodilla_t=(17, 28), pie_t=(14, 32), rodilla_d=(21, 29), pie_d=(19, 33))
    POS = {k: dict(VUELA) for k in FOTOS + VUELO}
    for k, d in (("w1", -1), ("v1", -1), ("w2", 1), ("v2", 1)): POS[k] = {q: (v[0], v[1] + d) for q, v in VUELA.items()}
    POS["a1"] = {q: (v[0] + 1, v[1]) for q, v in VUELA.items()}
    MANOS = {k: ((18, 22), (25, 21)) for k in FOTOS + VUELO}
    MANOS.update({"a0": ((18, 22), (25, 16)), "a1": ((18, 22), (28, 21)), "a2": ((18, 22), (27, 23))})
    for k, d in (("w1", -1), ("v1", -1), ("w2", 1), ("v2", 1)): MANOS[k] = ((18, 22 + d), (25, 21 + d))
    return a_pie_vuelo({"ojo": OJO, "pierna": ("}", ":"), "brazo": ("%", "&"), "cabeza": CABEZA_GAFAS, "ancla": (-5, 0), "bota": "@@",
                        "lienzo": (40, 40), "desplaza": (2, 0), "torso": torso, "capa": capa, "arma": arma, "poses": POS, "puno": "$", "manos": MANOS})

# --------------------------------------------------------------------------------------------- Artificiero gnomo
def artificiero():
    """Artificiero gnomo: bajito, de pelo y barba blancos y desgreñados, gafas de latón; a la espalda las dos bobinas de
    cobre con sus bolas, y en el brazo el cañón de éter de latón con la boca azul. Anda despacio con el cañón bajo; las
    bobinas chisporrotean, el cañón se carga y suelta el rayo eléctrico."""
    def capa(c, p, f):
        nx, ny = p["cuello"]
        c.poli([(nx - 9, ny + 1), (nx - 4, ny + 1), (nx - 4, ny + 9), (nx - 9, ny + 9)], "{", "mochila", lambda x, y: "{" if x < nx - 6 else "}")
        for k, x in enumerate((nx - 9, nx - 6)):        # las dos bobinas, sobre la mochila, por detrás de la cabeza
            for y in range(ny - 6, ny + 2):
                c.pon(x, y, "<" if (y % 2) else ">", "bobina%d" % k); c.pon(x + 1, y, ">" if (y % 2) else "(", "bobina%d" % k)
            c.rejilla(x - 1, ny - 9, ["k]k", "][;", "k;k"], "bola%d" % k)
        if f in ("a0", "a1"):                           # el arco entre las bolas
            EF.rayo_q(c, (nx - 9, ny - 8), (nx - 6, ny - 8), semilla=2 + (f == "a1"), ramas=0, salto=1.0, cols=AZUL_E)
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy), (cx + 4, cy - 1), (nx + 4, ny + 3), (nx + 4, ny), (nx - 2, ny), (nx - 5, ny + 4)], "#", "torso",
               lambda x, y: "#" if x < (cx + nx) / 2 else "@")
        c.poli([(nx - 5, ny), (nx - 1, ny - 1), (nx, ny + 3), (nx - 4, ny + 4)], "!", "hombrera", lambda x, y: "!" if y < ny + 2 else "?")
        c.linea((cx - 5, cy - 1), (cx + 4, cy - 2), "{", "_cinto"); c.pon(cx - 1, cy - 1, "!", "_cinto")
    def arma(c, p, f, mt, md):
        bx, by = md[0] - 1, md[1]                       # el cañón de éter, horizontal, sobre el antebrazo
        L = 11
        for x in range(bx, bx + L):
            for dy in (-1, 0, 1):
                col = "!" if dy < 0 else ("?" if dy == 0 else "(")
                if bx + 3 <= x <= bx + 6: col = "<" if dy <= 0 else ">"
                c.pon(x, by + dy, col, "canon")
        c.pon(bx + L, by - 1, ";", "canon"); c.pon(bx + L, by + 1, ";", "canon"); c.pon(bx + L, by, "o", "canon")
        boca = (bx + L + 1, by)
        if f in ("idle", "w1", "w2"): EF.fx(c, boca[0], boca[1], (196, 236, 255), 150)
        if f == "a0": EF.brillo(c, boca, 2.5, (196, 236, 255), 200); EF.chispas(c, boca, 4, 3, semilla=2)
        if f == "a1": EF.brillo(c, boca, 3.5, EF.BLANCO, 240); EF.chispas(c, boca, 7, 4, semilla=3)
        if f == "a2":
            EF.rayo_q(c, boca, (boca[0] + 17, boca[1] + 1), semilla=9, ramas=3, salto=3)
            EF.impacto(c, boca[0] + 17, boca[1] + 1, 4, cols=AZUL_E)
    POS = {"w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37)),
           "a0": dict(cuello=(20, 17)), "a1": dict(cuello=(20, 17), cadera=(19, 27)), "a2": dict(cuello=(19, 17), cadera=(19, 27))}
    return a_pie({"ojo": OJO, "pierna": ("}", ":"), "brazo": ("{", "}"), "cabeza": CABEZA_GNOMO, "ancla": (-5, 0), "bota": "::",
                  "escala": 0.85, "torso": torso, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "$",
                  "manos": {"idle": ((18, 26), (25, 26)), "w1": ((19, 27), (25, 27)), "w2": ((18, 26), (25, 26)),
                            "a0": ((18, 25), (25, 23)), "a1": ((18, 25), (25, 23)), "a2": ((17, 25), (24, 23))}})

# --------------------------------------------------------------------------------------------- Autómata
def automata():
    """Autómata: la caja de latón con la antena y los ojos naranja, el cuerpo de latón con la rejilla, brazos y piernas
    de varilla con sus juntas; el brazo de pinza. Anda rígido; recoge la pinza, la lanza abierta y la cierra de golpe."""
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 6, ny), (nx + 5, ny), (cx + 5, cy + 1), (cx - 6, cy + 1)], "!", "torso", lambda x, y: "!" if x < nx - 1 else ("?" if x < nx + 3 else "("))
        for k in range(3): c.linea((nx - 2, ny + 4 + k * 2), (nx + 2, ny + 4 + k * 2), "(", "_rejilla")
        c.pon(nx - 5, ny + 1, "[", "_remache"); c.pon(nx + 4, ny + 1, "[", "_remache")
    def arma(c, p, f, mt, md):
        a = {"a0": math.pi * 0.95, "a1": 0.0, "a2": 0.0}.get(f, 0.6); ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        abre = {"a0": 1.5, "a1": 2.5}.get(f, 1.0)
        for s_ in (1, -1):                              # las dos tenazas
            b = (md[0] + ux * 1 + vx * s_ * abre, md[1] + uy * 1 + vy * s_ * abre)
            q = (b[0] + ux * 3 - vx * s_ * (abre - 0.6), b[1] + uy * 3 - vy * s_ * (abre - 0.6))
            c.linea((md[0], md[1]), b, "[", "pinza"); c.linea(b, q, "[", "pinza"); c.pon(q[0], q[1], "]", "pinza")
        tip = (md[0] + ux * 5, md[1] + uy * 5)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 9)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4); EF.chispas(c, (tip[0] + 1, tip[1]), 4, 3, semilla=4, cols=EF.FUEGO)
    POS = dict(CUERPO_GOLPE); POS["idle"] = dict(cuello=(20, 17))
    return a_pie({"ojo": OJO_LATON, "pierna": ("?", "("), "brazo": ("[", "]"), "cabeza": CABEZA_AUTOMATA, "ancla": (-5, 0), "bota": "((((",
                  "grueso": -1.2, "torso": torso, "arma": arma, "arma_encima": True, "poses": POS, "puno": "!",
                  "manos": {"idle": ((17, 27), (27, 25)), "w1": ((18, 28), (27, 26)), "w2": ((17, 27), (26, 25)),
                            "a0": ((17, 26), (19, 23)), "a1": ((18, 26), (32, 21)), "a2": ((18, 26), (33, 22))}})

# --------------------------------------------------------------------------------------------- Forjado
def forjado():
    """Forjado (grande): un gigante de hierro con la cabeza de cubo y un único ojo azul, el cuerpo de planchas
    remachadas con correas de cuero y los brazos gruesos. Anda pesado; recoge el puño, lo lanza recto y revienta."""
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 7, cy), (cx + 6, cy - 1), (nx + 7, ny + 5), (nx + 6, ny), (nx - 6, ny), (nx - 8, ny + 5)], "[", "torso",
               lambda x, y: "[" if x < nx - 1 else ("]" if x < nx + 4 else ";"))
        for k in range(3):
            y = ny + 4 + k * 3; c.linea((nx - 6, y), (nx + 6, y - 1), "{", "_correa"); c.pon(nx, y - 1, "!", "_correa")
        c.poli([(nx - 9, ny), (nx - 3, ny - 1), (nx - 2, ny + 4), (nx - 8, ny + 5)], "[", "hombrera", lambda x, y: "[" if y < ny + 2 else "]")
        c.poli([(cx - 7, cy - 1), (cx + 6, cy - 2), (cx + 7, cy + 3), (cx - 7, cy + 3)], ";", "faldon", lambda x, y: "]" if y < cy + 1 else ";")
    def arma(c, p, f, mt, md):
        # el puñetazo de pistón: el codo se pone al rojo al recogerlo y el puño sale disparado con un chorro de fuego y vapor
        if f == "a0": EF.brillo(c, (md[0] - 3, md[1] + 3), 2.5, (255, 150, 70), 200)
        if f == "a1":
            EF.velocidad(c, (md[0] + 2, md[1]), -0.05, 10, 3)
            EF.llamas(c, (md[0] - 8, md[1] + 2), math.pi - 0.1, 5, semilla=3); EF.humo(c, (md[0] - 12, md[1] + 1), 2.5, semilla=4, cols=((244, 244, 240), (206, 206, 202), (164, 166, 164)), fuerza=190)
        if f == "a2": EF.impacto(c, md[0] + 4, md[1], 6); EF.ondas(c, (md[0] + 3, md[1]), (3, 5), 0.9); EF.chispas(c, (md[0] + 4, md[1]), 7, 6, semilla=8, cols=((255, 244, 200), (255, 190, 80), (220, 110, 40)))
    return a_pie({"ojo": OJO, "pierna": ("[", "]"), "brazo": ("]", ";"), "cabeza": YELMO_FORJADO, "ancla": (-2, 0), "bota": ";;;;;",
                  "lienzo": (50, 50), "desplaza": (5, 10), "escala": 1.3, "grueso": 2,
                  "torso": torso, "arma": arma, "arma_encima": True, "poses": CUERPO_GOLPE, "puno": ";",
                  "flex": {f: (-1, -1 if f == "a0" else 1) for f in FOTOS},
                  "manos": {"idle": ((16, 27), (26, 27)), "w1": ((17, 28), (26, 28)), "w2": ((16, 27), (25, 27)),
                            "a0": ((16, 26), (17, 23)), "a1": ((17, 26), (32, 20)), "a2": ((17, 26), (33, 21))}})

# --------------------------------------------------------------------------------------------- Espectro de éter
def espectro():
    """Espectro de éter: la capucha azul gris con la cara negra y la sonrisa de luz azul, el colgante; sin piernas, flota
    y deja jirones. Para atacar junta luz en las manos, la suelta y estalla en un golpe en área (ondas de éter)."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-1, 0), "a1": (1, 0), "a2": (1, 0)}
    MANO = {"idle": (29, 24), "w1": (29, 23), "w2": (29, 25), "a0": (27, 22), "a1": (31, 21), "a2": (31, 22)}
    for f in FOTOS:
        dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, OJO, EQ); c.fuerte = ("brazo",)
        cola = {"w1": 2, "w2": -1, "a1": 3, "a2": 3}.get(f, 0)
        c.poli([d(16, 19), d(25, 19), d(28, 25), d(27, 31), d(22, 34), d(16, 36), d(8 - cola, 33), d(12, 28), d(13, 23)], "7", "tunica",
               lambda x, y: "6" if x < 17 + dx and y < 28 + dy else ("8" if y > 30 + dy or x > 25 + dx else "7"))
        for (x, y) in [(9 - cola, 34), (6 - cola, 33), (12, 36), (4 - cola, 32), (15, 36)]: c.pon(*d(x, y), "8", "tunica")
        c.tramo(d(18, 21), d(15, 24), 3, "7", "8", "brazo_t")
        c.rejilla(15 + dx, 6 + dy, CAPUCHA_ETER, "cabeza")
        c.rejilla(20 + dx, 19 + dy, ["k[k", "[;[", "k[k"], "colgante")
        mx, my = MANO[f]
        brazo(c, d(24, 21), ik(d(24, 21), (mx, my), 4, 4, 1), (mx, my), "7", "8", "brazo_d", "6")
        for (ex, ey, sem) in ((12, 12, 1), (-6, 13, 2), (10, 17, 3)):                  # motas de éter alrededor (nunca sobre la capucha)
            if (sem + len(f)) % 2: EF.fx(c, *d(ex + 18, ey + 4), (196, 236, 255), 150)
        luz = (mx + 2, my - 1)
        if f == "a0": EF.brillo(c, luz, 2.5, (196, 236, 255), 210)
        if f == "a1": EF.brillo(c, (luz[0] + 6, luz[1]), 3, EF.BLANCO, 240); EF.velocidad(c, (luz[0] + 4, luz[1]), 0, 6, 2, col=(196, 236, 255))
        if f == "a2":
            o = (luz[0] + 13, luz[1] + 1)
            EF.ondas(c, o, (2, 4, 6), 1.0, cols=AZUL_E); EF.impacto(c, o[0], o[1], 4, cols=AZUL_E)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Explorador mecánico
def explorador():
    """Explorador mecánico: un dron araña de latón con un ojo grande de lente azul en lo alto de un tallo y la antena; el
    cuerpo pequeño sobre cuatro patas largas y finas de acero. Camina a pasitos; alza la pata de delante, la clava por
    delante como una aguja y suelta una descarga."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(44, 40, OJO, EQ); c.fuerte = ("pata_d", "aguja")
        fase = {"w1": 1, "w2": -1}.get(f, 0); ade = {"a0": -1, "a1": 2, "a2": 3}.get(f, 0); sube = {"a0": -2, "a1": -1}.get(f, 0)
        bx, by = 20 + ade, 26 + sube
        def pata(raiz, rodilla, pie, col, som, pieza):
            c.tramo(raiz, rodilla, 1.6, col, som, pieza); c.tramo(rodilla, pie, 1.4, col, som, pieza); c.pon(pie[0], pie[1], ";", pieza)
        # las patas de lejos, en sombra
        pata((bx - 2, by + 1), (bx - 9 - fase, by - 6), (bx - 12 - fase * 2, 38), "]", ";", "pata_t1")
        pata((bx + 2, by + 1), (bx + 9 + fase, by - 6), (bx + 12 + fase * 2, 38), "]", ";", "pata_t2")
        # el cuerpo
        for y in range(by - 3, by + 4):
            for x in range(bx - 5, bx + 6):
                dd = ((x - bx) / 5.2) ** 2 + ((y - by) / 3.6) ** 2
                if dd <= 1: c.pon(x, y, "!" if y < by - 1 and x < bx + 1 else ("?" if dd < 0.6 else "("), "cuerpo")
        c.pon(bx - 2, by + 1, "(", "_remache"); c.pon(bx + 2, by + 1, "(", "_remache")
        # el tallo y el ojo
        c.linea((bx, by - 3), (bx, by - 7), "?", "tallo")
        ex, ey = bx, by - 11
        for y in range(ey - 5, ey + 6):
            for x in range(ex - 5, ex + 6):
                dd = math.hypot(x - ex, y - ey)
                if dd <= 4.6: c.pon(x, y, "!" if dd > 3.2 and y < ey else ("?" if dd > 3.2 else "o"), "ojo_lente")
        c.pon(ex - 1, ey - 1, (230, 248, 255), "ojo_lente")
        c.linea((ex + 3, ey - 4), (ex + 6, ey - 8), ";", "antena"); c.pon(ex + 6, ey - 8, "!", "antena")
        # las patas de cerca; la de delante ataca
        pata((bx - 3, by + 2), (bx - 8 + fase, by - 3), (bx - 10 + fase * 2, 38), "[", "]", "pata_d1")
        if f == "a0": rod, pie = (bx + 9, by - 9), (bx + 13, by - 4)
        elif f in ("a1", "a2"): rod, pie = (bx + 8, by - 5), (bx + 17, by - 3)
        else: rod, pie = (bx + 8 - fase, by - 3), (bx + 10 - fase * 2, 38)
        pata((bx + 3, by + 2), rod, pie, "[", "]", "pata_d2")
        if f in ("a1", "a2"):
            c.linea(pie, (pie[0] + 2, pie[1]), "[", "aguja")
            if f == "a1": EF.velocidad(c, (pie[0] + 1, pie[1]), 0.1, 8)
            if f == "a2": EF.impacto(c, pie[0] + 3, pie[1], 4); EF.chispas(c, (pie[0] + 3, pie[1]), 6, 4, semilla=5)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Carro de vapor
def carro():
    """Carro de vapor: la caja de madera remachada sobre cuatro ruedas, la chimenea que echa humo, la rendija con las
    luces naranja y el cañón por delante. Avanza traqueteando; retrocede al cargar, dispara (fogonazo y la bala de
    cañón) y la bala revienta en el blanco salpicando alrededor."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(54, 44, OJO_CARRO, EQ); c.fuerte = ("canon",)
        bote = {"w1": -1}.get(f, 0); atras = {"a0": -1, "a1": -2, "a2": -1}.get(f, 0)
        ox, oy = 6 + atras, bote
        g = GIRO[f]
        # las ruedas de lejos
        for x in (12, 30): rueda(c, x + ox + 2, 36 + oy, 4.5, g, "rueda_t", llanta="@", radio_col=";", cubo="(")
        # la caja
        c.poli([(ox + 4, oy + 16), (ox + 30, oy + 16), (ox + 33, oy + 19), (ox + 33, oy + 34), (ox + 4, oy + 34)], "{", "caja",
               lambda x, y: ("{" if x < ox + 22 else "}") if (x - ox) % 7 else ":")
        for (x, y) in ((ox + 6, oy + 18), (ox + 31, oy + 21), (ox + 6, oy + 32), (ox + 31, oy + 32)): c.pon(x, y, "!", "_remache")
        c.rejilla(ox + 16, oy + 19, ["kkkkkkkk", "k@o@@o@k", "kkkkkkkk"], "rendija")
        # la chimenea y su humo
        c.poli([(ox + 7, oy + 4), (ox + 11, oy + 4), (ox + 11, oy + 16), (ox + 7, oy + 16)], "#", "chimenea", lambda x, y: "#" if x < ox + 9 else "@")
        c.linea((ox + 6, oy + 4), (ox + 12, oy + 4), "!", "chimenea"); c.linea((ox + 6, oy + 5), (ox + 12, oy + 5), "?", "chimenea")
        sem = {"idle": 1, "w1": 2, "w2": 3, "a0": 4, "a1": 5, "a2": 6}[f]
        EF.humo(c, (ox + 9 - (f in ("w1", "w2")) * 2, oy + 1), 2.2, semilla=sem, cols=HUMO_GRIS, fuerza=170)
        if f in ("w1", "w2", "a0"): EF.humo(c, (ox + 5, oy - 2), 1.8, semilla=sem + 3, cols=HUMO_GRIS, fuerza=120)
        # el cañón
        for x in range(ox + 33, ox + 40):
            for dy in (-1, 0, 1): c.pon(x, oy + 27 + dy, ";" if dy < 1 else "@", "canon")
        c.linea((ox + 35, oy + 25), (ox + 35, oy + 29), "!", "canon")
        boca = (ox + 41, oy + 27)
        # las ruedas de cerca
        for x in (12, 30): rueda(c, x + ox, 37 + oy, 5, g + 0.3, "rueda_d")
        if f == "a0": EF.fx(c, boca[0], boca[1], EF.FUEGO[1], 150)
        if f == "a1":
            EF.llamas(c, boca, 0, 6, semilla=3); EF.brillo(c, (boca[0] + 2, boca[1]), 3.5, EF.FUEGO[0], 230)
            EF.solido(c, {(boca[0] + 12 + i, boca[1] + j): (52, 52, 58) for i in (0, 1) for j in (-1, 0)}, 200)
            EF.velocidad(c, (boca[0] + 11, boca[1] - 1), 0, 6, 2)
        if f == "a2":                                    # la bala revienta en el blanco y salpica alrededor
            EF.humo(c, (boca[0] + 2, boca[1] - 2), 3, semilla=7, cols=HUMO_GRIS)
            o = (boca[0] + 16, boca[1] + 3)
            EF.impacto(c, o[0], o[1], 5, cols=EF.FUEGO); EF.ondas(c, o, (3, 5), 1.0, cols=EF.FUEGO)
            for (ex, ey, s_) in ((-4, 2, 8), (4, 1, 9)): EF.humo(c, (o[0] + ex, o[1] + ey), 2.2, semilla=s_, fuerza=170)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Velocípedo de vapor
def velocipedo():
    """Velocípedo de vapor: la rueda grande de delante y la pequeña de atrás, la caldera de cobre con su chimenea detrás
    del asiento; el piloto de gafas y pañuelo rojo al viento, agarrado al manillar. Corre echando vapor; para atacar se
    agazapa, acelera con un chorro de vapor y embiste con la rueda."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(48, 44, OJO, EQ); c.fuerte = ("brazo", "mano", "rueda_g")
        ade = {"a0": -2, "a1": 2, "a2": 4}.get(f, 0); bote = {"w1": -1}.get(f, 0)
        g = GIRO[f]
        ox, oy = ade, bote
        R = (ox + 30, 34 + oy); r = (ox + 11, 38 + oy)
        # la rueda pequeña de atrás y el bastidor que sube hasta el asiento, encima de la rueda grande
        rueda(c, r[0], r[1], 3.5, g * 1.6, "rueda_p")
        asiento = (ox + 27, 25 + oy)
        c.linea(r, (ox + 18, 30 + oy), "]", "bastidor"); c.linea((ox + 18, 30 + oy), asiento, "]", "bastidor")
        # la caldera y la chimenea, detrás del piloto, sobre el bastidor
        c.poli([(ox + 14, 23 + oy), (ox + 21, 23 + oy), (ox + 21, 31 + oy), (ox + 14, 31 + oy)], "<", "caldera", lambda x, y: "<" if x < ox + 17 else ">")
        for y in (25, 29): c.linea((ox + 14, y + oy), (ox + 21, y + oy), "(", "_aro")
        c.poli([(ox + 15, 14 + oy), (ox + 17, 14 + oy), (ox + 17, 23 + oy), (ox + 15, 23 + oy)], "#", "chimenea")
        c.linea((ox + 14, 14 + oy), (ox + 18, 14 + oy), "!", "chimenea")
        sem = {"idle": 1, "w1": 2, "w2": 3, "a0": 4, "a1": 5, "a2": 6}[f]
        EF.humo(c, (ox + 15 - (f != "idle") * 2, 11 + oy), 2, semilla=sem, cols=HUMO_GRIS, fuerza=160)
        # el piloto, sentado encima de la rueda: la pierna de atrás, el cuerpo
        hip = (asiento[0], asiento[1] - 1); ang = g * 2
        pedal_t = (R[0] - math.cos(ang) * 2.5, R[1] - math.sin(ang) * 2.5); pedal_d = (R[0] + math.cos(ang) * 2.5, R[1] + math.sin(ang) * 2.5)
        kt = ik(hip, pedal_t, 5.5, 5.5, 1); kd = ik(hip, pedal_d, 5.5, 5.5, 1)
        c.tramo(hip, kt, 3, "}", ":", "pierna_t"); c.tramo(kt, pedal_t, 2.5, "}", ":", "pierna_t"); c.pon(pedal_t[0], pedal_t[1], "@", "pierna_t")
        incl = 2 if f in ("w1", "w2", "a0", "a1", "a2") else 0
        nk = (hip[0] + 1 + incl, hip[1] - 10)
        c.poli([(hip[0] - 4, hip[1]), (hip[0] + 3, hip[1] - 1), (nk[0] + 3, nk[1] + 3), (nk[0] + 3, nk[1]), (nk[0] - 2, nk[1]), (nk[0] - 5, nk[1] + 4)], "%", "torso",
               lambda x, y: "%" if x < (hip[0] + nk[0]) / 2 else "&")
        c.poli([(nk[0] - 3, nk[1] + 2), (nk[0] + 2, nk[1] + 2), (hip[0] + 2, hip[1] - 1), (hip[0] - 3, hip[1])], "{", "chaleco", lambda x, y: "{")
        # la rueda grande y la horquilla
        rueda(c, R[0], R[1], 7.5, g, "rueda_g")
        c.linea((R[0] + 1, 24 + oy), R, "[", "horquilla")
        c.tramo(hip, kd, 3, "}", ":", "pierna_d"); c.tramo(kd, pedal_d, 2.5, "}", ":", "pierna_d"); c.pon(pedal_d[0], pedal_d[1], "@", "pierna_d")
        # el pañuelo rojo al viento, por detrás de la cabeza
        ondea = {"w1": 1, "w2": -1, "a1": 2, "a2": 2}.get(f, 0)
        c.poli([(nk[0] - 4, nk[1]), (nk[0] - 11 - ondea, nk[1] - 1 + ondea), (nk[0] - 9 - ondea, nk[1] + 2), (nk[0] - 4, nk[1] + 2)], "*", "panuelo", lambda x, y: "*" if y < nk[1] + 1 else "+")
        c.rejilla(nk[0] - 5, nk[1] - 7, CABEZA_PANUELO, "cabeza")
        # el manillar y el brazo
        man = (R[0] + 3, 22 + oy)
        c.linea((R[0] + 1, 24 + oy), man, "[", "manillar"); c.linea((man[0] - 2, man[1]), (man[0] + 2, man[1]), ";", "manillar")
        hb = (nk[0] + 1, nk[1] + 4)
        brazo(c, hb, ik(hb, man, 4.5, 4.5, -1), man, "%", "&", "brazo_d", "$")
        if f == "a0": EF.humo(c, (r[0] - 4, r[1] - 3), 2.4, semilla=8, cols=HUMO_GRIS, fuerza=180)
        if f == "a1": EF.velocidad(c, (r[0] - 3, 30 + oy), 0, 10, 3); EF.humo(c, (r[0] - 7, r[1] - 4), 2.6, semilla=9, cols=HUMO_GRIS, fuerza=160)
        if f == "a2": EF.impacto(c, R[0] + 9, R[1] - 3, 5); EF.humo(c, (ox + 15, 9 + oy), 2.4, semilla=10, cols=HUMO_GRIS)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Oligarca
def oligarca():
    """Oligarca: el gnomo viejo de barba blanca, chistera con cinta roja y monóculo, el traje granate, sentado en su
    sillón de respaldo alto que anda sobre dos patas mecánicas. Para atacar alza el bastón de pomo de oro, lo apunta y
    el bastón dispara (fogonazo dorado y la bala)."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(44, 44, OJO, EQ); c.fuerte = ("baston", "brazo", "mano")
        paso = {"w1": 1, "w2": -1}.get(f, 0); bote = {"w1": -1, "w2": -1}.get(f, 0)
        oy = bote
        # las patas mecánicas (la de atrás primero)
        for k, (s_, col, som) in enumerate(((-paso, "]", ";"), (paso, "[", "]"))):
            hip = (17 + k * 6, 30 + oy); rod = (15 + k * 6 + s_ * 2, 34 + oy); pie = (17 + k * 6 + s_ * 3, 38)
            c.tramo(hip, rod, 2.4, col, som, "pata%d" % k); c.tramo(rod, pie, 2, col, som, "pata%d" % k)
            c.pon(rod[0], rod[1], "!", "pata%d" % k); c.linea((pie[0] - 1, 38), (pie[0] + 2, 38), ";", "pata%d" % k)
        # el sillón: respaldo alto, asiento y brazos
        c.poli([(9, 8 + oy), (17, 8 + oy), (18, 30 + oy), (9, 30 + oy)], "{", "respaldo", lambda x, y: ("{" if x < 13 else "}") if (x - 9) % 3 else "0")
        c.linea((9, 8 + oy), (17, 8 + oy), "!", "respaldo")
        c.poli([(14, 26 + oy), (30, 26 + oy), (30, 30 + oy), (14, 30 + oy)], "}", "asiento", lambda x, y: "}" if y < 28 + oy else ":")
        # el gnomo sentado: piernas, cuerpo, cabeza
        c.tramo((20, 25 + oy), (26, 25 + oy), 3, "'", '"', "pierna"); c.tramo((26, 25 + oy), (27, 30 + oy), 2.6, "'", '"', "pierna")
        c.rejilla(26, 30 + oy, ["kkk"], "zapato")
        c.poli([(16, 25 + oy), (23, 25 + oy), (23, 16 + oy), (17, 16 + oy)], "'", "torso", lambda x, y: "'" if x < 20 else '"')
        c.linea((20, 17 + oy), (20, 24 + oy), "-", "_camisa")
        c.rejilla(14, 7 + oy, CABEZA_OLIGARCA, "cabeza")
        c.poli([(22, 26 + oy), (31, 26 + oy), (31, 24 + oy), (22, 24 + oy)], "{", "brazo_sillon", lambda x, y: "!" if y == 24 + oy else "{")
        # el bastón y el brazo
        ang = {"a0": -1.5, "a1": -0.1, "a2": -0.05}.get(f, -1.25)
        mano = {"a0": (26, 15 + oy), "a1": (28, 19 + oy), "a2": (28, 19 + oy)}.get(f, (27, 22 + oy))
        ux, uy = math.cos(ang), math.sin(ang)
        culo = (mano[0] - ux * 4, mano[1] - uy * 4); pomo = (mano[0] + ux * 9, mano[1] + uy * 9)
        c.linea(culo, pomo, "0", "baston"); c.linea(culo, (mano[0], mano[1]), "}", "baston")
        c.pon(culo[0], culo[1], "!", "baston"); c.pon(pomo[0], pomo[1], "!", "baston"); c.pon(pomo[0] + ux, pomo[1] + uy, "?", "baston")
        hb = (21, 19 + oy)
        brazo(c, hb, ik(hb, mano, 4, 4, 1), mano, "'", '"', "brazo_d", "-")
        boca = (pomo[0] + ux * 2, pomo[1] + uy * 2)
        if f == "a0": EF.fx(c, boca[0], boca[1], EF.ORO[0], 200)
        if f == "a1": EF.brillo(c, boca, 3, EF.ORO[0], 230); EF.llamas(c, boca, 0, 4, semilla=2, cols=EF.ORO); EF.bala(c, boca[0] + 12, boca[1], 0)
        if f == "a2": EF.humo(c, (boca[0] + 2, boca[1] - 2), 2.4, semilla=3); EF.impacto(c, boca[0] + 16, boca[1], 3, cols=EF.ORO)
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Operario acorazado", operario), ("piquero", "Alabardero de Nernib", alabardero),
          ("cazador", "Artillero de Balistrix", artillero), ("mecanico", "Mecánico de Nernib", mecanico),
          ("arcanista", "Artificiero gnomo", artificiero), ("automata", "Autómata", automata), ("paladin", "Forjado", forjado),
          ("eco", "Espectro de éter", espectro), ("picaro", "Explorador mecánico", explorador), ("carro", "Carro de vapor", carro),
          ("jinete", "Velocípedo de vapor", velocipedo), ("lider", "Oligarca", con_habilidad(oligarca, FAC)), ("volador", "Ornitóptero", ornitoptero)]

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = []
    for k, n, f in TROPAS:
        if pedidos and k not in pedidos: continue
        _AHORA[0] = k; _AHORA[1] = []
        lista.append((k, n, f()))
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista)
    if CHOQUES:
        vistos = {}
        for (t, fr, pz, q) in CHOQUES: vistos.setdefault((t, fr, pz), 0); vistos[(t, fr, pz)] += 1
        print("PISAN LA CABEZA:", vistos)
    print("ok", FAC, [k for k, _, _ in lista])
