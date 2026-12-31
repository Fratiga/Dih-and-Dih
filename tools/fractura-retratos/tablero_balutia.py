"""El Imperio de Balutia en el tablero: seis fotogramas por tropa, con tablero_anim.py, sacados de los retratos del
usuario (26-dic-2026): la legión de bronce y rojo (gálea de bronce, láminas grises, escudo rectangular rojo), el oro y el
morado de la guardia y del Legado, los auxiliares de cuero, el Pirotecnista de túnica roja, los presos de la Ergástula y
el Équite con el caballo estándar.

Reglas de pose (las de siempre): el arma nunca pisa la cabeza, las manos agarran el arma por donde toca, cada pieza en su
capa (pierna de atrás, brazo de atrás, torso, pierna de delante, cabeza, arma, brazo de delante, escudo). Al generar, el
revisor anota lo que pisa una cabeza.
Uso: python tablero_balutia.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
import tropas_px
from tropas_px import PAL
import efectos as EF

FAC = "balutia"
OJO = (255, 208, 138)
PAL.update({"%": (156, 42, 38), "&": (110, 28, 28), "|": (70, 18, 20),              # el rojo de la legión
            "!": (204, 162, 84), "?": (156, 116, 58), "(": (100, 72, 38),             # bronce
            "[": (172, 174, 180), "]": (124, 126, 134), ";": (78, 80, 90),           # acero de las láminas
            "$": (178, 142, 110), ")": (128, 98, 74),                                # piel
            "<": (104, 58, 112), ">": (68, 36, 76),                                  # morado de la guardia
            "{": (116, 86, 58), "}": (80, 60, 40),                                   # cuero
            "~": (134, 130, 124), "^": (94, 90, 86), "=": (58, 56, 54),             # gris del Delator
            "*": (228, 222, 206), "+": (180, 172, 154),                              # el blanco del Eco
            "#": (78, 58, 44), "@": (52, 40, 30),                                    # pardo del Pirotecnista
            "/": (34, 32, 38),                                                       # plumas negras
            "-": (110, 104, 92), "_": (78, 74, 66)})                                 # harapos del Condenado

# --------------------------------------------------------------------------------------------- el revisor
CHOQUES = []; _AHORA = [""]
_pon0 = tropas_px.Lienzo.pon
def _pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza" and not p.startswith("_"): CHOQUES.append((_AHORA[0], p, q))
    _pon0(self, x, y, c, p)
tropas_px.Lienzo.pon = _pon

# --------------------------------------------------------------------------------------------- piezas
GALEA = ["...kkk....",
         "..k!?(k...",
         ".kk!??kk..",
         "k!!!!??(k.",
         "k!!???((k.",
         "kkkkkkkkkk",
         "k?k$$o$ok.",
         "k?($$$$)k.",
         "k?(k$$)k..",
         ".kk.kkk..."]
YELMO_TRIARIO = [".//././...",
                 "..///.//..",
                 "...k//k...",
                 "..k[[]]k..",
                 ".k[[[]];k.",
                 "kkkkkkkkk.",
                 "k]k$o$ok..",
                 "k];$$$)k..",
                 ".k;k$)k...",
                 "..k.kk...."]
YELMO_PRETORIANO = ["..<<<.....",
                    ".<<><<....",
                    "<>.k!k....",
                    "..k!!?k...",
                    ".k!!!??k..",
                    "k!!!???(k.",
                    "kkkkkkkkk.",
                    "k?k$$o$ok.",
                    "k?($$$$)k.",
                    ".k(k$$)k..",
                    "..k.kkk..."]
CAPUCHA_DELATOR = ["...kkkk...",
                   "..k~~~^k..",
                   ".k~~~^^^k.",
                   "k~~^kkkk^k",
                   "k~^kkokok.",
                   "k~^kkkkk^k",
                   "k~~^kkk^^k",
                   ".k~~^^^^k.",
                   "..kkkkkk.."]
CASCO_AUXILIAR = ["...kkkk...",
                  "..k{{{}k..",
                  ".k{{{{}}k.",
                  "kkkkkkkkk.",
                  "k{k$o$ok..",
                  "k{%%%%%k..",
                  ".k%%%&&k..",
                  "..k&&&k..."]
CAPUCHA_PIRO = ["...kkkk...",
                "..k###@k..",
                ".k####@@k.",
                "k###kkkk@k",
                "k##kkokok.",
                "k##kkkkk@k",
                "k###kkk@@k",
                ".k###@@@k.",
                "..kkkkkk.."]
CABEZA_CONDENADO = ["..kkkkk...",
                    ".k$$$$$k..",
                    "k$$$$$$$k.",
                    "k)$$%$$$k.",
                    "k)$<<$o$k.",
                    "k)$$$$$)k.",
                    ".k)$$k)k..",
                    "..k)$$k..."]
CAPUCHA_ECO = ["....kk....",
               "...k**k...",
               "..k***+k..",
               ".k***++kk.",
               ".k**kkkk+k",
               "k**kkokok.",
               "k**kkkkkk.",
               "k***kkk+k.",
               ".k***++k..",
               "..kkkkk..."]
YELMO_MEDICUS = ["...kkk....",
                 "..k!??k...",
                 ".k!!??(k..",
                 "k!!???((k.",
                 "kkkkkkkkk.",
                 "k[[o[o[k..",
                 "k[][[][k..",
                 ".k][][k...",
                 "..kkkk...."]
LAUREL_LEGADO = ["..kgkgk...",
                 ".kg$g$gk..",
                 "k$$$$$)gk.",
                 "kg$$$$))k.",
                 "k$$o$o$)k.",
                 "k$$$$$$k..",
                 ".k$$)$k...",
                 "..kkkk...."]

def lamina(col_base="]"):
    """la lórica de láminas: bandas grises con su línea oscura, sobre la túnica roja (que asoma por debajo)"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 4, ny), (nx - 1, ny), (nx - 5, ny + 4)], "[", "torso",
               lambda x, y: (";" if (y - ny) % 3 == 0 else ("[" if x < (cx + nx) / 2 else col_base)))
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), "{", "_cinto"); c.pon(cx - 1, cy - 2, "!", "_cinto")
    return t

