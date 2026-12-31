"""La Academia Arcana de Dolbred en el tablero: seis fotogramas por tropa (ocho las que vuelan), con tablero_anim.py.
Como en los retratos retocados por el usuario: acero gris oscuro con filetes de bronce, túnicas violeta, caras en sombra
con los ojos violeta, el verde del alquimista, el gólem de piedra con runas, el gato alado y la mantícora parda.

Reglas de pose (las mismas que se fijaron con los brutos de Okran): el arma nunca pisa la cabeza, las manos agarran el
arma por donde toca y los puños van encima del mango; cada pieza tiene su capa fija (pierna de atrás, brazo de atrás,
torso, pierna de delante, faldón, cabeza, arma, brazo de delante). Al generar, el revisor anota todo lo que pisa una
cabeza y dibuja hojas/dolbred_capas.png (cada pieza de un color).
Uso: python tablero_dolbred.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tablero_criaturas import cuerpo, cuatro_patas
import tropas_px
from tropas_px import PAL
import efectos as EF

FAC = "academia-arcana-de-dolbred"
OJO = (185, 140, 255)
PAL.update({"%": (96, 88, 150), "&": (66, 60, 112), "|": (42, 38, 76),               # túnica violeta
            "!": (128, 130, 140), "?": (96, 98, 108), "(": (66, 68, 78),             # acero gris oscuro
            "~": (185, 140, 255), "*": (230, 210, 255),                              # runas y luz violeta
            "$": (176, 136, 100), ")": (130, 98, 70),                                # piel
            "<": (206, 200, 214), ">": (150, 144, 162),                              # manos y máscara pálidas
            "{": (200, 194, 184), "}": (142, 136, 128),                              # barba gris
            "[": (84, 116, 66), "]": (56, 80, 46), ";": (34, 52, 30), "_": (130, 232, 176),   # verde del alquimista y la poción
            "1": (108, 104, 92), "2": (80, 76, 66), "3": (54, 52, 46),               # piedra del gólem
            "4": (112, 88, 70), "5": (82, 64, 52), "6": (54, 42, 34), "7": (110, 220, 214),    # gato pardo y sus ojos
            "8": (92, 82, 134), "9": (62, 54, 94),                                   # alas de murciélago
            "#": (204, 146, 76), "@": (152, 100, 52), ":": (102, 62, 32), "'": (124, 66, 40),  # mantícora: pelo, sombra, melena
            '"': (134, 82, 92), "`": (92, 56, 68),                                   # alas de la mantícora
            "0": (142, 136, 120),                                                    # la luz de la piedra
            "-": (190, 192, 200), "^": (140, 142, 150)})                             # el eco: luz gris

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

def puno_encima(c, m, col, pieza):
    """el puño que agarra un asta va encima de ella (los dedos la rodean)"""
    for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)): c.pon(m[0] + dx, m[1] + dy, col, pieza)

def fin(spec, q):
    """de coordenadas del muñeco a píxeles del lienzo (lo que hace a_pie con la escala y el desplazamiento)"""
    e = spec.get("escala", 1.0); d = spec.get("desplaza", (0, 0))
    return (round(20 + (q[0] - 20) * e) + d[0], round(37 + (q[1] - 37) * e) + d[1])

def con_agarre(spec, colp):
    """envuelve el arma de una tropa a dos manos: después del brazo de delante se repintan los dos puños encima del asta
    (el de atrás solo donde se veía, si el torso lo tapa sigue tapado)"""
    arma0 = spec["arma"]; vis = {}
    def arma(c, p, f, mt, md):
        vis[f] = [(mt[0] + dx, mt[1] + dy) for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)) if c.px.get((mt[0] + dx, mt[1] + dy), (0, ""))[1] == "mano_brazo_t"]
        arma0(c, p, f, mt, md)
    enc0 = spec.get("encima")
    def encima(c, p, f):
        md = fin(spec, spec["manos"][f][1])
        puno_encima(c, md, colp, "mano_brazo_d")
        for q in vis.get(f, []): c.pon(q[0], q[1], colp, "mano_brazo_t")
        if enc0: enc0(c, p, f)
    spec = dict(spec); spec["arma"] = arma; spec["encima"] = encima
    return spec

# --------------------------------------------------------------------------------------------- cabezas
YELMO_GUARDIAN = ["....kk....",
                  "...k!?k...",
                  "..k!!??k..",
                  ".k!!!G??k.",
                  ".k!!!G??k.",
                  "k!!!!G???k",
                  "kkffoGfokk",
                  "k!!!!G???k",
                  "k!(!(G(?(k",
                  ".k!!!G??k.",
                  "..kkkkkk.."]

SOMBRERO_CARTOGRAFO = ["...kkkkk....",
                       "..kLLLLlk...",
                       "..kLLLLllk..",
                       "kkkeeeeeekkk",
                       "kLLLLLLLLllk",
                       ".kkkkkkkkkk.",
                       "..kf$o$$ok..",
                       "..kLLLLLLk..",
                       "..kLlLlLLk..",
                       "...kkkkkk..."]

CAPUCHA_ADEPTO = ["......kk...",
                  ".....k%k...",
                  "....k%%k...",
                  "...k%%&k...",
                  "..k%%%&&k..",
                  ".k%%kkkk&k.",
                  ".k%kffffk&k",
                  ".k%kfofok&k",
                  ".k%kffffk&k",
                  "..k%kfffk&k",
                  "..k%%kkk&k.",
                  "...kkkkkk.."]

YELMO_ANIMADA = ["..kkkkkk..",
                 ".k!!!!??k.",
                 "k!!!!!!??k",
                 "k!!!!!!??k",
                 "kffoffoffk",
                 "k!!!!!!??k",
                 "k!(!(!(??k",
                 "k!!!!!!??k",
                 ".k!!!!??k.",
                 "..kkkkkk.."]

CAPUCHA_ILUSIONISTA = ["...kkkkk...",
                       "..k||||&k..",
                       ".k||||||&k.",
                       ".k|k<<<<k&k",
                       ".k|k<o<ok&k",
                       ".k|k<<<>k&k",
                       ".k|k<<>>k&k",
                       "..k|k>>k&k.",
                       "...kkkkkk.."]

SOMBRERO_ARCHIMAGO = ["........kk....",
                      ".......k%&k...",
                      "......k%%&k...",
                      ".....k%%&&k...",
                      "....k%%%&&k...",
                      "....kGGGGGk...",
                      "kkkk%%%%&&&kkk",
                      "k%%%%%%%&&&&&k",
                      ".kkkk$$$$$kkk.",
                      "....k{$o$ok...",
                      "....k{{$$$k...",
                      "....k{{{{{k...",
                      ".....k{{{}k..."]

CAPUCHA_ALQUIMISTA = ["...kkkkk...",
                      "..k[[[[]k..",
                      ".k[[[[[]]k.",
                      ".k[kkkkkkk.",
                      ".k[kosko kk".replace(" ", "k"),
                      ".k[kkkkkkk.",
                      ".k[[]]]]];k",
                      "..k[]]]];k.",
                      "...kkkkkk.."]

CORONA_RECTOR = ["k.k.k.k.k.",
                 "kgkgkgkgk.",
                 "kgggggggk.",
                 "kGjGjGjGk.",
                 "k|||||||k.",
                 "k$$$$$$)k.",
                 "k$o$$$o)k.",
                 "k&&&&&&&k.",
                 "k&&&&&&&&k",
                 ".k&&&&&&k.",
                 "..kkkkkk.."]

COFIA_LANCERO = ["...kkkkk...",
                 "..kmmmmnk..",
                 ".kmmmmmnnk.",
                 ".kmkkkkknk.",
                 ".kmk$o$okk.",
                 ".kmk$$$$$k.",
                 ".kmknnnnnk.",
                 ".kmknmnmnk.",
                 "..kmknnnk..",
                 "...kkkkk..."]

CABEZA_GOLEM = [".kkkkkkk.",
                "k1111122k",
                "k1111222k",
                "k3ok33okk",
                "k1112222k",
                "k1122223k",
                ".kkkkkkk."]

CAPUCHA_ECO_D = [".....kk.....",
                 "....k--k....",
                 "...k---^k...",
                 "..k--^^^^k..",
                 ".k--kkkkk^k.",
                 ".k-kfffffk^k",
                 ".k-kffofok^k",
                 ".k-kfffffk^k",
                 ".k--kfffk^^k",
                 "..k--kkk^^k.",
                 "...kkkkkkk.."]

# --------------------------------------------------------------------------------------------- armas
def alabarda(c, md, a, arriba=12, abajo=8):
    """alabarda: el asta, la punta, el hacha con una runa violeta y el gancho por detrás"""
    ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
    culo = (md[0] - ux * abajo, md[1] - uy * abajo); cab = (md[0] + ux * arriba, md[1] + uy * arriba)
    asta(c, culo, cab)
    for k in range(4): c.pon(cab[0] + ux * k, cab[1] + uy * k, "H" if k < 3 else "S", "arma")
    for k in range(-1, 4):
        for j in range(1, 4 if 0 <= k <= 2 else 3):
            c.pon(cab[0] - ux * k + vx * j, cab[1] - uy * k + vy * j, "S" if j == 3 else "H", "arma")
    c.pon(cab[0] - ux * 1 + vx * 2, cab[1] - uy * 1 + vy * 2, "~", "_runa")
    c.pon(cab[0] - vx * 2, cab[1] - vy * 2, "s", "arma"); c.pon(cab[0] - vx * 3 + ux, cab[1] - vy * 3 + uy, "s", "arma")

VIO = ((244, 232, 255), (196, 156, 255), (120, 84, 204))
def orbe(c, x, y, brillo=1, pieza="_orbe"):
    """el orbe violeta: un resplandor con el núcleo blanco (sin perfil, efectos.py) y chispas si está cargado"""
    EF.brillo(c, (x, y), 2.5 + brillo * 0.4, VIO[1], 200); EF.fx(c, x, y, VIO[0]); EF.fx(c, x + 1, y, VIO[0], 200); EF.fx(c, x, y - 1, VIO[0], 200)
    for k in range(brillo - 1):
        EF.fx(c, x + (3, -3, 0, 4)[k % 4], y + (-2, -1, -4, 1)[k % 4], VIO[0])

def rayo(c, x0, y0, largo, pieza="_rayo"):
    """el proyectil violeta: la cabeza brillante, la estela que se apaga y el estallido al llegar"""
    EF.velocidad(c, (x0 + largo - 1, y0), 0, largo, 3, col=VIO[1], sep=1.2)
    EF.brillo(c, (x0 + largo, y0), 3, VIO[1], 230); EF.fx(c, x0 + largo, y0, VIO[0]); EF.fx(c, x0 + largo - 1, y0, VIO[0])
    EF.impacto(c, x0 + largo + 2, y0, 3, cols=VIO)

def rayo(c, x0, y0, largo, pieza="_rayo"):
    """el proyectil violeta: una cabeza brillante y la estela"""
    for k in range(largo):
        c.pon(x0 + k, y0, "*" if k > largo - 3 else "~", pieza)
        if k % 2 == 0 and k < largo - 2: c.pon(x0 + k, y0 + (1 if k % 4 else -1), "~", pieza)
    c.pon(x0 + largo, y0, "*", pieza); c.pon(x0 + largo - 1, y0 - 1, "*", pieza); c.pon(x0 + largo - 1, y0 + 1, "*", pieza)

# --------------------------------------------------------------------------------------------- Guardián del Colegio
def guardian():
    """Guardián del Colegio: media armadura gris con filetes de bronce sobre la toga violeta, el bacinete con la nariz de
    bronce y la alabarda con runas. Marcha con la alabarda alzada delante; la levanta, la echa adelante y descarga el
    hacha de arriba abajo. El asta va siempre por delante de la cara, nunca la cruza."""
    ANG = {"idle": -1.19, "w1": -1.19, "w2": -1.19, "a0": -1.37, "a1": -0.5, "a2": 0.45}
    MD = {"idle": (27, 20), "w1": (27, 21), "w2": (26, 21), "a0": (26, 16), "a1": (30, 20), "a2": (30, 26)}
    MANOS = {f: ((round(x - math.cos(ANG[f]) * 4), round(y - math.sin(ANG[f]) * 4)), (x, y)) for f, (x, y) in MD.items()}
    def torso(c, p):
        torso_simple("!", "?")(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        c.linea((nx - 3, ny + 4), (nx + 3, ny + 3), "j", "_filete"); c.linea((cx - 4, cy - 2), (cx + 3, cy - 3), "j", "_filete")
    def faldon(c, p):                      # la toga violeta asoma bajo la armadura
        cx, cy = p["cadera"]
        c.poli([(cx - 5, cy - 2), (cx + 3, cy - 3), (cx + 5, cy + 4), (cx - 6, cy + 4)], "%", "toga", lambda x, y: "%" if x < cx else "&")
    def arma(c, p, f, mt, md):
        alabarda(c, md, ANG[f]); a = ANG[f]; cab = (md[0] + math.cos(a) * 12, md[1] + math.sin(a) * 12)
        if f == "a1":                                   # el tajo de la alabarda rúnica deja runas violeta en el aire
            EF.media_luna(c, md, 14, a - 1.2, a, 3.5, cols=VIO)
            for t in (0.25, 0.55, 0.85): EF.fx(c, md[0] + math.cos(a - 1.2 * t) * 16, md[1] + math.sin(a - 1.2 * t) * 16, VIO[0], 230)
        if f == "a2":
            EF.media_luna(c, md, 14, a - 1.4, a, 4.5, cols=VIO, alfa=210); EF.impacto(c, cab[0], cab[1] + 2, 4, cols=VIO)
            EF.ondas(c, (cab[0], cab[1] + 3), (2, 4), 0.7, cols=VIO)
    POS = dict(CUERPO_GOLPE); POS["a0"] = dict(CUERPO_GOLPE["a0"], cuello=(19, 17))
    return a_pie(con_agarre({"ojo": OJO, "pierna": ("!", "?"), "brazo": ("!", "?"), "cabeza": YELMO_GUARDIAN, "ancla": (-4, -12), "bota": "(((",
                             "lienzo": (48, 40), "torso": torso, "faldon": faldon, "arma": arma, "poses": POS, "puno": "(", "manos": MANOS}, "("))

# --------------------------------------------------------------------------------------------- Cartógrafo de campo
def cartografo():
    """Cartógrafo de campo: sombrero de ala parda, el pañuelo por la cara, el abrigo gris largo y el tubo de mapas a la
    espalda; la ballesta ligera. Anda con la ballesta baja; se planta, apunta con la culata al hombro y dispara."""
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(17, 32), pie_t=(14, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"a0": FIRME, "a1": dict(FIRME, cuello=(19, 17)), "a2": dict(FIRME, cuello=(19, 17))}
    def capa(c, p, f):                     # el tubo de mapas, cruzado a la espalda
        nx, ny = p["cuello"]
        c.tramo((nx - 7, ny - 1), (nx - 2, ny + 9), 3, "L", "l", "tubo"); c.pon(nx - 7, ny - 2, "j", "tubo"); c.pon(nx - 6, ny - 2, "G", "tubo")
    def faldon(c, p):                      # los faldones del abrigo
        cx, cy = p["cadera"]
        c.poli([(cx - 5, cy - 2), (cx + 3, cy - 3), (cx + 5, cy + 5), (cx - 7, cy + 5)], "m", "abrigo", lambda x, y: "m" if x < cx else "n")
    def arma(c, p, f, mt, md):
        if f in ("a0", "a1", "a2"):             # la caja en horizontal, la culata al hombro
            y = md[1]; x0, x1 = mt[0] - 3, md[0] + 4
            c.linea((x0, y), (x1, y), "W", "arma"); c.linea((x0, y + 1), (x1 - 2, y + 1), "w", "arma")
            for k in range(-3, 4): c.pon(x1 - abs(k) * 0.35, y + k, "S" if abs(k) < 3 else "s", "arma")
            if f == "a0": c.linea((x1 - 1, y - 3), (x1 - 5, y), "p", "_cuerda"); c.linea((x1 - 1, y + 3), (x1 - 5, y), "p", "_cuerda"); c.linea((x1 - 5, y - 1), (x1 + 2, y - 1), "H", "_virote")
            else: c.linea((x1 - 1, y - 3), (x1 - 1, y + 3), "p", "_cuerda")
            if f == "a1": EF.virote(c, x1 + 12, y - 1, 0)
            if f == "a2": EF.impacto(c, x1 + 12, y - 1, 3)
        else:                                   # al paso, la ballesta baja apuntando al suelo
            a = 0.5; ux, uy = math.cos(a), math.sin(a)
            c.linea((md[0] - ux * 5, md[1] - uy * 5), (md[0] + ux * 5, md[1] + uy * 5), "W", "arma")
            tip = (md[0] + ux * 5, md[1] + uy * 5)
            for k in range(-3, 4): c.pon(tip[0] + uy * k, tip[1] - ux * k, "S", "arma")
    return a_pie({"ojo": OJO, "pierna": ("n", "c"), "brazo": ("m", "n"), "cabeza": SOMBRERO_CARTOGRAFO, "ancla": (-5, -12), "bota": "eee",
                  "torso": torso_simple("m", "n"), "capa": capa, "faldon": faldon, "arma": arma, "arma_encima": True, "poses": POS, "flex": (-1, 1), "puno": "e",
                  "manos": {"idle": ((20, 26), (25, 25)), "w1": ((21, 26), (26, 25)), "w2": ((20, 25), (25, 24)),
                            "a0": ((22, 19), (28, 19)), "a1": ((22, 19), (28, 19)), "a2": ((21, 19), (27, 19))}})

# --------------------------------------------------------------------------------------------- Adepto
def adepto():
    """Adepto: túnica y capucha puntiaguda violeta, la cara en sombra y las manos pálidas; el orbe de su Colegio flota
    sobre la palma. Camina recogido; alza el orbe por delante de la cara, apunta y lo suelta como un rayo violeta."""
    ORBE = {"idle": (2, -2), "w1": (2, -2), "w2": (2, -2), "a0": (1, -3), "a1": (3, -1), "a2": None}
    def arma(c, p, f, mt, md):
        if ORBE[f]:
            ox, oy = md[0] + ORBE[f][0], md[1] + ORBE[f][1]
            orbe(c, ox, oy, 1 if f in ("idle", "w1", "w2") else 4)
            if f == "a1": EF.ondas(c, (ox, oy), (3, 5), 3.2, cols=VIO)                    # el anillo del Colegio alrededor del orbe
        else: rayo(c, md[0] + 3, md[1] - 1, 8)
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO, "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": CAPUCHA_ADEPTO, "ancla": (-5, -13),
                  "torso": tunica("%", "&", "|"), "sin_piernas": True, "arma": arma, "arma_encima": True, "poses": POS, "puno": "<",
                  "manos": {"idle": ((20, 31), (26, 23)), "w1": ((20, 31), (26, 24)), "w2": ((20, 31), (25, 23)),
                            "a0": ((20, 31), (28, 15)), "a1": ((20, 31), (30, 18)), "a2": ((20, 31), (31, 19))}})

# --------------------------------------------------------------------------------------------- Armadura animada (grande)
def animada():
    """Armadura animada: una armadura vacía movida por runas; por la visera y por las juntas sale luz violeta. El
    mandoble a dos manos. Anda rígida con la hoja en alto delante; la alza, la echa adelante y la descarga contra el
    suelo. La hoja va siempre por delante del yelmo."""
    inv = lambda q: (20 + (q[0] - 22) / 1.2, 37 + (q[1] - 42) / 1.2)
    # en píxeles del lienzo: cadera, cuello, mano de arriba (la de delante), ángulo de la hoja
    F = {"idle": ((22, 31), (23, 20), (31, 26), -1.6), "w1": ((22, 31), (23, 21), (31, 27), -1.6), "w2": ((22, 31), (23, 20), (30, 26), -1.6),
         "a0": ((21, 31), (21, 20), (31, 21), -1.75), "a1": ((23, 31), (26, 20), (34, 22), -0.6), "a2": ((24, 32), (28, 22), (33, 29), 0.5)}
    PIES = {"idle": ((15, 42), (27, 42)), "w1": ((14, 42), (29, 42)), "w2": ((18, 42), (24, 42)),
            "a0": ((14, 42), (27, 42)), "a1": ((14, 42), (31, 42)), "a2": ((14, 42), (32, 42))}
    POS, MANOS = {}, {}
    for f, (cad, cue, md, a) in F.items():
        rod = [max((ik(mas(cad, d), pie, 6.3, 6.3, flex=s) for s in (1, -1)), key=lambda r: r[0]) for d, pie in zip(((-2, 0), (2, 0)), PIES[f])]
        POS[f] = {"cadera": inv(cad), "cuello": inv(cue), "rodilla_t": inv(rod[0]), "pie_t": inv(PIES[f][0]), "rodilla_d": inv(rod[1]), "pie_d": inv(PIES[f][1])}
        mt = (round(md[0] - math.cos(a) * 2), round(md[1] - math.sin(a) * 2))     # las dos manos juntas en el puño
        MANOS[f] = (inv(mt), inv(md))
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 6, cy - 1), (cx + 4, cy - 2), (nx + 6, ny + 4), (nx + 5, ny), (nx - 2, ny - 1), (nx - 7, ny + 4)], "!", "torso",
               lambda x, y: "!" if x < (cx + nx) / 2 else "?")
        c.linea((nx - 1, ny + 1), (nx + 3, ny + 1), "~", "_junta")                    # la luz por la gola
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), "(", "_cinto"); c.pon(cx - 1, cy - 2, "~", "_junta")
    def arma(c, p, f, mt, md):           # la cruz, 1,5 px por delante de la mano de arriba; el pomo, detrás de la de abajo
        a = F[f][3]; mandoble(c, (md[0] - math.cos(a) * 0.5, md[1] - math.sin(a) * 0.5), a, 17)
        if f == "a1": EF.media_luna(c, md, 19, a - 1.1, a, 4.5, cols=VIO)               # el tajo del mandoble, con la luz de las runas
        if f == "a2": EF.media_luna(c, md, 19, a - 1.3, a, 5, cols=VIO, alfa=210); EF.impacto(c, md[0] + math.cos(a) * 20, md[1] + math.sin(a) * 20, 4, cols=VIO)
    return a_pie(con_agarre({"ojo": OJO, "pierna": ("!", "?"), "brazo": ("!", "?"), "cabeza": YELMO_ANIMADA, "ancla": (-4, -11), "bota": "(((",
                             "lienzo": (54, 44), "desplaza": (2, 5), "escala": 1.2, "grueso": 1, "caderas": ((-2, 0), (2, 0)),
                             "torso": torso, "arma": arma, "poses": POS, "puno": "(", "manos": MANOS}, "("))

# --------------------------------------------------------------------------------------------- Ilusionista
def ilusionista():
    """Ilusionista: capucha negra, la máscara lisa y pálida y la capa con forro violeta que ondea; un puñal de luz
    violeta. Se desliza; amaga hacia atrás, lanza la puñalada y el puñal deja chispas."""
    def capa(c, p, f):
        nx, ny = p["cuello"]; cx, cy = p["cadera"]; vu = {"w1": 1, "w2": 2, "a1": 3, "a2": 3}.get(f, 0)
        c.poli([(nx - 4, ny - 1), (nx + 1, ny - 1), (cx, cy + 6), (cx - 8 - vu, cy + 7), (cx - 6, cy)], "|", "capa",
               lambda x, y: "&" if x < cx - 5 else "|")
    def arma(c, p, f, mt, md):
        a = {"a0": -0.6, "a1": -0.1, "a2": 0.0}.get(f, 0.7); ux, uy = math.cos(a), math.sin(a)
        for k in range(1, 6): c.pon(md[0] + 1 + ux * k, md[1] + uy * k, "*" if k > 3 else "~", "arma")
        if f == "a1": EF.media_luna(c, md, 7, -1.3, -0.1, 2.5, cols=VIO)               # el puñal de luz deja estela
        if f == "a2":
            EF.impacto(c, md[0] + 7, md[1], 3, cols=VIO)
            for (dx, dy) in ((8, -3), (10, 2), (11, -1), (6, 3)): EF.fx(c, md[0] + dx, md[1] + dy, VIO[0])
    fotos = a_pie({"ojo": OJO, "pierna": ("|", "f"), "brazo": ("|", "f"), "cabeza": CAPUCHA_ILUSIONISTA, "ancla": (-5, -11), "bota": "fff",
                  "torso": torso_simple("|", "f", cinto=False), "capa": capa, "arma": arma, "poses": CUERPO_ESTOCADA, "puno": "<", "brazo_t_tras_pierna": True,
                  "manos": {"idle": ((20, 30), (25, 26)), "w1": ((20, 30), (26, 26)), "w2": ((20, 30), (25, 25)),
                            "a0": ((20, 30), (20, 25)), "a1": ((20, 30), (29, 22)), "a2": ((20, 30), (30, 22))}})
    # la ilusión: en a0 se desvanece (medio transparente, teñido de violeta); en a1 reaparece delante y deja atrás su doble
    from PIL import Image as _I
    def tenue(im, alfa, tinte=VIO[1]):
        r, g, b, a = im.split(); t = _I.new("RGBA", im.size, tinte + (0,))
        mezcla = _I.blend(im.convert("RGBA"), _I.merge("RGBA", (t.split()[0], t.split()[1], t.split()[2], a)), 0.45)
        return _I.merge("RGBA", mezcla.split()[:3] + (a.point(lambda v: int(v * alfa)),))
    fotos["a0"] = tenue(fotos["a0"], 0.5)
    doble = _I.new("RGBA", fotos["a1"].size, (0, 0, 0, 0)); doble.alpha_composite(tenue(fotos["a0"], 0.7), (-7, 0))
    doble.alpha_composite(fotos["a1"]); fotos["a1"] = doble
    return fotos

# --------------------------------------------------------------------------------------------- Archimago
def archimago():
    """Archimago: sombrero de ala ancha violeta con la cinta de oro, la barba blanca larga hasta el pecho, la túnica; el
    báculo con el cristal. Anda apoyándose en el báculo; lo alza, lo apunta adelante y el cristal suelta el rayo. El
    báculo va por delante del ala del sombrero."""
    ANG = {"idle": -1.3, "w1": -1.27, "w2": -1.33, "a0": -1.35, "a1": -0.45, "a2": -0.4}
    MD = {"idle": (28, 25), "w1": (28, 26), "w2": (28, 25), "a0": (29, 20), "a1": (31, 20), "a2": (32, 21)}
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a)
        cab = (md[0] + ux * 10, md[1] + uy * 10)
        atras = 12 if f in ("idle", "w1", "w2", "a0") else 4        # al apuntar, poco báculo por detrás de la mano
        asta(c, (md[0] - ux * atras, md[1] - uy * atras), cab)
        c.rejilla(int(round(cab[0])) - 1, int(round(cab[1])) - 2, [".k.", "k*k", "k~k", ".k."], "cristal")
        if f in ("a0", "a1"): orbe(c, cab[0] + 2, cab[1] - 1, 2 if f == "a0" else 4)
        # el círculo de conjuración: una elipse de runas en el suelo, delante; en el remate sube de él una columna violeta
        gx, gy = md[0] + 12, 37
        if f in ("a1", "a2"):
            for k in range(16):
                t = k / 16 * 2 * math.pi
                EF.fx(c, gx + math.cos(t) * 6, gy + math.sin(t) * 1.6, VIO[0] if k % 4 == 0 else VIO[1], 230 if f == "a2" else 190)
        if f == "a2":
            for yy in range(int(gy) - 16, int(gy)):
                for dx in (-2, -1, 0, 1, 2): EF.fx(c, gx + dx, yy, VIO[0] if abs(dx) < 1 else (VIO[1] if abs(dx) < 2 else VIO[2]), max(60, 245 - abs(dx) * 45 - max(0, (int(gy) - yy - 12)) * 15))
            EF.impacto(c, gx, gy - 8, 4, cols=VIO)
    def faldon(c, p):                      # la barba, por delante del pecho y por detrás del brazo
        nx, ny = p["cuello"]
        c.poli([(nx - 1, ny), (nx + 4, ny), (nx + 3, ny + 5), (nx + 1, ny + 8), (nx, ny + 5)], "{", "barba", lambda x, y: "{" if x < nx + 2 else "}")
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(22, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO, "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": SOMBRERO_ARCHIMAGO, "ancla": (-5, -13),
                  "lienzo": (44, 40), "torso": tunica("%", "&", "|", raya=lambda nx: (nx + 3,)), "sin_piernas": True, "faldon": faldon,
                  "arma": arma, "poses": POS, "puno": "$",
                  "manos": {f: ((20, 31), MD[f]) for f in MD}})

# --------------------------------------------------------------------------------------------- Gólem de runas (grande)
def pena(c, pts, pieza):
    """un bloque de roca tallada: polígono anguloso con tres caras de luz (la de arriba clara, la del frente media, el
    costado derecho y los bajos en sombra), como piedra labrada y no como un canto rodado"""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2; rx, ry = max(1, (max(xs) - min(xs)) / 2), max(1, (max(ys) - min(ys)) / 2)
    def tono(x, y):
        u, v = (x - cx) / rx, (y - cy) / ry
        if v < -0.55 + 0.25 * u: return "0"
        if u > 0.5: return "3" if v > 0.2 else "2"
        if v > 0.6: return "2"
        return "1"
    c.poli(pts, "1", pieza, tono)

def bloque(a, b, w0, w1):
    """el contorno de un bloque que va de a a b, de ancho w0 a w1, con las esquinas talladas"""
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L; nx, ny = -uy, ux
    P = lambda q, t, s: (q[0] + ux * t + nx * s, q[1] + uy * t + ny * s)
    return [P(a, -1.5, w0 * 0.35), P(a, 0, w0 / 2), P(b, 0, w1 / 2), P(b, 1.5, w1 * 0.35),
            P(b, 1.5, -w1 * 0.35), P(b, 0, -w1 / 2), P(a, 0, -w0 / 2), P(a, -1.5, -w0 * 0.35)]

def runa(c, x, y, glifo, pieza="_runa"):
    for j, fila in enumerate(glifo):
        for i, ch in enumerate(fila):
            if ch in "~*": c.pon(x + i, y + j, ch, pieza)

def golem():
    """Gólem de runas: roca tallada en bloques, tosca y enorme (del tamaño del Coloso de huesos). El torso en V, con
    placas en el pecho y la runa grande que brilla; dos hombros de roca más altos que la cabeza, con cristales violeta
    que asoman; la cabeza pequeña, de frente saliente y los ojos en sombra, algo echada a la izquierda; los brazos de dos
    bloques que se ensanchan hacia el puño, enorme y tallado, casi en el suelo; las piernas, dos columnas cortas. Anda
    balanceándose de lado a lado; alza los dos puños por los lados de la cabeza (sin taparla) y los descarga juntos
    contra el suelo. Se dibuja golpeando a la izquierda (la pose adelanta el lado izquierdo) y al final se voltea: en el
    tablero mira y golpea a la derecha, como todas las tropas."""
    fotos = {}
    # pie derecho, pie izquierdo, balanceo del cuerpo, bajada del cuerpo
    PASO = {"idle": (0, 0, 0, 0), "w1": (3, -2, 1, 0), "w2": (-2, 3, -1, 1), "a0": (0, 0, 1, -2), "a1": (0, -1, -1, 0), "a2": (1, -2, -2, 3)}
    # (codo, puño) del brazo izquierdo y del derecho; al golpear, el derecho cruza por delante del pecho hacia la izquierda
    BRAZOS = {"idle": (((13, 33), (13, 47)), ((49, 33), (50, 47))), "w1": (((12, 32), (11, 46)), ((50, 34), (52, 48))),
              "w2": (((14, 34), (15, 48)), ((48, 32), (48, 46))),
              "a0": (((13, 22), (15, 11)), ((49, 22), (47, 11))), "a1": (((15, 22), (10, 15)), ((30, 31), (17, 20))),
              "a2": (((11, 33), (11, 51)), ((40, 35), (24, 51)))}     # al descargar, los codos se abren hacia fuera
    for f in FOTOS:
        c = Lienzo(66, 62, OJO, EQ); c.fuerte = ("puno", "brazo")
        pd, pt, bx, b = PASO[f]
        (ct, mt), (cd, md) = BRAZOS[f]
        ht, hd = (18 + bx, 21 + b), (44 + bx, 21 + b)
        def brazo_g(h, codo, puno, lado):
            pena(c, bloque(h, codo, 8, 9), "brazo" + lado)
            pena(c, bloque(codo, puno, 9, 12), "antebrazo" + lado)
            ux, uy = puno[0] - codo[0], puno[1] - codo[1]; L = math.hypot(ux, uy) or 1; ux, uy = ux / L, uy / L
            a, b_ = (puno[0] - ux * 2, puno[1] - uy * 2), (puno[0] + ux * 4, puno[1] + uy * 4)
            pena(c, bloque(a, b_, 13, 12), "puno" + lado)
            for k in (-3, 0, 3):                          # los nudillos, tallados
                c.linea((b_[0] - uy * k, b_[1] + ux * k), (b_[0] - uy * k - ux * 2.5, b_[1] + ux * k - uy * 2.5), "3", "_nudillos" + lado)
            runa(c, round(a[0]) - 1, round(a[1]) - 1, ["~*~"], "_runa" + lado)
        brazo_g(ht, ct, mt, "_t")
        px = 24 + pt                                       # las piernas: dos columnas cortas con el pie ancho
        pena(c, bloque((25 + bx, 43 + b), (px, 56), 10, 11), "pierna_t"); pena(c, [(px - 7, 59), (px - 6, 55), (px + 6, 55), (px + 7, 59)], "pie_t")
        # el torso en V: hombros anchos, cintura más estrecha
        T = [(16 + bx, 20 + b), (23 + bx, 15 + b), (39 + bx, 15 + b), (46 + bx, 20 + b), (44 + bx, 33 + b), (39 + bx, 45 + b), (23 + bx, 45 + b), (18 + bx, 33 + b)]
        pena(c, T, "tronco")
        pena(c, [(24 + bx, 41 + b), (38 + bx, 41 + b), (36 + bx, 48 + b), (26 + bx, 48 + b)], "cadera")
        for a_, b_ in (((21, 31), (31, 33)), ((31, 33), (42, 31)), ((31, 19), (31, 33)), ((24, 39), (38, 39))):      # las placas del pecho
            c.linea((a_[0] + bx, a_[1] + b), (b_[0] + bx, b_[1] + b), "3", "_placas")
        runa(c, 29 + bx, 22 + b, ["..~..", ".~*~.", "~*.*~", ".~*~.", "..~.."])
        px = 38 + pd
        pena(c, bloque((37 + bx, 43 + b), (px, 56), 10, 11), "pierna_d"); pena(c, [(px - 7, 59), (px - 6, 55), (px + 6, 55), (px + 7, 59)], "pie_d")
        # los hombros, dos bloques más altos que la cabeza, con los cristales violeta que asoman
        pena(c, [(10 + bx, 21 + b), (12 + bx, 13 + b), (19 + bx, 10 + b), (26 + bx, 14 + b), (26 + bx, 23 + b), (16 + bx, 27 + b)], "hombro_t")
        pena(c, [(36 + bx, 14 + b), (43 + bx, 10 + b), (50 + bx, 13 + b), (52 + bx, 21 + b), (46 + bx, 27 + b), (36 + bx, 23 + b)], "hombro_d")
        for (x, y, alto) in ((15, 11, 3), (17, 10, 4), (46, 10, 4), (48, 11, 3)):
            for k in range(alto): c.pon(x + bx, y + b - k, "*" if k == alto - 1 else "~", "_cristal")
        c.rejilla(24 + bx, 13 + b, [".kkkkkkkk.", "k00000011k", "kkkkkkkkkk", "k1ok22okk.", "k11222223k", ".kkkkkkkk."], "cabeza")
        brazo_g(hd, cd, md, "_d")
        if f == "a2":                                    # el golpe: lascas de piedra y chispas violeta, a la izquierda
            EF.impacto(c, 16, 52, 6, cols=VIO)
            for (x, sem) in ((10, 3), (22, 4)): EF.humo(c, (x, 56), 3.5, semilla=sem, cols=((170, 164, 148), (128, 122, 108), (90, 86, 76)), fuerza=200)
            for (x, y) in ((4, 53), (28, 53), (8, 50), (25, 50)): EF.fx(c, x, y, VIO[0]); EF.fx(c, x, y + 1, VIO[1], 170)
        # se dibuja golpeando a la izquierda (la pose que aprobó el usuario) y se voltea, para que mire y golpee a la
        # derecha como todas las tropas
        fotos[f] = c.imagen().transpose(Image.FLIP_LEFT_RIGHT)
        if _AHORA[1]: _AHORA[1][-1] = {(c.w - 1 - x, y): v for (x, y), v in _AHORA[1][-1].items()}
    return fotos

# --------------------------------------------------------------------------------------------- Alquimista de los Humores
def alquimista():
    """Alquimista de los Humores: capucha y embozo verdes, las gafas de cristal grueso, la túnica manchada y la bandolera
    de ampollas. Camina con el matraz en la mano; lo echa atrás, por detrás de la cabeza, lo lanza en arco y revienta en
    una nube verde."""
    def torso(c, p):
        torso_simple("[", "]")(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        c.linea((nx + 3, ny + 1), (cx - 4, cy - 2), "e", "_bandolera")
        for k in (2, 4, 6): c.pon(nx + 3 - k * 0.8, ny + 1 + k * 1.1, "_", "_ampolla")
    def faldon(c, p):
        cx, cy = p["cadera"]
        c.poli([(cx - 5, cy - 2), (cx + 3, cy - 3), (cx + 5, cy + 5), (cx - 6, cy + 5)], "[", "tunica", lambda x, y: "]" if (x * 3 + y) % 7 == 0 else ("[" if x < cx else "]"))
    def arma(c, p, f, mt, md):
        if f in ("idle", "w1", "w2", "a0"): c.rejilla(md[0] - 1, md[1] - 3, [".k.", "k_k", "k_k"], "matraz")
        if f == "a1":
            EF.frasco(c, md[0] + 7, md[1] - 7, giro=2, liquido=((200, 250, 170), (130, 232, 176), (70, 150, 100)), estela=[(md[0] + 3, md[1] - 3), (md[0] + 5, md[1] - 5)])
        if f == "a2":
            EF.humo(c, (md[0] + 11, md[1] - 3), 4, semilla=6, cols=((200, 250, 170), (130, 232, 176), (70, 150, 100)), fuerza=220)
            for (dx, dy) in ((8, -7), (14, -6), (12, -9)): EF.fx(c, md[0] + dx, md[1] + dy, ((200, 250, 170), (130, 232, 176), (70, 150, 100))[0])
            for (dx, dy) in ((6, -5), (16, -4), (9, 1), (15, 0)): EF.fx(c, md[0] + dx, md[1] + dy, (226, 244, 248), 230)   # los cristales rotos
    POS = {"a0": dict(cuello=(19, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(22, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": (184, 240, 138), "pierna": ("]", ";"), "brazo": ("[", "]"), "cabeza": CAPUCHA_ALQUIMISTA, "ancla": (-5, -12), "bota": "eee",
                  "torso": torso, "faldon": faldon, "arma": arma, "arma_encima": True, "poses": POS, "puno": ";", "brazo_t_tras_pierna": True,
                  "flex": {f: (1, -1 if f == "a0" else 1) for f in FOTOS},     # al echar el matraz atrás, el codo abajo
                  "manos": {"idle": ((20, 30), (26, 23)), "w1": ((20, 30), (26, 24)), "w2": ((20, 30), (25, 23)),
                            "a0": ((20, 30), (12, 21)), "a1": ((20, 30), (29, 16)), "a2": ((20, 30), (30, 20))}})

# --------------------------------------------------------------------------------------------- Rector de la Academia
def rector():
    """Rector de la Academia: la corona de las siete torres en oro, el velo violeta por la cara y la toga de gala con el
    borde de oro; el cetro rematado en una torre. Camina solemne; alza el cetro por delante de la cara y suelta la luz."""
    def arma(c, p, f, mt, md):
        a = {"a0": -1.75, "a1": -0.6, "a2": -0.5}.get(f, -1.55); ux, uy = math.cos(a), math.sin(a)
        top = (md[0] + ux * 6, md[1] + uy * 6)
        c.linea((md[0] - ux * 3, md[1] - uy * 3), top, "G", "cetro")
        c.rejilla(int(round(top[0])) - 1, int(round(top[1])) - 2, ["g.g", "ggg", ".j."], "cetro")
        if f == "a1": EF.brillo(c, (top[0] + 1, top[1] - 2), 3, EF.ORO[0], 220); EF.ondas(c, (top[0] + 1, top[1] - 2), (3,), 3.2, cols=EF.ORO)
        if f == "a2":                                   # la luz de la Academia cae desde arriba sobre el blanco
            tx = md[0] + 13
            for yy in range(-8, 37):
                for dx in (-1, 0, 1): EF.fx(c, tx + dx, yy, EF.LUZ[0] if dx == 0 else EF.LUZ[1], 220 - abs(dx) * 70)
            EF.impacto(c, tx, 35, 5, cols=EF.LUZ); EF.ondas(c, (tx, 36), (3, 5), 0.6, cols=EF.LUZ)
    def faldon(c, p):
        nx, ny = p["cuello"]
        c.linea((nx + 2, ny + 1), (nx + 3, ny + 18), "G", "_borde")
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(22, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": OJO, "pierna": ("&", "|"), "brazo": ("&", "|"), "cabeza": CORONA_RECTOR, "ancla": (-4, -12),
                  "torso": tunica("&", "|", "|"), "sin_piernas": True, "faldon": faldon, "arma": arma, "arma_encima": True, "poses": POS, "puno": "$",
                  "manos": {"idle": ((20, 31), (28, 25)), "w1": ((20, 31), (28, 26)), "w2": ((20, 31), (28, 25)),
                            "a0": ((20, 31), (29, 17)), "a1": ((20, 31), (30, 19)), "a2": ((20, 31), (31, 20))}})

# --------------------------------------------------------------------------------------------- Lancero del Colegio
def lancero():
    """Lancero del Colegio: la cofia de malla con el velo de malla por la cara, la cota gris y la túnica violeta por
    encima; la lanza con una runa. Avanza con la lanza alta; estocada a fondo."""
    def torso(c, p):
        torso_simple("&", "|", cinto=False)(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        c.linea((cx - 4, cy - 2), (cx + 3, cy - 3), "e", "_cinto"); c.pon(cx - 1, cy - 2, "G", "_cinto")
    def faldon(c, p):
        cx, cy = p["cadera"]
        c.poli([(cx - 5, cy - 2), (cx + 3, cy - 3), (cx + 4, cy + 4), (cx - 5, cy + 4)], "&", "tunica", lambda x, y: "&" if x < cx else "|")
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 14, mt[1] - uy * 14); punta = (md[0] + ux * 7, md[1] + uy * 7)
        asta(c, culo, punta); punta_acero(c, punta, a, 4); c.pon(punta[0] - ux * 2, punta[1] - uy * 2 - 1, "~", "_runa")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12, 2, col=VIO[1]); EF.fx(c, tip[0], tip[1], VIO[0])   # la runa de la punta deja estela
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4, cols=VIO); EF.brillo(c, (tip[0] + 1, tip[1]), 3, VIO[1], 170)
    return a_pie(con_agarre({"ojo": OJO, "pierna": ("m", "n"), "brazo": ("m", "n"), "cabeza": COFIA_LANCERO, "ancla": (-5, -12), "bota": "(((",
                             "torso": torso, "faldon": faldon, "arma": arma, "poses": CUERPO_ESTOCADA, "puno": "$",
                             "manos": {"idle": ((21, 25), (26, 21)), "w1": ((21, 26), (26, 22)), "w2": ((20, 25), (25, 21)),
                                       "a0": ((15, 26), (21, 24)), "a1": ((21, 26), (28, 23)), "a2": ((24, 25), (31, 23))}}, "$"))

# --------------------------------------------------------------------------------------------- Familiar alado (vuela)
def ala_murcielago(c, S, W_, puntas, B, col, borde, hueso, pieza):
    """ala de murciélago: del hombro S a la muñeca W_, de ahí los tres dedos largos hasta las puntas (de la de delante a
    la de atrás) y la membrana festoneada entre ellos, que vuelve al cuerpo en B"""
    pts = [S, W_]
    ant = None
    for t in puntas:
        if ant is not None:                       # el festón: entre dos puntas la membrana se mete hacia la muñeca
            m = ((ant[0] + t[0]) / 2, (ant[1] + t[1]) / 2); pts.append((m[0] + (W_[0] - m[0]) * 0.3, m[1] + (W_[1] - m[1]) * 0.3))
        pts.append(t); ant = t
    m = ((ant[0] + B[0]) / 2, (ant[1] + B[1]) / 2); pts.append((m[0] + (W_[0] - m[0]) * 0.25, m[1] + (W_[1] - m[1]) * 0.25)); pts.append(B)
    c.poli(pts, col, pieza, lambda x, y: col)
    c.linea(S, W_, hueso, pieza + "_hueso")
    for t in puntas: c.linea(W_, t, hueso, pieza + "_hueso")
    c.pon(W_[0], W_[1] - 1, borde, pieza + "_hueso")       # la uña del pulgar en la muñeca

def familiar():
    """Familiar alado: un gato pardo con alas de murciélago violeta y ojos turquesa. Vuela siempre y nada en él va
    rígido: el cuerpo se inclina con cada aletazo (morro arriba al subir las alas, abajo al bajarlas), las patas cuelgan
    dobladas y van un poco por detrás del ala, y la cola ondea en S. Para atacar se encoge con las alas arriba, se lanza
    en picado con las patas de delante estiradas y las uñas fuera, y araña. Las alas salen de los hombros y se abren
    hacia atrás: la de delante nunca tapa la cabeza."""
    fotos = {}
    ALA = {"idle": "media", "w1": "arriba", "w2": "abajo", "a0": "arriba", "a1": "abajo", "a2": "media", "v1": "arriba", "v2": "abajo"}
    CAB = ["..k...k..",
           ".k4k.k4k.",
           ".k44k44k.",
           "k4444444k",
           "k4474474k",
           "k4444444k",
           ".k44544k.",
           "..kkkkk.."]
    FORMA = {"arriba": ((19, 8), [(15, 1), (10, 4), (9, 11)], (15, 21)),
             "media": ((14, 14), [(5, 11), (3, 17), (8, 22)], (15, 23)),
             "abajo": ((16, 28), [(11, 36), (16, 37), (20, 33)], (22, 26))}
    # inclinación del cuerpo (radianes, + = morro abajo) y fase de la cola
    INCL = {"idle": 0.0, "w1": -0.12, "w2": 0.1, "a0": -0.2, "a1": 0.35, "a2": 0.18, "v1": -0.1, "v2": 0.08}
    FASE = {"idle": 0.0, "w1": 1.2, "w2": 2.6, "a0": 1.0, "a1": 3.2, "a2": 4.0, "v1": 1.6, "v2": 3.0}
    # patas (de delante y de atrás) como hombro/cadera, codo/rodilla y pie, antes de inclinar el cuerpo; colgando
    # dobladas, y un poco por detrás del ala: con el ala arriba se quedan atrás, con el ala abajo se adelantan
    PATAS = {"media": ([(25, 25), (26, 28), (28, 30)], [(18, 26), (20, 29), (18, 31)]),
             "arriba": ([(25, 25), (25, 29), (26, 31)], [(18, 26), (19, 29), (16, 31)]),
             "abajo": ([(25, 25), (27, 28), (30, 29)], [(18, 26), (21, 28), (20, 31)])}
    PATAS_ATAQUE = {"a0": ([(25, 25), (27, 27), (26, 29)], [(18, 26), (20, 28), (18, 29)]),          # encogido
                    "a1": ([(25, 25), (30, 26), (35, 26)], [(18, 26), (14, 28), (11, 29)]),          # en picado, uñas por delante
                    "a2": ([(25, 25), (30, 28), (33, 31)], [(18, 26), (15, 29), (12, 30)])}          # el zarpazo
    for f in FOTOS + VUELO:
        c = Lienzo(48, 46, (110, 220, 214), EQ); c.fuerte = ("cabeza_gato", "uña")
        dy = 5 + {"w1": -1, "w2": 1, "a0": -2, "a1": 1, "a2": 2, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 2, "a2": 4}.get(f, 0)
        a = INCL[f]; ca, sa = math.cos(a), math.sin(a); C = (22, 23)
        def d(q):                                   # inclina alrededor del centro del cuerpo y coloca en el lienzo
            x, y = q[0] - C[0], q[1] - C[1]
            return (C[0] + x * ca - y * sa + dx, C[1] + x * sa + y * ca + dy)
        al = ALA[f]
        Wl, Pl, Bl = FORMA[al]
        ala_murcielago(c, d((24, 19)), d((Wl[0] + 3, Wl[1] - 1)), [d((x + 3, y - 1)) for x, y in Pl], d((Bl[0] + 3, Bl[1] - 1)), "9", "6", "6", "ala_t")
        # la cola, en S, ondeando
        cola = [(15 - k * 1.4, 23 - k * 1.1 + math.sin(k * 0.9 + FASE[f]) * 1.6) for k in range(8)]
        for a_, b_ in zip(cola, cola[1:]): c.tramo(d(a_), d(b_), 2, "5", "6", "cola")
        pd_, pt_ = PATAS_ATAQUE.get(f) or PATAS[al]
        lejos = lambda pts, k: [(x - 1, y - 1) for x, y in pts]
        pata(c, [d(q) for q in lejos(pt_, 0)], [2, 2], "5", "6", "k", "pata_t_lejos")
        pata(c, [d(q) for q in lejos(pd_, 0)], [2, 2], "5", "6", "k", "pata_d_lejos")
        # el cuerpo: las ancas y el pecho, algo más grande, unidos
        q = d((17, 24)); cuerpo(c, q[0], q[1], 4.6, 3.4, "4", "5", "6", "cuerpo")
        q = d((24, 23)); cuerpo(c, q[0], q[1], 5.2, 3.8, "4", "5", "6", "cuerpo")
        pata(c, [d(q) for q in pt_], [2, 2], "4", "5", "k", "pata_t")
        pata(c, [d(q) for q in pd_], [2, 2], "4", "5", "k", "pata_d")
        if f in ("a1", "a2"):
            tx, ty = d(pd_[-1]); c.pon(tx + 1, ty - 1, "P", "uña"); c.pon(tx + 1, ty + 1, "P", "uña"); c.pon(tx + 2, ty, "P", "uña")
        if f == "a2":                                    # el zarpazo de tres uñas
            for k in (-2, 0, 2): EF.media_luna(c, (tx + 3 + k * 0.5, ty + k), 4, -1.0, 1.0, 1.6)
        hx, hy = d((31, 18)); c.rejilla(int(round(hx)) - 4, int(round(hy)) - 4, CAB, "cabeza_gato")     # por su centro: siempre pegada al pecho
        ala_murcielago(c, d((23, 20)), d(Wl), [d(q) for q in Pl], d(Bl), "8", "6", "9", "ala_d")
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Jinete de mantícora (vuela)
def manticora():
    """Jinete de mantícora: un león pardo de melena oscura con alas de murciélago rojizas y la cola de púas; encima, el
    mago de yelmo negro y capa violeta. Aletea despacio en reposo y rápido al moverse; para atacar la mantícora se lanza
    con las garras por delante y el jinete suelta un rayo violeta con la mano."""
    fotos = {}
    ALA = {"idle": "media", "w1": "arriba", "w2": "abajo", "a0": "arriba", "a1": "abajo", "a2": "media", "v1": "arriba", "v2": "abajo"}
    FORMA_M = {"arriba": ((19, 5), [(14, -3), (8, 0), (6, 9)], (16, 21)),
               "media": ((13, 12), [(2, 8), (0, 15), (5, 21)], (17, 23)),
               "abajo": ((17, 30), [(11, 40), (17, 41), (22, 36)], (24, 27))}
    YELMO = ["..kkkk..", ".k((((k.", "k(((((?k", "kffoffok", "k(((((?k", ".kkkkkk."]
    CARA = ["..kkkkk...", ".k'''''k..", "k''####'k.", "k'#o##o#'k", "k'######'k", "k''#@@#''k", ".k'#kk#'k.", "..k''''k..", "...kkkk..."]
    for f in FOTOS + VUELO:
        c = Lienzo(64, 58, OJO, EQ); c.fuerte = ("garra", "brazo", "mano")
        dy = 8 + {"w1": -1, "w2": 1, "a0": -2, "a1": 0, "a2": 1, "v1": -1, "v2": 1}.get(f, 0); dx = 2 + {"a1": 1, "a2": 2}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        # alas de murciélago (como las del familiar): muñeca, tres dedos y la membrana festoneada; salen del lomo, por
        # detrás del jinete, y se abren hacia atrás
        Wm, Pm, Bm = FORMA_M[al]
        dd = lambda q: d([q])[0]
        ala_murcielago(c, dd((26, 19)), dd((Wm[0] + 3, Wm[1] - 1)), [dd((x + 3, y - 1)) for x, y in Pm], dd((Bm[0] + 3, Bm[1] - 1)), "`", ":", ":", "ala_t")
        pata(c, d([(17, 30), (13, 34), (10, 37)]), [5, 3], "@", ":", "k", "pata_t1")
        ond = {"w1": -1, "w2": 1, "v1": -1, "v2": 1, "a1": 1, "a2": 2}.get(f, 0)
        c.linea(d([(13, 25)])[0], d([(5, 21 + ond)])[0], "@", "cola"); c.linea(d([(5, 21 + ond)])[0], d([(2, 16 + ond)])[0], "@", "cola")
        for (x, y) in ((2, 15), (1, 16), (3, 15), (2, 14)): c.pon(x + dx, y + ond + dy, "^", "pua")
        lej = {"a1": [(36, 30), (41, 33), (46, 33)], "a2": [(36, 30), (42, 31), (48, 30)]}.get(f, [(36, 30), (38, 35), (40, 38)])
        pata(c, d(lej), [4, 3], "@", ":", "k", "garra_lejana")
        cuerpo(c, 26 + dx, 27 + dy, 13, 6.5, "#", "@", ":")
        pt = {"a1": [(19, 29), (15, 34), (11, 35)], "a2": [(19, 29), (14, 33), (9, 33)]}.get(f, [(19, 29), (16, 35), (14, 38)])
        pata(c, d(pt), [5, 3], "#", "@", "k", "pata_t2")
        c.poli(d([(35, 19), (44, 16), (48, 22), (46, 31), (37, 32)]), "'", "melena", lambda x, y: ":" if (x + y) % 4 == 0 else "'")
        c.rejilla(40 + dx, 15 + dy, CARA, "cabeza_m")
        garra = {"a1": [(38, 30), (44, 32), (49, 32)], "a2": [(38, 30), (45, 31), (51, 30)]}.get(f, [(38, 30), (41, 35), (43, 38)])
        pata(c, d(garra), [4, 3], "#", "@", "k", "garra")
        gx, gy = d([garra[-1]])[0]
        if f == "a1": EF.velocidad(c, (gx, gy), 0.3, 9)
        if f == "a2":
            for k in (-2, 0, 2): EF.media_luna(c, (gx + 1 + k * 0.5, gy + k), 5, -1.0, 1.0, 1.8)
        # el jinete
        c.tramo(*d([(27, 20), (30, 26)]), 3, "|", "f", "pierna_j")
        c.poli(d([(22, 11), (30, 11), (31, 17), (29, 22), (24, 22), (22, 16)]), "&", "jinete", lambda x, y: "&" if x < 27 + dx else "|")
        c.poli(d([(22, 11), (24, 12), (22, 22), (15, 21 + (ond > 0)), (19, 14)]), "|", "capa_j", lambda x, y: "&" if x < 18 + dx else "|")
        c.rejilla(22 + dx, 5 + dy, YELMO, "cabeza")
        ala_murcielago(c, dd((23, 20)), dd(Wm), [dd(q) for q in Pm], dd(Bm), '"', ":", "`", "ala_d")
        mano = d([{"a0": (31, 11), "a1": (35, 14), "a2": (36, 15)}.get(f, (32, 17))])[0]
        h = d([(28, 13)])[0]
        brazo(c, h, ik(h, mano, 3.5, 3.5, 1), mano, "&", "|", "brazo_d", "<")
        if f == "a1": orbe(c, mano[0] + 3, mano[1] - 1, 3)
        if f == "a2": rayo(c, mano[0] + 3, mano[1], 9)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Eco
def eco():
    """Eco: una figura de luz gris que repite lo que hizo un mago muerto; la capucha clara, la cara negra con los ojos
    violeta. Sin piernas: flota y deja jirones; alza la mano y suelta una ráfaga de luz."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-2, 0), "a1": (2, 0), "a2": (3, 0)}
    MANO = {"idle": (27, 24), "w1": (27, 23), "w2": (27, 25), "a0": (28, 17), "a1": (30, 20), "a2": (31, 21)}
    for f in FOTOS:
        dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, OJO, EQ); c.fuerte = ("brazo",)
        cola = {"w1": 2, "w2": -1, "a1": 3, "a2": 4}.get(f, 0)
        c.tramo(d(18, 21), d(19, 28), 3, "-", "^", "brazo_t")        # el brazo de atrás, por detrás de la túnica
        c.poli([d(15, 18), d(26, 18), d(29, 25), d(28, 31), d(23, 34), d(16, 36), d(8 - cola, 33 + (cola > 2)), d(12, 28), d(13, 23)], "-", "tunica",
               lambda x, y: "-" if x < 20 + dx and y < 30 + dy else "^")
        for (x, y) in [(9 - cola, 34), (6 - cola, 33), (12, 36), (4 - cola, 32), (15, 36), (19, 35)]: c.pon(*d(x, y), "^", "tunica")
        c.rejilla(15 + dx, 8 + dy, CAPUCHA_ECO_D, "cabeza")
        mx, my = MANO[f]; mx += dx; my += dy
        brazo(c, d(24, 20), ik(d(24, 20), (mx, my), 4, 4, 1), (mx, my), "-", "^", "brazo_d", "-")
        if f == "a1": orbe(c, mx + 3, my - 1, 3)
        if f == "a2": rayo(c, mx + 3, my, 8)
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Guardián del Colegio", guardian), ("cazador", "Cartógrafo de campo", cartografo), ("arcanista", "Adepto", adepto),
          ("paladin", "Armadura animada", animada), ("picaro", "Ilusionista", ilusionista), ("archimago", "Archimago", archimago),
          ("golem", "Gólem de runas", golem), ("alquimista", "Alquimista de los Humores", alquimista), ("lider", "Rector de la Academia", con_habilidad(rector, FAC)),
          ("piquero", "Lancero del Colegio", lancero), ("volador", "Familiar alado", familiar), ("jinete_alado", "Jinete de mantícora", manticora),
          ("eco", "Eco", eco)]

