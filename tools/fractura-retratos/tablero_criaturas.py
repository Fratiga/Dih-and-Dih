"""Las criaturas sin bando en el tablero: seis fotogramas cada una (ocho el Wyvern, que vuela), con tablero_anim.py.
El recaudador (el cobrador de las deudas, con su gorra y su libro), la criatura errante de la Fractura y las bestias que
aparecen en la guerra: el lobo de las grietas, el oso de ceniza, la araña de cristal y la sierpe de raíces; y las tres
raras: el Wyvern (vuela), el Graug (un coloso de piel de piedra) y el Caragor (el depredador de la jauría).
Uso: python tablero_criaturas.py [clave ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from tropas_px import PAL
import efectos as EF

FAC = "criaturas"
PAL.update({"%": (128, 126, 124), "&": (92, 90, 90), "+": (60, 58, 60), "=": (40, 38, 42),          # lobo gris
            "!": (82, 78, 80), "?": (56, 52, 56), "/": (34, 32, 36),                              # oso de ceniza
            "^": (70, 58, 50), "~": (44, 36, 32), "*": (184, 224, 208),                           # araña de cristal
            "<": (120, 92, 60), ">": (84, 64, 42), "#": (52, 40, 28),                             # sierpe de raíces
            "$": (118, 128, 92), "|": (84, 92, 64), ":": (54, 60, 42), ";": (190, 176, 120),      # wyvern
            "(": (128, 122, 112), ")": (96, 90, 82), "[": (66, 62, 58), "]": (170, 160, 140),     # graug, piedra
            "{": (150, 96, 64), "}": (110, 66, 44), "'": (70, 42, 30), '"': (60, 40, 36),         # caragor
            "`": (110, 82, 56), "_": (78, 56, 38), "-": (226, 214, 190)})                          # errante; colmillo

def cuerpo(c, cx, cy, rx, ry, col, som, osc, pieza="cuerpo", luz=None):
    """un cuerpo redondeado con la luz arriba y la sombra abajo"""
    pts = [(cx + math.cos(t) * rx, cy + math.sin(t) * ry) for t in [k * math.pi / 10 for k in range(20)]]
    c.poli(pts, col, pieza, lambda x, y: (luz or col) if y < cy - ry * 0.45 else (col if y < cy + ry * 0.25 else (som if y < cy + ry * 0.7 else osc)))

def andar(f, k):
    """el paso de un cuadrúpedo: k = 0..3 (delantera lejana, trasera lejana, delantera cercana, trasera cercana)"""
    fase = {"w1": 1, "w2": -1}.get(f, 0)
    return (fase if k in (0, 3) else -fase) * 2

def cuatro_patas(c, f, cad, hom, suelo, cols, largo=8, ancho=(4, 3, 2), garra="k", lejos=True, cerca=True, salto=None):
    """las cuatro patas: cad = cadera (x, y), hom = hombro (x, y); en el salto (a1) las de delante se estiran"""
    col, som, osc = cols
    def pata_en(base, k, pieza, cc, cs):
        dx = andar(f, k)
        if salto and k in (0, 2): pts = [base, (base[0] + 4, base[1] + 3), (base[0] + 8, base[1] + 4)]
        elif salto and k in (1, 3): pts = [base, (base[0] - 3, base[1] + 4), (base[0] - 6, suelo)]
        else: pts = [base, (base[0] + dx * 0.4 - (1 if k in (1, 3) else -1), (base[1] + suelo) / 2 + 1), (base[0] + dx, suelo)]
        pata(c, pts, list(ancho[:len(pts) - 1]), cc, cs, garra, pieza)
    if lejos:
        pata_en((hom[0] - 1, hom[1]), 0, "pata_dl", som, osc); pata_en((cad[0] + 1, cad[1]), 1, "pata_tl", som, osc)
    return lambda: (pata_en(hom, 2, "pata_dc", col, som), pata_en(cad, 3, "pata_tc", col, som)) if cerca else None

# --------------------------------------------------------------------------------------------- el recaudador
GORRA_RECAUDADOR = ["...kkkkk...",
                    "..k=====k..",
                    ".k==GgG==k.",
                    "kkkkkkkkkkk",
                    "..k&&&&&k..",
                    "..k&&&o&&k.",
                    "..k&&&&&&k.",
                    "..k&-k-kk..",
                    "...k&&&k..."]

def recaudador():
    """El recaudador: piel gris, la gorra con la insignia de la casa de cambio, el abrigo oscuro; el libro de cuentas bajo
    el brazo y la porra. Llega sin prisa a cobrar; levanta la porra y golpea de arriba abajo."""
    ANG = {"idle": -1.2, "w1": -1.15, "w2": -1.25, "a0": -2.5, "a1": -0.7, "a2": 0.4}
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a)
        for k in range(1, 8): c.pon(md[0] + ux * k, md[1] + uy * k, "W" if k < 5 else "w", "arma")
        c.pon(md[0] + ux * 7 + uy, md[1] + uy * 7 - ux, "S", "arma")
        if f == "a1": EF.media_luna(c, md, 9, a - 0.5, a + 0.3, 3)                 # el porrazo, por delante de la cara
        if f == "a2": EF.impacto(c, md[0] + ux * 8, md[1] + uy * 8, 4)
    def capa(c, p, f):
        cx, cy = p["cadera"]; c.rejilla(cx - 7, cy - 4, ["kkkk", "kPPk", "kPpk", "kRRk", "kkkk"], "libro")
    return a_pie({"ojo": (216, 176, 112), "pierna": ("=", "/"), "brazo": ("+", "="), "cabeza": GORRA_RECAUDADOR, "ancla": (-4, -11), "bota": "kkk",
                  "torso": torso_simple("+", "="), "capa": capa, "arma": arma, "arma_encima": True, "poses": CUERPO_GOLPE, "puno": "&",
                  "manos": {"idle": ((20, 25), (26, 22)), "w1": ((20, 26), (26, 23)), "w2": ((19, 25), (25, 22)),
                            "a0": ((19, 22), (21, 15)), "a1": ((24, 23), (27, 19)), "a2": ((26, 24), (29, 24))}})

# --------------------------------------------------------------------------------------------- la criatura errante
def errante():
    """La criatura errante de la Fractura: una bestia encorvada de pelaje pardo y cuernos curvos de hueso, que anda a
    cuatro patas con los hombros altos. Para atacar se yergue un poco y embiste con los cuernos."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(46, 40, (255, 176, 58), EQ); c.fuerte = ("cuerno",)
        ade = {"a0": -2, "a1": 2, "a2": 4}.get(f, 0); sube = {"a0": -2}.get(f, 0); baja = {"a1": 2, "a2": 3}.get(f, 0)
        cerca = cuatro_patas(c, f, (12 + ade, 24), (26 + ade, 22 + sube), 37, ("`", "_", "#"), salto=f == "a1")
        c.poli([(10 + ade, 22), (6 + ade, 26), (9 + ade, 27)], "_", "cola")
        cuerpo(c, 18 + ade, 21 + sube // 2, 11, 6, "`", "_", "#", luz=")")
        c.poli([(20 + ade, 14 + sube), (28 + ade, 13 + sube), (30 + ade, 19 + sube), (22 + ade, 20)], "`", "joroba", lambda x, y: ")" if y < 15 + sube else "`")
        hx, hy = 31 + ade, 18 + sube + baja
        c.rejilla(hx - 2, hy - 3, [".kkkkk.", "k````_k", "k`o``_kk", "k`````_k", ".k__-_k.", "..kkkk.."], "cabeza")
        for lado in (0, 1):
            c.linea((hx - 1 + lado * 3, hy - 3), (hx - 3 + lado * 3, hy - 7 + baja), "-", "cuerno"); c.linea((hx - 3 + lado * 3, hy - 7 + baja), (hx + lado * 3, hy - 9 + baja), "-", "cuerno")
        cerca()
        if f == "a2": EF.impacto(c, hx + 8, hy - 6, 5)                             # la embestida: el golpe delante de los cuernos
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- el lobo de las grietas
def lobo():
    """El lobo de las grietas: gris y largo, de orejas tiesas y ojos amarillos. Trota ligero; se agazapa, salta y muerde."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(46, 36, (232, 210, 122), EQ); c.fuerte = ("cabeza",)
        ade = {"a0": -2, "a1": 3, "a2": 6}.get(f, 0); dy = {"a0": 2, "a1": -3, "a2": 0}.get(f, 0)
        cerca = cuatro_patas(c, f, (12 + ade, 22 + dy), (27 + ade, 21 + dy), 33, ("%", "&", "+"), ancho=(3, 2, 2), salto=f == "a1")
        ola = {"w1": -1, "w2": 1}.get(f, 0)
        c.poli([(9 + ade, 19 + dy), (3 + ade, 17 + dy + ola), (1 + ade, 20 + dy + ola), (8 + ade, 22 + dy)], "&", "cola", lambda x, y: "%" if y < 19 + dy else "&")
        cuerpo(c, 19 + ade, 20 + dy, 11, 4.5, "%", "&", "+", luz="i")
        hx, hy = 32 + ade, 17 + dy + (1 if f in ("a0", "a2") else 0)
        boca = f in ("a1", "a2")
        c.rejilla(hx - 4, hy - 4, [".k..k....", "k%kk%k...", "k%%%%%kk.", "k%%%o%%%kk", ".k%%%%%&&k", "..k&&&kkk." if not boca else "..k&&k-k-.", "...kkk..k." if not boca else "...kk.kkk."], "cabeza")
        cerca()
        if f == "a2": EF.impacto(c, hx + 9, hy + 1, 4)                             # el mordisco, delante del hocico
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- el oso de ceniza
def oso():
    """El oso de ceniza: enorme, de pelaje gris oscuro moteado de ceniza. Anda pesado a cuatro patas; para atacar se alza
    sobre las patas de atrás y descarga un zarpazo."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(50, 44, (201, 138, 74), EQ); c.fuerte = ("zarpa",)
        alzado = f in ("a0", "a1")
        if not alzado:
            ade = {"a2": 3}.get(f, 0)
            cerca = cuatro_patas(c, f, (14 + ade, 28), (32 + ade, 28), 41, ("!", "?", "/"), ancho=(6, 5, 4))
            cuerpo(c, 23 + ade, 26, 14, 8, "!", "?", "/", luz="%")
            c.poli([(28 + ade, 18), (34 + ade, 19), (33 + ade, 24), (27 + ade, 23)], "!", "lomo")
            hx, hy = 38 + ade, 26 + (2 if f == "a2" else 0)
            c.rejilla(hx - 4, hy - 5, [".kk.kk...", "k!!k!!k..", "k!!!!!!kk", "k!!o!!!%%k", "k!!!!!%%/k", ".k!!!%%kk.", "..kkkk.k.."], "cabeza")
            if f == "a2":
                c.rejilla(hx + 3, hy + 2, ["-k-", "k.k"], "zarpa")
                for k in (-2, 0, 2): EF.media_luna(c, (hx + 5 + k * 0.5, hy + 3 + k), 5, -1.1, 1.0, 1.8)   # el zarpazo
            cerca()
        else:
            # alzado sobre las patas de atrás
            sube = {"a0": 0, "a1": 2}[f]
            pata(c, [(20, 30), (19, 36), (20, 41)], [7, 6], "?", "/", "k", "pata_tl"); pata(c, [(24, 30), (25, 36), (26, 41)], [7, 6], "!", "?", "k", "pata_tc")
            c.poli([(15, 32), (16, 18), (22, 12), (30, 12), (33, 20), (30, 32)], "!", "cuerpo", lambda x, y: "%" if x < 20 and y < 22 else ("!" if x < 27 else "?"))
            hx, hy = 30, 10
            c.rejilla(hx - 4, hy - 5, [".kk.kk...", "k!!k!!k..", "k!!!!!!kk", "k!!o!!!%%k", "k!!!!!%-/k", ".k!!!%%kk.", "..kkkk.k.."], "cabeza")
            brazo_fin = (36 + sube * 2, 12 - sube) if f == "a0" else (42, 22)
            c.tramo((28, 16), brazo_fin, 5, "!", "?", "zarpa")
            if f == "a1": EF.media_luna(c, (36, 16), 9, -1.3, 0.7, 3)                # alzado, barre con la zarpa
            c.rejilla(brazo_fin[0], brazo_fin[1] - 1, ["-.", "k-", "-."], "zarpa")
        for (x, y) in ((16, 24), (22, 22), (28, 27), (19, 29), (25, 31)):
            if c.px.get((x, y)) and c.px[(x, y)][1] == "cuerpo": c.pon(x, y, "i", "_ceniza")
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- la araña de cristal
def arana():
    """La araña de cristal: el cuerpo pardo oscuro, el racimo de ojos claros y ocho patas largas y articuladas con puntas
    de cristal. Corre a saltitos; se encoge y salta con los colmillos por delante."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(46, 36, (184, 224, 208), EQ); c.fuerte = ("colmillo",)
        ade = {"a0": -2, "a1": 3, "a2": 5}.get(f, 0); dy = {"a0": 2, "a1": -2}.get(f, 0); fase = {"w1": 1, "w2": -1}.get(f, 0)
        def pat(k, lado):
            bx = 20 + ade + k * 2; by = 22 + dy
            d = (k - 1.5) * 5; s = (fase if (k + lado) % 2 else -fase) * 2
            rod = (bx + d * 0.6 + s, by - 7 - (k % 2)); pie = (bx + d * 1.3 + s * 1.5, 34)
            col, som = ("^", "~") if lado else ("~", "/")
            pata(c, [(bx, by), rod, pie], [2, 2], col, som, "*", "pata%d%d" % (k, lado))
        for k in range(4): pat(k, 0)
        cuerpo(c, 13 + ade, 22 + dy, 7, 5.5, "^", "~", "/", luz="i")
        for (x, y) in ((11, 20), (14, 19), (12, 23)): c.pon(x + ade, y + dy, "*", "_vetas")
        cuerpo(c, 24 + ade, 22 + dy, 5, 4, "^", "~", "/", pieza="cefalo")
        c.rejilla(26 + ade, 19 + dy, ["*.*", ".**"], "ojos")
        c.pon(28 + ade, 20 + dy, "o", "ojos")
        ab = f in ("a1", "a2")
        c.rejilla(28 + ade, 23 + dy, ["-k", "k-"] if not ab else ["-..", ".-.", "..-"], "colmillo")
        if f == "a2": EF.impacto(c, 32 + ade, 25 + dy, 3, cols=((236, 255, 170), (180, 230, 90), (110, 160, 50)))   # la picadura, con veneno
        for k in range(4): pat(k, 1)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- la sierpe de raíces
def sierpe():
    """La sierpe de raíces: una serpiente gruesa de escamas pardas como corteza, con barbas de raíz colgando del morro.
    Repta ondulando; se alza, echa la cabeza atrás y muerde de golpe."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(44, 40, (216, 224, 112), EQ); c.fuerte = ("cabeza",)
        onda = {"w1": 1, "w2": -1}.get(f, 0)
        alza = {"a0": (-3, -4), "a1": (5, -1), "a2": (8, 2)}.get(f, (0, 0))
        cola = [(6, 34), (11, 36 + onda), (17, 35 - onda), (23, 36 + onda), (28, 35), (30, 30), (29 + alza[0] * 0.4, 24 + alza[1] * 0.5), (31 + alza[0], 19 + alza[1])]
        anchos = [2, 3, 4, 5, 5, 5, 4]
        for (a, b), w in zip(zip(cola, cola[1:]), anchos): c.tramo(a, b, w, "<", ">", "cuerpo")
        for (x, y) in cola[1:-1]: c.pon(x, y - 1, ";", "_escama"); c.pon(x + 1, y + 1, "#", "_escama")
        hx, hy = cola[-1]
        boca = f in ("a1", "a2")
        c.rejilla(int(hx) - 2, int(hy) - 3, [".kkkk..", "k<<<<kk", "k<o<<<<k", "k<<<<>>k", ".k>>kkk." if not boca else ".k>k-k-.", "..kk...." if not boca else "..kk.kk."], "cabeza")
        for k, dx in enumerate((2, 4, 5)):
            c.linea((hx + dx, hy + 2), (hx + dx - 1, hy + 5 + k), "#", "_raiz%d" % k)
        if f == "a2": EF.impacto(c, hx + 9, hy + 1, 4)                             # el mordisco, delante de la boca
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- el Wyvern (rara, vuela, aliento)
PAL.update({"$": (206, 70, 52), "|": (150, 42, 34), ":": (96, 24, 22), ";": (236, 170, 110),        # escamas rojas, vientre
            "@": (124, 34, 30), "&w": (0, 0, 0)})
PAL.pop("&w", None)
FUEGO = ["g", "^", "*"]
PAL.update({"^": (255, 236, 150), "*": (255, 150, 50), "~": (220, 70, 30)})

def ala_wyvern(c, hombro, punta, codo_d, pieza, col, borde, hueso):
    """el ala de membrana: dos huesos (brazo y dedo largo) y la membrana con el borde de atrás festoneado"""
    hx, hy = hombro; px, py = punta; cx, cy = codo_d
    if py > hy:      # ala abajo: el borde de atrás vuelve hacia el lomo por encima de la punta
        memb = [hombro, (cx, cy), (px, py), (px + 5, py - 3), (px + 8, py - 1), (hx - 4, hy + 9), (hx - 1, hy + 5)]
    else:
        memb = [hombro, (cx, cy), (px, py), (px - 3, py + 5), (px - 6, py + 4), (px - 8, py + 9), (hx - 4, hy + 3)]
    c.poli(memb, col, pieza, lambda x, y: col if (x + y) % 9 else borde)
    c.linea(hombro, (cx, cy), hueso, pieza); c.linea((cx, cy), (px, py), hueso, pieza)
    c.linea((cx, cy), (px - 6, py + 4), hueso, pieza)

def wyvern():
    """Wyvern (criatura rara): un dragón menor de dos patas, escamas rojas y vientre claro, cuernos hacia atrás, alas de
    membrana granate con sus huesos y la cola con la punta en aguijón. Aletea despacio en reposo y rápido al moverse; para
    atacar echa la cabeza atrás tomando aire (se le enciende la garganta) y escupe un chorro de fuego que se abre."""
    fotos = {}
    ALA = {"idle": "media", "w1": "arriba", "w2": "abajo", "a0": "arriba", "a1": "media", "a2": "media", "v1": "arriba", "v2": "abajo"}
    for f in FOTOS + VUELO:
        c = Lienzo(60, 46, (255, 200, 80), EQ); c.fuerte = ("garra", "aguijon", "cabeza")
        dy = {"w1": -1, "w2": 1, "a0": -2, "a1": 0, "a2": 0, "v1": -1, "v2": 1}.get(f, 0); dx = {"a0": -2, "a1": 1, "a2": 1}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        PUNTA = {"arriba": ((12, 1), (19, 7)), "media": ((4, 10), (15, 11)), "abajo": ((8, 38), (14, 27))}
        # el ala de atrás, más oscura y un poco desplazada
        p_, k_ = PUNTA[al]
        ala_wyvern(c, d([(27, 18)])[0], d([(p_[0] + 6, p_[1] + 1)])[0], d([(k_[0] + 5, k_[1])])[0], "ala_t", ":", "@", "|")
        # la cola: sale del anca, ondula y acaba en el aguijón
        ond = {"w1": -1, "w2": 1, "v1": -1, "v2": 1}.get(f, 0)
        cola = [(17, 24), (11, 26 + ond), (6, 25 - ond), (2, 27 + ond)]
        for (a, b), w in zip(zip(d(cola), d(cola)[1:]), (4, 3, 2)): c.tramo(a, b, w, "$", "|", "cola")
        ax, ay = d([cola[-1]])[0]; c.rejilla(int(ax) - 2, int(ay) - 1, [".k.", "k;k", ".k."], "aguijon")
        # la pata de atrás
        pata(c, d([(23, 27), (21, 31), (23, 34)]), [3, 2], "|", ":", ";", "pata_l")
        # el cuerpo
        cuerpo(c, 24 + dx, 23 + dy, 8, 4.5, "$", "|", ":", luz=(232, 110, 80))
        c.linea(*d([(18, 26), (30, 26)]), ";", "_vientre")
        # el cuello en S y la cabeza
        echada = f == "a0"
        cue = [(30, 21), (34, 17), (36, 14)] if not echada else [(29, 21), (31, 16), (30, 12)]
        for (a, b), w in zip(zip(d(cue), d(cue)[1:]), (4, 3)): c.tramo(a, b, w, "$", "|", "cuello")
        for (x, y) in d(cue[1:]): c.pon(x - 1, y + 1, ";", "_cuello")
        hx, hy = d([cue[-1]])[0]
        boca = f in ("a1", "a2")
        cab = ["..kk.....", ".k|k.....", "k$$$kkk..", "k$$o$$$kk", "k$$$$$$$k", ".k|||;;k.", "..kkkkk.."] if not boca else \
              ["..kk......", ".k|k......", "k$$$kkk...", "k$$o$$$kk.", "k$$$$$k...", ".k||k.....", "k$|;;$kk..", ".kkkkkkk.."]
        c.rejilla(int(hx) - 2, int(hy) - 4, cab, "cabeza")
        if echada: c.pon(hx + 1, hy + 3, "*", "_garganta"); c.pon(hx + 2, hy + 3, "^", "_garganta")
        # el aliento de fuego: un chorro que se abre en cono
        if boca:                                         # el aliento: un chorro de fuego que se abre y brilla
            bx, by = hx + 6, hy + 1; L = 10 if f == "a1" else 16
            EF.brillo(c, (bx, by), 3, EF.FUEGO[0], 230)
            EF.llamas(c, (bx, by), 0.05, L, semilla=3 if f == "a1" else 4)
            if f == "a2": EF.humo(c, (bx + L, by - 2), 3, semilla=5, cols=((120, 110, 104), (90, 82, 78), (60, 56, 54)), fuerza=170)
        # la pata de delante, con las garras
        garra = [(27, 26), (28, 31), (30, 34)] if f != "a0" else [(26, 26), (29, 29), (33, 29)]
        pata(c, d(garra), [3, 2], "$", "|", ";", "garra")
        gx, gy = d([garra[-1]])[0]; c.rejilla(int(gx), int(gy) - 1, [";.", ";k", ".;"], "garra")
        # el ala de delante
        ala_wyvern(c, d([(26, 19)])[0], d([p_])[0], d([k_])[0], "ala_d", "@", ":", "$")
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- el Graug (rara, coloso)
def graug():
    """Graug (criatura rara): un coloso jorobado de piel de piedra gris con placas de roca en los hombros, la cabeza chica
    y hundida entre ellos, los brazos larguísimos que tocan el suelo. Anda pesado apoyándose en los nudillos; para atacar
    alza los dos puños por encima de la cabeza y los descarga contra el suelo."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(60, 58, (255, 150, 60), EQ); c.fuerte = ("brazo", "puno")
        paso = {"w1": 1, "w2": -1}.get(f, 0); sube = {"a0": -4, "a1": -2, "a2": 3}.get(f, 0)
        # piernas cortas y gruesas
        pata(c, [(22, 40), (20 + paso, 47), (21 + paso * 2, 55)], [9, 8], ")", "[", "k", "pierna_t")
        # el brazo de atrás
        if f in ("a0", "a1"):
            c.tramo((26, 26 + sube), (22, 10 + sube), 7, ")", "[", "brazo_t"); c.rejilla(19, 5 + sube, ["kkkk", "k))k", "k)[k", "kkkk"], "puno_t")
        else:
            c.tramo((25, 26), (31 - paso, 40), 7, ")", "[", "brazo_t"); c.tramo((31 - paso, 40), (36 - paso * 2, 54), 6, ")", "[", "brazo_t")
        # el cuerpo jorobado
        c.poli([(14, 44), (13, 30), (18, 20 + sube), (30, 16 + sube), (40, 22 + sube), (42, 34), (38, 44)], "(", "cuerpo",
               lambda x, y: "]" if y < 22 + sube and x < 30 else ("(" if x < 34 else ")"))
        for (x, y) in ((22, 22), (28, 20), (34, 24), (20, 30), (30, 34)): c.rejilla(x - 1, y - 1 + sube // 2, ["[[", "[)"], "_placa")
        c.poli([(16, 22 + sube), (22, 15 + sube), (30, 14 + sube), (26, 20 + sube)], ")", "roca", lambda x, y: "]" if y < 17 + sube else ")")
        # la cabeza chica, hundida
        # la cabeza chica, adelantada y baja entre los hombros (por delante del brazo), con la mandíbula saliente
        for (x, y) in ((17, 18), (21, 15), (26, 13), (31, 13)): c.rejilla(x - 1, y - 2 + sube, [".k.", "k]k", "k)k"], "_pincho")
        pata(c, [(26, 40), (29 - paso, 47), (30 - paso * 2, 55)], [9, 8], "(", ")", "k", "pierna_d")
        def cabeza_graug():
            c.rejilla(35, 20 + sube, ["..kkkkkk...", ".k[[((((k..", "k[[((((((k.", "k[((o((o((k", "k[(((((((((k", "k[)))-k-k)k", ".k))k)k)k)k", "..kkkkkkkk."], "cabeza")
        # al atacar, el brazo de delante pasa por delante de la cabeza; andando, la cabeza asoma por delante del brazo
        if f in ("a0", "a1", "a2"): cabeza_graug()
        # el brazo de delante
        if f in ("a0", "a1"):
            c.tramo((32, 24 + sube), (34, 8 + sube), 8, "(", ")", "brazo_d"); c.rejilla(31, 2 + sube, ["kkkkk", "k((]k", "k(()k", "kkkkk"], "puno")
        elif f == "a2":
            c.tramo((32, 26), (42, 40), 8, "(", ")", "brazo_d"); c.tramo((42, 40), (46, 52), 7, "(", ")", "brazo_d")
            c.rejilla(43, 51, ["kkkkk", "k((]k", "kkkkk"], "puno")
            EF.impacto(c, 46, 53, 6)                     # el puñetazo contra el suelo levanta polvo
            for (x, sem) in ((38, 3), (50, 4), (58, 5)): EF.humo(c, (x, 55), 3.5, semilla=sem, cols=((186, 176, 160), (140, 130, 114), (100, 92, 80)), fuerza=200)
        else:
            c.tramo((30, 26), (33 + paso, 40), 8, "(", ")", "brazo_d"); c.tramo((33 + paso, 40), (36 + paso, 52), 7, "(", ")", "brazo_d")
            c.rejilla(33 + paso, 51, ["kkkkkk", "k((]]k", "k[[[[k", "kkkkkk"], "puno")
        if f not in ("a0", "a1", "a2"): cabeza_graug()
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- el Caragor (rara, depredador)
def caragor():
    """Caragor (criatura rara): el depredador de la jauría, más grande que un caballo de tiro y bajo de cuartos traseros,
    pelaje pardo rojizo con la crin erizada por el lomo, la cabeza ancha de fauces enormes. Corre a saltos; se agazapa,
    se abalanza y cierra las fauces."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(54, 42, (255, 196, 80), EQ); c.fuerte = ("cabeza", "fauces")
        ade = {"a0": -3, "a1": 4, "a2": 7}.get(f, 0); dy = {"a0": 3, "a1": -3, "a2": 0}.get(f, 0)
        cerca = cuatro_patas(c, f, (13 + ade, 27 + dy), (31 + ade, 24 + dy), 39, ("{", "}", "'"), ancho=(6, 4, 3), garra="-", salto=f == "a1")
        c.poli([(9 + ade, 25 + dy), (3 + ade, 23 + dy), (2 + ade, 27 + dy), (8 + ade, 28 + dy)], "}", "cola")
        # el cuerpo: hombros altos y anchos, cuartos traseros bajos
        c.poli([(8 + ade, 30 + dy), (8 + ade, 24 + dy), (18 + ade, 21 + dy), (30 + ade, 16 + dy), (37 + ade, 20 + dy), (37 + ade, 30 + dy), (20 + ade, 32 + dy)], "{", "cuerpo",
               lambda x, y: ("{" if y < 26 + dy else ("}" if y < 30 + dy else "'")))
        for k in range(8):                                      # la crin erizada del lomo
            x = 12 + k * 3 + ade; y = 22 + dy - (k * 0.9 if k < 6 else 5 - (k - 6))
            c.linea((x, y), (x - 1, y - 3), '"', "crin"); c.pon(x, y - 1, "'", "crin")
        # la cabeza ancha
        hx, hy = 38 + ade, 19 + dy
        ab = f in ("a1", "a2")
        c.rejilla(hx - 2, hy - 4, ["..kk.kk....", ".k{{k{{k...", "k{{{{{{{kk.", "k{{o{{{{{{k", "k{{{{{{}}}k", ".k}}}kkkkkk" if not ab else ".k}}}k-k-k.", "..kkk-k-k-." if not ab else "..kk.......", ".........." if not ab else "..k}}k-k-k.", ".........." if not ab else "...kkkkkk.."], "cabeza")
        cerca()
        if f == "a2": EF.impacto(c, hx + 12, hy + 2, 5)                            # el mordisco, delante de las fauces
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("recaudador", "Recaudador", recaudador), ("errante", "Criatura errante", errante), ("lobo", "Lobo de las grietas", lobo),
          ("oso", "Oso de ceniza", oso), ("arana", "Araña de cristal", arana), ("sierpe", "Sierpe de raíces", sierpe),
          ("wyvern", "Wyvern (rara)", wyvern), ("graug", "Graug (rara)", graug), ("caragor", "Caragor (rara)", caragor)]

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = [(k, n, f()) for k, n, f in TROPAS if not pedidos or k in pedidos]
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista); print("ok", FAC, [k for k, _, _ in lista])