def tiras(c, p):
    """el faldón de tiras de cuero (pteruges) que cuelga de la coraza: corto, por encima de los muslos, con aire entre
    tira y tira para que las piernas se lean debajo"""
    cx, cy = p["cadera"]
    c.linea((cx - 5, cy - 1), (cx + 4, cy - 1), "(", "faldon")
    for i, x in enumerate(range(cx - 5, cx + 5, 2)):
        c.linea((x, cy), (x, cy + 2), "{" if i % 2 else "}", "faldon")

def falda_roja(c, p):
    """la túnica roja que asoma bajo las láminas, por encima de las dos piernas: corta, cae sobre cada muslo y se abre
    con el paso (una muesca entre las piernas), así las piernas salen de debajo y no la atraviesan"""
    cx, cy = p["cadera"]
    rt = (cx + (p["rodilla_t"][0] - cx) * 0.42, cy + (p["rodilla_t"][1] - cy) * 0.42)
    rd = (cx + (p["rodilla_d"][0] - cx) * 0.42, cy + (p["rodilla_d"][1] - cy) * 0.42)
    mid = ((rt[0] + rd[0]) / 2, min(rt[1], rd[1]) - 0.5)
    c.poli([(cx - 5, cy - 2), (cx + 4, cy - 3), (rd[0] + 2.5, rd[1]), (rd[0] - 1, rd[1] + 1), mid, (rt[0] + 1, rt[1] + 1), (rt[0] - 2.5, rt[1])], "%", "faldon",
           lambda x, y: "|" if y >= min(rt[1], rd[1]) else ("%" if x < cx else "&"))
    c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), "{", "_cinto"); c.pon(cx - 1, cy - 2, "!", "_cinto")

def coraza_oro(capa=True):
    """la coraza dorada de músculos (el faldón de tiras va aparte, por encima de las piernas: tiras)"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 3, ny), (nx - 2, ny), (nx - 5, ny + 4)], "!", "torso",
               lambda x, y: "!" if x < (cx + nx) / 2 - 1 else ("?" if x < (cx + nx) / 2 + 2 else "("))
        c.linea((nx + 1, ny + 2), (nx + 1, ny + 6), "(", "_musculo"); c.linea((nx - 2, ny + 5), (nx + 3, ny + 5), "(", "_musculo")
    return t

def gladio(c, mano, ang, L=6, pieza="arma"):
    """el gladio: hoja corta y ancha con su punta, la guarda y el pomo de bronce"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for k in range(1, L + 1):
        c.pon(mano[0] + ux * (k + 1), mano[1] + uy * (k + 1), "H" if k < L else "S", pieza)
        if k < L - 1: c.pon(mano[0] + ux * (k + 1) + vx, mano[1] + uy * (k + 1) + vy, "S", pieza)
    c.pon(mano[0] + ux + vx, mano[1] + uy + vy, "!", pieza); c.pon(mano[0] + ux - vx, mano[1] + uy - vy, "!", pieza)
    c.pon(mano[0] - ux, mano[1] - uy, "?", pieza)