COLORES_CAPAS = {"cabeza": (230, 210, 90), "torso": (150, 150, 150), "brazo_d": (60, 200, 120), "mano_brazo_d": (160, 255, 190),
                 "brazo_t": (60, 90, 200), "mano_brazo_t": (120, 160, 255), "pierna_t": (90, 60, 140), "pierna_d": (180, 120, 220)}
def capas(lista, ruta):
    """cada pieza de un color: el arma en rojo, los brazos en verde (delante) y azul (detrás), la cabeza en amarillo"""
    E = 4; filas = []
    for clave, _, fotos in lista:
        fila = []
        for i, f in enumerate([k for k in FOTOS + VUELO if k in fotos]):
            px = REG[clave][i]; w, h = fotos[f].size
            im = Image.new("RGBA", (w, h), (28, 28, 30, 255)); p = im.load()
            for (x, y), (_, pz) in px.items():
                if 0 <= x < w and 0 <= y < h:
                    col = COLORES_CAPAS.get(pz)
                    if col is None: col = (220, 60, 40) if pz.startswith(("arma", "cetro", "cristal", "matraz", "puno")) else ((255, 255, 255) if pz.startswith("_") else (120, 110, 100))
                    p[x, y] = col + (255,)
            fila.append(im.resize((w * E, h * E), Image.NEAREST))
        filas.append(fila)
    W_ = max(sum(i.width + 6 for i in f) for f in filas); H_ = sum(max(i.height for i in f) + 6 for f in filas)
    S = Image.new("RGBA", (W_, H_), (14, 14, 16, 255)); y = 0
    for f in filas:
        x = 0
        for im in f: S.paste(im, (x, y)); x += im.width + 6
        y += max(i.height for i in f) + 6
    S.save(ruta)

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = []
    for k, n, f in TROPAS:
        if pedidos and k not in pedidos: continue
        _AHORA[0], _AHORA[1] = k, []
        fotos = f(); REG[k] = _AHORA[1]; lista.append((k, n, fotos))
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista); capas(lista, os.path.join(HOJAS, "dolbred_capas.png"))
    nombres = FOTOS + VUELO
    vistos = {}
    for (k, i, pz, q) in CHOQUES: vistos.setdefault((k, nombres[i] if i < len(nombres) else i, pz), []).append(q)
    for (k, f, pz), qs in sorted(vistos.items(), key=str): print("pisa la cabeza:", k, f, pz, len(qs))
    print("ok", FAC, [k for k, _, _ in lista])