def scutum(c, x, y, alto=13, pieza="escudo"):
    """el escudo rectangular de la legión visto de lado: alto, algo curvado, rojo con el borde de bronce y el umbo"""
    for j in range(alto):
        curva = 1 if j in (0, 1, alto - 2, alto - 1) else 0
        for i in range(curva, 4 + curva):
            k = "!" if j in (0, alto - 1) else ("&" if i == 3 + curva else "%")
            if i == curva and j not in (0, alto - 1): k = "?"
            c.pon(x + i, y + j, k, pieza)
    c.pon(x + 4, y + alto // 2, "!", pieza); c.pon(x + 4, y + alto // 2 - 1, "?", pieza); c.pon(x + 5, y + alto // 2, "?", pieza)   # el umbo
    for j in range(2, alto - 2, 4): c.pon(x + 1, y + j, "!", "_rayo")

def escudo_cuero(c, cx, cy, rx=3, ry=6):
    """el escudo redondo del auxiliar, de cuero y madera, visto casi de canto, con el umbo de hierro"""
    for yy in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for xx in range(int(cx - rx) - 1, int(cx + rx) + 2):
            d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
            if d <= 1: c.pon(xx, yy, "}" if d > 0.6 else ("{" if xx < cx else "}"), "escudo")
    c.pon(cx + 1, cy, "]", "escudo"); c.pon(cx + 1, cy - 1, "[", "escudo")
    c.linea((cx, cy - ry + 1), (cx, cy + ry - 1), "%", "_franja")

def hasta(c, mano_t, mano_d, atras=12, delante=6, pieza="arma"):
    """lanza de legión: el asta de madera y la hoja de hierro"""
    a = angulo(mano_t, mano_d); ux, uy = math.cos(a), math.sin(a)
    culo = (mano_t[0] - ux * atras, mano_t[1] - uy * atras); punta = (mano_d[0] + ux * delante, mano_d[1] + uy * delante)
    asta(c, culo, punta, pieza=pieza); punta_acero(c, punta, a, 4, pieza)
    return (punta[0] + ux * 4, punta[1] + uy * 4), a

# --------------------------------------------------------------------------------------------- Legionario
def legionario():
    """Legionario: gálea de bronce, túnica roja y láminas grises; el escudo rectangular rojo delante y el gladio. Avanza
    tras el escudo y da la estocada corta por debajo de él."""
    ANG = {"idle": 1.25, "w1": 1.2, "w2": 1.3, "a0": 0.2, "a1": 0.25, "a2": 0.0}
    def arma(c, p, f, mt, md):
        # el modo de la legión: agazapado tras el escudo, lo estampa contra el enemigo y apuñala por debajo
        gladio(c, mt, ANG[f])
        tip = (mt[0] + math.cos(ANG[f]) * 8, mt[1] + math.sin(ANG[f]) * 8)
        if f == "a2": EF.velocidad(c, (tip[0] - 2, tip[1]), 0, 7); EF.impacto(c, tip[0] + 1, tip[1], 4)
    def encima(c, p, f):
        nx, ny = p["cuello"]; ade = {"a1": 4, "a2": 1, "a0": -1}.get(f, 0)
        scutum(c, nx + 5 + ade, ny + 3)
        if f == "a1": EF.velocidad(c, (nx + 6 + ade, ny + 6), 0, 6, 3); EF.impacto(c, nx + 11 + ade, ny + 8, 4)
    return a_pie({"ojo": OJO, "flex": (-1, 1), "pierna": ("$", ")"), "brazo": ("$", ")"), "cabeza": GALEA, "ancla": (-5, -11), "bota": "}}}",
                  "torso": lamina(), "faldon": falda_roja, "arma": arma, "arma_detras": True, "arma_delante_en": ("a1", "a2"), "encima": encima,
                  "poses": CUERPO_ESTOCADA, "puno": ")",
                  "manos": {"idle": ((18, 26), (27, 24)), "w1": ((19, 27), (28, 25)), "w2": ((18, 26), (27, 24)),
                            "a0": ((15, 25), (25, 24)), "a1": ((17, 26), (31, 24)), "a2": ((30, 26), (31, 24))}})

# --------------------------------------------------------------------------------------------- Triario
def triario():
    """Triario: el veterano de la tercera línea; casco plateado con plumas negras, láminas y escudo rojo; la lanza larga
    bajo el brazo, por encima del escudo, y la estocada a fondo."""
    # los triarios pelean rodilla en tierra: el escudo plantado en el suelo y la lanza afirmada hacia arriba
    ANG = {"idle": -0.15, "w1": -0.15, "w2": -0.15, "a0": -0.45, "a1": -0.3, "a2": -0.28}
    def arma(c, p, f, mt, md):
        a = ANG[f]; tip, a = hasta(c, mt, (mt[0] + math.cos(a) * 6, mt[1] + math.sin(a) * 6), atras=10, delante=8)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
    def encima(c, p, f):
        nx, ny = p["cuello"]; ade = {"a1": 1, "a2": 2, "a0": 0}.get(f, 0)
        scutum(c, nx + 5 + ade, ny + (6 if f in ("a0", "a1", "a2") else 4), 12)
    RODILLA = dict(cadera=(20, 31), cuello=(22, 21), rodilla_t=(15, 36), pie_t=(10, 37), rodilla_d=(26, 32), pie_d=(27, 37))
    POS = dict(CUERPO_ESTOCADA); POS.update({"a0": RODILLA, "a1": dict(RODILLA, cuello=(24, 21)), "a2": dict(RODILLA, cuello=(25, 21), cadera=(21, 31))})
    return a_pie({"ojo": OJO, "flex": (-1, 1), "pierna": ("$", ")"), "brazo": ("$", ")"), "cabeza": YELMO_TRIARIO, "ancla": (-5, -11), "bota": "}}}",
                  "torso": lamina(), "faldon": falda_roja, "arma": arma, "arma_encima": True, "encima": encima, "poses": POS, "puno": ")",
                  "manos": {"idle": ((22, 21), (27, 25)), "w1": ((22, 22), (28, 26)), "w2": ((21, 21), (27, 25)),
                            "a0": ((19, 27), (27, 28)), "a1": ((24, 25), (30, 28)), "a2": ((26, 25), (31, 28))}})

# --------------------------------------------------------------------------------------------- Pretoriano
def pretoriano():
    """Pretoriano: la guardia; coraza dorada de músculos, cresta y capa moradas; la lanza a dos manos. Tropa pesada: pisa
    firme y da la estocada con todo el peso."""
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]; ond = {"w1": -1, "w2": 1, "a1": -2, "a2": -2}.get(f, 0)
        c.poli([(nx - 2, ny + 1), (nx - 6, ny + 3), (cx - 7 + ond, cy + 1), (cx - 2, cy), (cx, cy - 3)], "<", "capa", lambda x, y: "<" if x < cx - 4 else ">")
    def arma(c, p, f, mt, md):
        # la guardia no pincha: alza el asta en vertical, la descarga de arriba abajo como un mazazo y revienta el suelo
        tip, a = hasta(c, mt, md, atras=6, delante=6)
        if f == "a1": EF.media_luna(c, md, 8, a - 0.7, a + 0.15, 3, cols=EF.ORO)
        if f == "a2":
            EF.impacto(c, tip[0], tip[1], 6)
            for (dx, s_) in ((-4, 3), (3, 4), (8, 5)): EF.humo(c, (tip[0] + dx, tip[1] + 1), 2.5, semilla=s_, cols=((206, 194, 170), (160, 148, 124), (110, 100, 84)), fuerza=180)
    POS = dict(CUERPO_GOLPE)
    return a_pie({"ojo": OJO, "flex": (-1, 1), "pierna": ("$", ")"), "brazo": ("!", "?"), "cabeza": YELMO_PRETORIANO, "ancla": (-4, -12), "bota": "}}}}",
                  "lienzo": (44, 44), "desplaza": (2, 5), "escala": 1.2, "grueso": 1,
                  "torso": coraza_oro(), "faldon": tiras, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": ")",
                  "manos": {"idle": ((25, 28), (26, 20)), "w1": ((25, 29), (26, 21)), "w2": ((25, 28), (26, 20)),
                            "a0": ((25, 26), (27, 15)), "a1": ((25, 24), (30, 18)), "a2": ((25, 25), (31, 29))}})

# --------------------------------------------------------------------------------------------- Delator de la Corte
def delator():
    """Delator de la Corte: capucha gris y la cara en sombra; la tablilla de cera en una mano y el puñal en la otra. Se
    escurre; amaga y apuñala, y la hoja deja estela."""
    AG = dict(cadera=(19, 28), cuello=(22, 19), rodilla_t=(15, 32), pie_t=(12, 37), rodilla_d=(24, 31), pie_d=(27, 37))
    POS = {"idle": AG, "w1": dict(AG, rodilla_d=(25, 32), pie_d=(29, 37), rodilla_t=(15, 33), pie_t=(11, 36)),
           "w2": dict(AG, rodilla_t=(21, 32), pie_t=(23, 37), rodilla_d=(20, 33), pie_d=(16, 36)),
           "a0": dict(cadera=(18, 29), cuello=(19, 20), rodilla_t=(14, 33), pie_t=(11, 37), rodilla_d=(23, 32), pie_d=(25, 37)),
           "a1": dict(cadera=(22, 27), cuello=(26, 19), rodilla_t=(16, 31), pie_t=(11, 35), rodilla_d=(27, 30), pie_d=(31, 35)),
           "a2": dict(cadera=(23, 28), cuello=(26, 20), rodilla_t=(17, 32), pie_t=(12, 37), rodilla_d=(28, 31), pie_d=(32, 37))}
    def arma(c, p, f, mt, md):
        a = {"a0": -0.4, "a1": -0.05, "a2": 0.05}.get(f, 0.9); ux, uy = math.cos(a), math.sin(a)
        for k in range(1, 6): c.pon(md[0] + 1 + ux * k, md[1] + uy * k, "H" if k < 5 else "S", "arma")
        c.pon(md[0] + 1, md[1] - 1, "=", "arma")
        if f == "a1": EF.media_luna(c, md, 7, -1.2, -0.1, 2.5)
        if f == "a2": EF.impacto(c, md[0] + 7, md[1], 3)
    def capa(c, p, f):                                        # la tablilla de cera en la mano de atrás
        m = POS_M[f][0]; c.rejilla(m[0] - 2, m[1] - 3, ["kkk", "k{k", "k{k", "kkk"], "tablilla")
    POS_M = {"idle": ((18, 27), (25, 26)), "w1": ((19, 27), (26, 26)), "w2": ((18, 26), (25, 25)),
             "a0": ((15, 27), (20, 25)), "a1": ((21, 25), (32, 22)), "a2": ((22, 25), (33, 23))}
    return a_pie({"ojo": OJO, "flex": (-1, 1), "pierna": ("~", "^"), "brazo": ("~", "^"), "cabeza": CAPUCHA_DELATOR, "ancla": (-5, -10), "bota": "===",
                  "torso": torso_simple("~", "^", cinto=False, ancho=4), "capa": capa, "arma": arma, "poses": POS, "puno": "$",
                  "brazo_t_tras_pierna": True, "manos": POS_M})

# --------------------------------------------------------------------------------------------- Auxiliar de provincias
def auxiliar():
    """Auxiliar de provincias: casco de cuero, el embozo rojo, el escudo redondo y las jabalinas. Arma el brazo atrás por
    encima del hombro, lanza y la jabalina se va."""
    def arma(c, p, f, mt, md):
        if f == "a2":
            EF.jabalina(c, 46, p["cuello"][1] - 2, -0.1, largo=12)                   # ya va volando
            return
        ang = {"a0": -0.25, "a1": -0.15}.get(f, -2.2)          # al paso, inclinada hacia atrás, por detrás de la cabeza
        ux, uy = math.cos(ang), math.sin(ang)
        culo = (mt[0] - ux * 8, mt[1] - uy * 8); punta = (mt[0] + ux * 9, mt[1] + uy * 9)
        asta(c, culo, punta); punta_acero(c, punta, ang, 3)
        if f == "a1": EF.velocidad(c, (punta[0] + 2, punta[1]), ang, 6)
    def encima(c, p, f):
        nx, ny = p["cuello"]; ade = {"a1": 2, "a2": 1, "a0": -1}.get(f, 0)
        escudo_cuero(c, nx + 6 + ade, ny + 11)
    POS = dict(CUERPO_GOLPE); POS["a0"] = dict(CUERPO_GOLPE["a0"], cuello=(17, 17))
    return a_pie({"ojo": OJO, "flex": {f: ((1 if f in ("a0", "a1", "a2") else -1), 1) for f in FOTOS}, "pierna": ("{", "}"), "brazo": ("$", ")"), "cabeza": CASCO_AUXILIAR, "ancla": (-5, -9), "bota": "}}}",
                  "torso": torso_simple("{", "}"), "arma": arma, "arma_detras": True, "arma_delante_en": ("a0", "a1", "a2"), "encima": encima, "poses": POS, "puno": ")",
                  "manos": {"idle": ((18, 26), (27, 24)), "w1": ((19, 27), (28, 25)), "w2": ((18, 26), (27, 24)),
                            "a0": ((13, 8), (24, 24)), "a1": ((27, 7), (29, 25)), "a2": ((28, 20), (30, 25))}})

# --------------------------------------------------------------------------------------------- Pirotecnista del Yunque
def pirotecnista():
    """Pirotecnista del Yunque: capucha parda con la cara en sombra, túnica roja; la lanza de fuego, una antorcha de
    pólvora en un asta. Alza la llama atrás, la echa adelante y suelta una bola de fuego que estalla en área."""
    def arma(c, p, f, mt, md):
        ang = {"a0": -1.45, "a1": -0.5, "a2": -0.3}.get(f, -1.15)
        ux, uy = math.cos(ang), math.sin(ang)
        culo = (md[0] - ux * 4, md[1] - uy * 4); top = (md[0] + ux * 8, md[1] + uy * 8)
        asta(c, culo, top, "{", "}")
        c.pon(top[0], top[1], "?", "arma"); c.pon(top[0] + ux, top[1] + uy, "(", "arma")
        fuego = (top[0] + ux * 2, top[1] + uy * 2)
        EF.llamas(c, fuego, -math.pi / 2, 3 if f not in ("a0",) else 4, semilla={"w1": 2, "w2": 3}.get(f, 1))
        if f == "a1":
            EF.llamas(c, (fuego[0] + 1, fuego[1]), -0.15, 9, semilla=4); EF.brillo(c, fuego, 3, EF.FUEGO[0], 220)
        if f == "a2":                                                       # la bola de fuego revienta en área
            x, y = fuego[0] + 13, fuego[1] + 4
            EF.impacto(c, x, y, 6, cols=EF.FUEGO); EF.ondas(c, (x, y), (3, 5), 3.2, cols=EF.FUEGO)
            for (dx, dy, s_) in ((-3, 3, 5), (3, 4, 6), (0, -2, 7)): EF.humo(c, (x + dx, y + dy), 2.5, semilla=s_, fuerza=170)
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": (255, 176, 96), "flex": (-1, 1), "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": CAPUCHA_PIRO, "ancla": (-5, -11),
                  "torso": tunica("%", "&", "|"), "sin_piernas": True, "arma": arma, "arma_encima": True, "poses": POS, "puno": "$",
                  "manos": {"idle": ((18, 25), (26, 24)), "w1": ((19, 26), (26, 25)), "w2": ((18, 25), (25, 24)),
                            "a0": ((17, 24), (26, 16)), "a1": ((18, 23), (29, 20)), "a2": ((17, 23), (30, 21))}})

# --------------------------------------------------------------------------------------------- Condenado de la Ergástula
def condenado():
    """Condenado de la Ergástula: rapado, con cicatrices y un moratón, los harapos grises y el grillete en la muñeca; una
    espada vieja que no sabe usar. Anda encorvado; el tajo le sale torpe, desde arriba."""
    ANG = {"idle": -1.15, "w1": -1.1, "w2": -1.2, "a0": -1.7, "a1": -0.55, "a2": 0.75}
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in range(2, 12):                                   # la hoja ancha y mellada, de dos píxeles
            c.pon(md[0] + ux * k, md[1] + uy * k, "[" if k < 11 else "]", "arma")
            if k < 10: c.pon(md[0] + ux * k + vx, md[1] + uy * k + vy, "]" if k % 4 else ";", "arma")
        c.pon(md[0] + ux + vx, md[1] + uy + vy, "(", "arma"); c.pon(md[0] + ux - vx, md[1] + uy - vy, "(", "arma")   # la cruz
        c.pon(md[0] - ux, md[1] - uy, "}", "arma")
        if f == "a1": EF.media_luna(c, md, 9, a - 1.2, a, 3)
        if f == "a2": EF.impacto(c, md[0] + ux * 9, md[1] + uy * 9, 4)
    def encima(c, p, f):
        m = MANOS[f][1]; c.pon(m[0] - 1, m[1] + 1, "]", "_grillete"); c.pon(m[0] - 2, m[1] + 1, ";", "_grillete")
    # encogido, la espada en vertical delante del pecho y agarrada con las dos manos, por delante de la cara (su retrato)
    MANOS = {"idle": ((24, 29), (26, 28)), "w1": ((25, 30), (27, 29)), "w2": ((24, 29), (26, 28)),
             "a0": ((27, 17), (28, 16)), "a1": ((28, 21), (29, 20)), "a2": ((28, 27), (29, 26))}
    ENCOGIDO = dict(cadera=(20, 28), cuello=(22, 19), rodilla_t=(17, 32), pie_t=(15, 37), rodilla_d=(24, 32), pie_d=(25, 37))
    POS = dict(CUERPO_GOLPE); POS["idle"] = ENCOGIDO
    POS["w1"] = dict(POS["w1"], cuello=(22, 19)); POS["w2"] = dict(POS["w2"], cuello=(22, 19))
    def harapos(c, p):
        """la túnica larga y rota de preso, hasta medio muslo, con el bajo deshilachado; por encima de las dos piernas"""
        cx, cy = p["cadera"]
        bajo = [(cx + 5, cy + 2), (cx + 3, cy + 4), (cx + 1, cy + 3), (cx - 1, cy + 4), (cx - 3, cy + 3), (cx - 5, cy + 4), (cx - 6, cy + 2)]
        c.poli([(cx - 6, cy - 2), (cx + 4, cy - 3)] + bajo, "-", "faldon", lambda x, y: "=" if y >= cy + 3 else ("-" if x < cx else "_"))
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), "{", "_cuerda")
    return a_pie({"ojo": OJO, "flex": (-1, 1), "pierna": ("_", "="), "brazo": ("-", "_"), "cabeza": CABEZA_CONDENADO, "ancla": (-5, -10), "bota": "))",
                  "torso": torso_simple("-", "_", cinto=False), "faldon": harapos, "arma": arma, "arma_encima": True, "encima": encima, "poses": POS, "puno": "$", "manos": MANOS})

# --------------------------------------------------------------------------------------------- Eco del Imperio
def eco_imperio():
    """Eco del Imperio: una figura de luz de capucha blanca, la cara vacía con dos ojos; flota y deja jirones. Alza la
    mano y suelta un haz de luz que estalla en área."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-1, 0), "a1": (1, 0), "a2": (1, 0)}
    MANO = {"idle": (28, 25), "w1": (28, 24), "w2": (28, 26), "a0": (25, 18), "a1": (31, 21), "a2": (31, 21)}
    for f in FOTOS:
        _AHORA[0] = "eco"; dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, (255, 240, 192), EQ); c.fuerte = ("brazo",)
        cola = {"w1": 2, "w2": -1, "a1": 2, "a2": 3}.get(f, 0)
        c.poli([d(16, 19), d(25, 19), d(28, 25), d(27, 31), d(22, 34), d(16, 36), d(8 - cola, 33), d(12, 28), d(13, 23)], "*", "tunica",
               lambda x, y: "*" if x < 21 + dx and y < 30 + dy else "+")
        for (x, y) in [(9 - cola, 34), (6 - cola, 33), (12, 36), (4 - cola, 32)]: c.pon(*d(x, y), "+", "tunica")
        c.linea(d(15, 27), d(24, 27), "g", "_firma")
        c.tramo(d(18, 21), d(15, 25), 3, "*", "+", "brazo_t")
        c.rejilla(16 + dx, 9 + dy, CAPUCHA_ECO, "cabeza")
        mx, my = MANO[f]
        brazo(c, d(23, 21), ik(d(23, 21), (mx, my), 4, 4, 1), (mx, my), "*", "+", "brazo_d", "*")
        palma = (mx + 2, my - 1)
        if f in ("idle", "w1", "w2"): EF.fx(c, palma[0], palma[1], EF.ORO[0], 150)
        if f == "a0": EF.brillo(c, palma, 3, EF.LUZ[0], 220)
        if f == "a1": EF.brillo(c, palma, 3.5, EF.LUZ[0], 255); EF.haz(c, palma, 10, 0.05)
        if f == "a2":
            EF.haz(c, palma, 14, 0.05); x, y = palma[0] + 15, palma[1] + 1
            EF.impacto(c, x, y, 5, cols=EF.LUZ); EF.ondas(c, (x, y), (3, 5), 3.2, cols=EF.LUZ)
        for (x, y) in ((11, 14), (30, 12), (9, 22), (31, 30)):
            if (x + y + {"w1": 1, "w2": 2}.get(f, 0)) % 3: EF.fx(c, x + dx, y + dy, EF.LUZ[1], 170)          # motas de luz
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Escorpión de la legión
def escorpion():
    """Escorpión de la legión: la ballesta de torsión sobre su trípode. Delante, el marco de bronce con los dos haces de
    cuerda retorcida de los que salen los brazos hacia atrás; detrás, la caja larga y estrecha por la que corre el virote
    y la cuerda; el legionario, rodilla en tierra al final de la caja, con la mano en el gatillo. Tensa, suelta y el
    virote pesado sale volando."""
    fotos = {}
    for f in FOTOS:
        _AHORA[0] = "escorpion"
        c = Lienzo(48, 40, OJO, EQ); c.fuerte = ("maquina", "brazo")
        tira = {"a0": 6, "idle": 4, "w1": 4, "w2": 4}.get(f, 0)          # cuánto está tensada la cuerda (hacia atrás)
        sac = {"a1": -1}.get(f, 0)                                        # el retroceso al soltar
        mv = {"w1": 1, "w2": -1}.get(f, 0)
        # el servidor, rodilla en tierra detrás de la caja
        hx, hy = 12 + mv, 30
        c.tramo((hx, hy), (hx - 3, 36), 4, "$", ")", "pierna_t"); c.tramo((hx - 3, 36), (hx - 8, 37), 3, "$", ")", "pierna_t")
        c.rejilla(hx - 10, 37, ["}}}"], "pierna_t")
        c.poli([(hx - 4, hy), (hx + 3, hy), (hx + 5, hy - 8), (hx - 1, hy - 10), (hx - 5, hy - 6)], "[", "torso", lambda x, y: ";" if (y - hy) % 3 == 0 else "[")
        c.tramo((hx + 1, hy), (hx + 5, 32), 4, "$", ")", "pierna_d"); c.tramo((hx + 5, 32), (hx + 5, 37), 3, "$", ")", "pierna_d")
        c.rejilla(hx + 4, 37, ["}}}"], "pierna_d")
        c.rejilla(hx - 3, hy - 19, GALEA, "cabeza")
        # el trípode
        bx, by = 25 + sac, 24
        for (x2, y2) in ((bx - 7, 37), (bx, 37), (bx + 6, 37)): c.linea((bx, by + 1), (x2, y2), "}", "maquina"); c.pon(x2, y2, "(", "maquina")
        # la caja larga y estrecha (de madera, con el canal del virote) que va de atrás adelante
        c.poli([(bx - 13, by - 1), (bx + 6, by - 1), (bx + 6, by + 1), (bx - 13, by + 1)], "{", "maquina", lambda x, y: "{" if y < by + 1 else "}")
        # el marco delantero de bronce con los dos haces de cuerda retorcida (los muelles), por encima y por debajo de la caja
        fx_ = bx + 3
        c.poli([(fx_, by - 7), (fx_ + 3, by - 7), (fx_ + 3, by + 6), (fx_, by + 6)], "?", "maquina", lambda x, y: "!" if x == fx_ else "(")
        for yy in list(range(by - 6, by - 2)) + list(range(by + 2, by + 6)): c.pon(fx_ + 1, yy, "-" if yy % 2 else "_", "maquina")
        # los brazos: salen de los haces y se abren hacia atrás; la cuerda va de punta a punta pasando por la nuez
        nuez = (bx - 3 - tira, by - 1)
        for s_ in (-1, 1):
            base = (fx_ + 1, by + s_ * 4); punta = (fx_ - 4, by + s_ * 9)
            c.linea(base, punta, "}", "maquina"); c.pon(punta[0], punta[1], "!", "maquina")
            c.linea(punta, nuez, "e", "_cuerda")
        if f in ("idle", "w1", "w2", "a0"):
            c.linea((nuez[0], by - 2), (fx_ + 7, by - 2), "W", "_virote"); c.pon(fx_ + 8, by - 2, "H", "_virote"); c.pon(fx_ + 7, by - 3, "S", "_virote")
        # la mano en el gatillo, al final de la caja
        brazo(c, (hx + 2, hy - 6), ik((hx + 2, hy - 6), (bx - 11, by + 1), 4, 4, -1), (bx - 11, by + 1), "$", ")", "brazo_d", ")")
        if f == "a0": c.linea((bx - 11, by + 1), (bx - 12, by + 3), "]", "_gatillo")
        if f == "a1": EF.virote(c, fx_ + 18, by - 2, 0, pesado=True)
        if f == "a2": EF.impacto(c, fx_ + 21, by - 2, 4)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Medicus de la legión
def medicus():
    """Medicus de la legión: gálea, la cara vendada, túnica roja y la bandolera de vendas; las pinzas en la mano. Es
    sanador y no ataca: alza las pinzas y las vendas, y suben motas verdes hacia los suyos."""
    def arma(c, p, f, mt, md):
        c.linea((md[0] + 1, md[1] - 1), (md[0] + 3, md[1] - 4), "[", "arma"); c.linea((md[0] + 2, md[1] - 1), (md[0] + 4, md[1] - 3), "]", "arma")
        if f in ("a1", "a2"):
            puntos = [(4, -6), (7, -3), (2, -10), (9, -8), (6, -12)][: 3 if f == "a1" else 5]
            for (dx, dy) in puntos:
                EF.fx(c, md[0] + dx, md[1] + dy, EF.VERDE[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, md[0] + dx + ex, md[1] + dy + ey, EF.VERDE[1], 160)
        if f == "a0": EF.brillo(c, (md[0] + 3, md[1] - 5), 2.5, EF.VERDE[0], 170)
    def encima(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]
        c.linea((nx + 3, ny + 1), (cx - 3, cy - 2), "[", "_bandolera")
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": zancada("d"), "w2": zancada("t")}
    return a_pie({"ojo": OJO, "flex": (-1, 1), "pierna": ("$", ")"), "brazo": ("%", "&"), "cabeza": YELMO_MEDICUS, "ancla": (-3, -9), "bota": "}}}",
                  "torso": torso_simple("%", "&", cinto=False), "faldon": falda_roja, "arma": arma, "encima": encima, "poses": POS, "puno": ")",
                  "manos": {"idle": ((18, 25), (26, 24)), "w1": ((19, 26), (27, 25)), "w2": ((18, 25), (26, 24)),
                            "a0": ((17, 24), (27, 16)), "a1": ((18, 23), (30, 19)), "a2": ((17, 23), (30, 21))}})

# --------------------------------------------------------------------------------------------- Legado del Emperador
def legado():
    """Legado del Emperador: la corona de laurel, coraza dorada y capa morada; el cetro rematado en el águila de oro.
    Camina solemne; alza el cetro y lo descarga, y el golpe suelta un destello dorado."""
    ANG = {"idle": -1.3, "w1": -1.25, "w2": -1.35, "a0": -1.65, "a1": -0.6, "a2": 0.4}
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]; ond = {"w1": -1, "w2": 1, "a1": -2, "a2": -2}.get(f, 0)
        c.poli([(nx - 2, ny + 1), (nx - 6, ny + 3), (cx - 7 + ond, cy + 1), (cx - 2, cy), (cx, cy - 3)], "<", "capa", lambda x, y: "<" if x < cx - 4 else ">")
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a)
        culo = (md[0] - ux * 4, md[1] - uy * 4); top = (md[0] + ux * 9, md[1] + uy * 9)
        c.linea(culo, top, "g", "arma"); c.linea((culo[0] + 0.6, culo[1] + 0.6), (top[0] + 0.6, top[1] + 0.6), "j", "arma")
        tx, ty = top[0] + ux, top[1] + uy                                # el águila: las alas abiertas
        for (ex, ey) in ((0, 0), (-1, -1), (1, -1), (-2, -1), (2, -1), (0, -1)): c.pon(tx + ex, ty + ey, "g", "arma")
        if f == "a1": EF.media_luna(c, md, 10, a - 1.2, a, 3, cols=EF.ORO)
        if f == "a2": EF.impacto(c, tx + 1, ty, 5, cols=EF.ORO); EF.ondas(c, (tx + 1, ty), (3,), 2.5, cols=EF.ORO)
    return a_pie({"ojo": OJO, "flex": (-1, 1), "pierna": ("$", ")"), "brazo": ("!", "?"), "cabeza": LAUREL_LEGADO, "ancla": (-4, -9), "bota": "}}}",
                  "torso": coraza_oro(), "faldon": tiras, "capa": capa, "arma": arma, "poses": CUERPO_GOLPE, "puno": ")",
                  "manos": {"idle": ((18, 26), (27, 23)), "w1": ((19, 27), (28, 24)), "w2": ((18, 26), (27, 23)),
                            "a0": ((17, 25), (25, 13)), "a1": ((18, 25), (28, 17)), "a2": ((19, 26), (30, 23))}})

# --------------------------------------------------------------------------------------------- montados
def equite():
    """Équite: el caballo estándar (el castaño de las demás facciones) con la manta del bando; el jinete de gálea con
    la cresta roja y la cota de malla, y la lanza. Galopa con la lanza alta; para atacar la baja y la clava."""
    fotos = {}
    LANZA = {"idle": (-0.85, (32, 16)), "w1": (-0.8, (32, 16)), "w2": (-0.82, (32, 15)), "a0": (-1.15, (31, 14)), "a1": (-0.1, (33, 17)), "a2": (-0.05, (35, 17))}
    for f in FOTOS:
        _AHORA[0] = "jinete"
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("lanza", "brazo", "mano")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "4", "5", "5", "e", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(22, 20), (32, 20), (33, 26), (21, 26)]), "T", "manta", lambda x, y: "T" if y < 24 + dy else "t")
        ade = 1 if f in ("a1", "a2") else 0
        c.tramo((27, 21 + dy), (30, 26 + dy), 3, "$", ")", "pierna_j"); c.tramo((30, 26 + dy), (29, 30 + dy), 2, "$", ")", "pierna_j")
        c.poli(g([(24 + ade, 11), (30 + ade, 11), (31 + ade, 17), (29, 22), (24, 22), (23 + ade, 16)]), "]", "jinete",
               lambda x, y: ";" if (x + y) % 2 == 0 else ("[" if x < 27 + ade else "]"))
        c.poli(g([(23 + ade, 5), (18 + ade, 3), (15 + ade, 5), (19 + ade, 6), (23 + ade, 7)]), "%", "cresta", lambda x, y: "%" if y < 5 + dy else "&")
        c.rejilla(22 + ade, 2 + dy, GALEA, "cabeza")
        ang, mano = LANZA[f]; mano = (mano[0] + ade, mano[1] + dy); ux, uy = math.cos(ang), math.sin(ang)
        culo = (mano[0] - ux * 10, mano[1] - uy * 10); punta = (mano[0] + ux * 16, mano[1] + uy * 16)
        asta(c, culo, punta, pieza="lanza"); punta_acero(c, punta, ang, 4, "lanza")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 12)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5)
        brazo(c, (28 + ade, 13 + dy), ik((28 + ade, 13 + dy), mano, 3.5, 3.5, 1), mano, "$", ")", "brazo_d", ")")
        fotos[f] = c.imagen()
    return fotos

MASCARA_CATAFRACTO = ["..kkkk..",
                      ".k!??(k.",
                      "k!??(((k",
                      "k[[[]];k",
                      "k[k[ok;k",
                      "k[[[]];k",
                      "k[[k];;k",
                      ".k[[];k."]

def testera_acero(c, f, dy, cb=0):
    """la testera del caballo bardado, que se lea como un casco: una pieza de acero que tapa todo el frente de la cara,
    de la frente a encima del hocico (el morro y la quijada quedan pardos), con su borde negro marcado contra la mejilla,
    el filo claro arriba, la sombra hacia el morro, la cazoleta oscura alrededor del ojo, dos remaches y un pincho corto
    en la frente; detrás, la crinera de escamas por el cuello"""
    s_ = -2 if TRANCO[f] == "encabritado" else 0
    oy = dy + s_ + cb
    cabeza = {q for q, v in c.px.items() if v[1] == "cabeza_c"}
    # la línea de abajo de la pieza: de debajo de la oreja hasta encima del hollar
    corte = lambda x: 15.5 + (x - 43) * 0.36 + oy
    placa = {(x, y) for (x, y) in cabeza if y <= corte(x) and x <= 52}
    for (x, y) in placa:
        k = "]" if x < 49 else ";"
        if (x, y - 1) not in cabeza: k = "["                                  # el filo de arriba
        if (x, y + 1) in cabeza and (x, y + 1) not in placa: k = "k"          # el borde contra la mejilla
        if (x + 1, y) in cabeza and (x + 1, y) not in placa and x >= 50: k = "k"   # y contra el morro
        c.pon(x, y, k, "testera")
    ex, ey = 47, 15 + oy                                                        # la cazoleta del ojo, con el ojo dentro
    for (ax, ay) in ((-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (0, 1), (-1, 1), (1, 1)):
        if (ex + ax, ey + ay) in placa: c.pon(ex + ax, ey + ay, ";", "testera")
    c.pon(ex, ey, "f", "testera")
    for (rx, ry) in ((50, 16), (45, 13)):                                       # remaches
        if (rx, ry + oy) in placa: c.pon(rx, ry + oy, "[", "testera")
    c.pon(45, 11 + oy, "[", "pincho"); c.pon(46, 10 + oy, "[", "pincho"); c.pon(46, 11 + oy, "]", "pincho")
    for k, (px, py) in enumerate(((41, 14), (40, 16), (38, 18), (37, 20))):
        c.pon(px, py + dy + s_, "!" if k % 2 == 0 else "?", "crinera"); c.pon(px + 1, py + dy + s_, "?", "crinera"); c.pon(px, py + 1 + dy + s_, "(", "crinera")

def catafracto():
    """Catafracto: el caballo bardado de escamas de bronce con la testera de acero; el jinete con la máscara de metal,
    la cota de escamas y la lanza larga; detrás, el estandarte del dragón rojo al viento. Carga pesado en ristre."""
    fotos = {}
    LANZA = {"idle": (-0.95, (31, 17)), "w1": (-0.85, (31, 17)), "w2": (-0.9, (31, 16)), "a0": (-1.25, (30, 15)), "a1": (-0.06, (33, 18)), "a2": (-0.03, (35, 18))}
    for f in FOTOS:
        _AHORA[0] = "catafracto"
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("lanza", "brazo", "mano")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        # el estandarte del dragón, detrás de todo: el asta a la espalda y la manga roja que ondea
        ond = {"w1": 1, "w2": -1, "a1": 2, "a2": 2}.get(f, 0)
        c.linea((21, 22 + dy), (19, 1 + dy), "}", "estandarte")
        c.poli([(19, 2 + dy), (12 - ond, 1 + dy), (6 - ond, 3 + dy + ond), (11 - ond, 6 + dy), (19, 6 + dy)], "%", "estandarte",
               lambda x, y: "&" if (x + y) % 4 == 0 else ("%" if y < 4 + dy else "&"))
        c.rejilla(18, 1 + dy, ["k!k", "!?!", "k!k"], "estandarte")
        cb = 1 if f in ("a1", "a2") else 0
        caballo(c, f, "4", "5", "5", "e", dy=dy, cabeza_baja=cb)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        testera_acero(c, f, dy, cb)
        c.poli(g([(14, 20), (39, 19), (42, 26), (41, 35), (36, 34), (31, 36), (26, 34), (21, 36), (16, 34), (12, 35), (11, 26)]), "?", "barda",
               lambda x, y: ("!" if (x // 2 + y // 2) % 2 == 0 else "?") if y < 33 + dy else "(")
        ade = 2 if f in ("a1", "a2") else 0
        c.tramo((26, 21 + dy), (29, 27 + dy), 3, "?", "(", "pierna_j"); c.tramo((29, 27 + dy), (28, 31 + dy), 2, "?", "(", "pierna_j")
        c.poli(g([(23 + ade, 11), (30 + ade, 11), (31 + ade, 17), (29, 22), (24, 22), (22 + ade, 16)]), "?", "jinete",
               lambda x, y: "!" if (x + y) % 3 == 0 else ("?" if x < 27 + ade else "("))
        c.rejilla(23 + ade, 4 + dy, MASCARA_CATAFRACTO, "cabeza")
        ang, mano = LANZA[f]; mano = (mano[0] + ade, mano[1] + dy); ux, uy = math.cos(ang), math.sin(ang)
        culo = (mano[0] - ux * 12, mano[1] - uy * 12); punta = (mano[0] + ux * 22, mano[1] + uy * 22)
        asta(c, culo, punta, pieza="lanza"); punta_acero(c, punta, ang, 4, "lanza")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 14, 3)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 6)
        brazo(c, (28 + ade, 14 + dy), ik((28 + ade, 14 + dy), mano, 3.5, 3.5, 1), mano, "?", "(", "brazo_d", "(")
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Legionario", legionario), ("piquero", "Triario", triario), ("paladin", "Pretoriano", pretoriano),
          ("picaro", "Delator de la Corte", delator), ("cazador", "Auxiliar de provincias", auxiliar),
          ("arcanista", "Pirotecnista del Yunque", pirotecnista), ("condenado", "Condenado de la Ergástula", condenado),
          ("eco", "Eco del Imperio", eco_imperio), ("escorpion", "Escorpión de la legión", escorpion),
          ("medicus", "Medicus de la legión", medicus), ("lider", "Legado del Emperador", con_habilidad(legado, FAC)),
          ("jinete", "Équite", equite), ("catafracto", "Catafracto", catafracto)]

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
