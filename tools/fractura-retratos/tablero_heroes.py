"""Los héroes de La Fractura en el tablero, hechos a mano (27-dic-2026). El usuario rechazó la primera versión porque
«parecían tropas normales con skins»: aquí cada héroe tiene su propio dibujo, más grande que una tropa (un 60 % más
alto), con su cabeza a mano, sus piezas, su arma y su postura, y no el muñeco de las tropas con otra ropa.

Fotogramas: los seis de siempre (idle, w1, w2, a0, a1, a2) y tres por cada habilidad (h1a-h1c, h2a-h2c, las de
js/fractura-datos.js). Los cuatro gigantes (Zaphar, Ebonrabia, el Primer Engranaje y Rykerd) ocupan 2×2 casillas y van
en un lienzo grande, dibujados aparte.

Cómo está hecho: un esqueleto con piernas y brazos de largo fijo (rodillas y codos salen solos de dónde están la cadera,
los pies, los hombros y las manos), los hombros anchos de un héroe y las capas en su orden (capa, pierna de atrás, brazo
de atrás, torso, pierna de delante, faldón, cabeza, arma, brazo de delante, encima). Cada héroe pone sus piezas, su
cabeza y sus poses. Reglas de siempre: el arma nunca cruza la cabeza, las manos agarran de verdad, el brazo de atrás
cuelga pegado al cuerpo y ningún efecto cae sobre una cabeza (el revisor lo anota al terminar).
Uso: python tablero_heroes.py [heroe ...]   -> hojas/anim_heroes.png y un GIF por héroe"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import FOTOS, EQ, HOJAS, Lienzo as _L
import tropas_px
from tropas_px import PAL, Lienzo
import efectos as EF
from PIL import Image, ImageDraw

FAC = "heroes"
HAB = ("h1a", "h1b", "h1c", "h2a", "h2b", "h2c")
TODOS = FOTOS + HAB
PAL.update({
    "[": (226, 232, 238), "]": (170, 178, 190), ";": (108, 116, 130), "·": (64, 70, 82),     # plata (Adam, Vigilante, Reinhardt)
    "%": (80, 200, 180), "&": (44, 136, 124), "|": (26, 84, 80),              # el verde azulado de Adam
    "{": (128, 106, 84), "}": (92, 74, 58), "=": (58, 46, 36),                # ceniza y piedra (el Ceniciento)
    "#": (58, 46, 54), "@": (36, 28, 34), "¬": (84, 68, 78),                  # abrigos oscuros
    "~": (226, 220, 218), "^": (170, 162, 166),                               # blusa y tela clara
    "$": (204, 154, 118), ")": (150, 106, 80), "º": (236, 190, 152),          # piel clara
    "0": (156, 108, 74), "9": (110, 74, 50), "ª": (186, 136, 96),             # piel morena
    "/": (42, 32, 30), "\\": (70, 54, 48),                                    # pelo oscuro
    "!": (204, 54, 46), "?": (140, 34, 30), "¡": (240, 110, 90),              # rojo
    ":": (66, 166, 88), "'": (38, 108, 56),                                   # verde
    "(": (236, 204, 72), "¿": (176, 140, 40),                                 # amarillo de cuernos
    '"': (100, 210, 248), "ß": (40, 110, 170),                                # azul de visor
    "<": (118, 70, 148), ">": (78, 44, 102), "«": (160, 118, 196),            # violeta (Umbral)
    "*": (222, 214, 186), "+": (170, 160, 132), "-": (114, 104, 84),          # hueso (Zaphar)
    "1": (46, 42, 50), "2": (30, 26, 34), "3": (14, 12, 18), "4": (220, 176, 74),   # pelo negro y puntas de oro (Ebonrabia)
    "5": (160, 128, 158), "6": (116, 90, 118), "7": (230, 210, 162),          # pecho y cuernos de Ebonrabia
    "8": (62, 56, 48), "»": (90, 82, 70),                                     # capa parda oscura
    "á": (240, 136, 52), "é": (255, 204, 96), "í": (184, 72, 30),            # pelo de fuego (Brasa)
    "ó": (116, 176, 72), "ú": (72, 124, 48), "ñ": (44, 82, 32), "Ñ": (160, 210, 110),   # rana (Humores)
    "Á": (124, 120, 116), "É": (88, 84, 82), "Ê": (156, 152, 146),            # gris de túnica
    "Í": (80, 178, 166), "Ó": (46, 118, 110), "Ô": (130, 216, 200),           # tentáculos (Dientesal)
    "Ú": (194, 88, 42), "Ù": (134, 58, 28), "Û": (226, 128, 70),              # pelo y barba rojos (Reinhardt)
    "ç": (114, 78, 50), "Ç": (78, 52, 36), "ü": (42, 28, 22), "Ü": (156, 118, 74),   # bronce oscuro del dragón (Rykerd)
})



# --------------------------------------------------------------------------------------------- el revisor de cabezas
CHOQUES = []; _AHORA = [""]
_pon0 = tropas_px.Lienzo.pon
PERMITIDO = ("halo", "penacho", "pelo", "llamas_pelo", "cuernos", "astas", "melena", "mandibula", "cabeza_")
def _pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza" and not p.startswith(PERMITIDO) and not p.startswith("_"):
        CHOQUES.append((_AHORA[0], p, q))
    _pon0(self, x, y, c, p)
tropas_px.Lienzo.pon = _pon

# --------------------------------------------------------------------------------------------- efectos de área
def aro(c, cx, cy, rx, ry, cols=EF.ORO, grosor=1.5, alfa=230):
    """un anillo en el suelo (elipse) que se abre: el área de una habilidad"""
    n = int((rx + ry) * 4)
    for k in range(n):
        t = k / n * math.pi * 2
        for g in range(int(grosor * 2) + 1):
            r = 1 - g * 0.5 / max(rx, 1)
            col = cols[0] if g == 0 else (cols[1] if g < grosor * 2 else cols[2])
            EF.fx(c, cx + math.cos(t) * rx * r, cy + math.sin(t) * ry * r, col, alfa if g == 0 else int(alfa * 0.7))

def motas(c, centro, n, r, cols=EF.ORO, semilla=1, sube=0):
    import random
    rnd = random.Random(semilla)
    for k in range(n):
        a = rnd.uniform(0, math.pi * 2); d = rnd.uniform(r * 0.3, r)
        x, y = centro[0] + math.cos(a) * d, centro[1] + math.sin(a) * d * 0.7 - sube * rnd.random()
        EF.fx(c, x, y, cols[0]); EF.fx(c, x, y + 1, cols[1], 170)

def runa(c, x, y, cols, alto=6):
    """un pilar de runas: una columna de glifos que brilla"""
    for j in range(alto):
        EF.fx(c, x, y - j, cols[1], 220)
        if j % 2 == 0: EF.fx(c, x - 1, y - j, cols[0], 200); EF.fx(c, x + 1, y - j, cols[0], 200)
    EF.fx(c, x, y - alto, cols[0])

def barrido(c, centro, rx, ry, a0, a1, grosor=3, cols=(EF.BLANCO, EF.HIELO, EF.AZUL), alfa=255):
    """el tajo en giro, visto casi de canto: una elipse a la altura de la cintura que va de a0 a a1 (fina al empezar)"""
    pasos = int(abs(a1 - a0) * (rx + ry)) + 2
    for i in range(pasos + 1):
        t = i / pasos; a = a0 + (a1 - a0) * t
        w = grosor * (0.3 + 0.7 * t)
        for k in range(int(w * 2) + 1):
            r = 1 - k * 0.5 / rx
            col = cols[0] if k == 0 else (cols[1] if k < w else cols[2])
            EF.fx(c, centro[0] + math.cos(a) * rx * r, centro[1] + math.sin(a) * ry * r, col, int(alfa * (0.4 + 0.6 * t)))



# --------------------------------------------------------------------------------------------- el armazón del héroe
W0, H0, SU = 62, 64, 60          # el lienzo de un héroe de tamaño humano y su suelo
MUSLO, PIERNA = 12, 12           # largo fijo de los tramos de la pierna
HUMERO, ANTEBRAZO = 8, 8         # y del brazo

def _ik(a, b, l1, l2, eleccion):
    """el codo o la rodilla de un miembro de dos tramos de a a b; eleccion(x, y) puntúa las dos soluciones"""
    dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 0.01
    if d > l1 + l2 - 0.05:
        k = (l1 + l2 - 0.05) / d; b = (a[0] + dx * k, a[1] + dy * k); dx, dy = dx * k, dy * k; d = l1 + l2 - 0.05
    m = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0, l1 * l1 - m * m))
    px, py = a[0] + dx * m / d, a[1] + dy * m / d
    s1 = (px - dy * h / d, py + dx * h / d); s2 = (px + dy * h / d, py - dx * h / d)
    return (s1 if eleccion(*s1) >= eleccion(*s2) else s2), b

def rodilla(cad, pie):
    """la rodilla siempre hacia delante (hacia donde mira el héroe)"""
    return _ik(cad, pie, MUSLO, PIERNA, lambda x, y: x)

def codo(hombro, mano, arriba=False):
    """el codo hacia abajo (o hacia arriba si el brazo va alzado por encima del hombro y se pide)"""
    return _ik(hombro, mano, HUMERO, ANTEBRAZO, (lambda x, y: -y) if arriba else (lambda x, y: y))

def mas(p, d): return (p[0] + d[0], p[1] + d[1])
def ang(a, b): return math.atan2(b[1] - a[1], b[0] - a[0])

class Heroe:
    """lo que hace a un héroe: sus colores y piezas (todas funciones c, P, f) y sus poses por fotograma"""
    def __init__(self, **k):
        self.lienzo = (W0, H0); self.ojo = (255, 210, 120); self.muslo = 6; self.espin = 5; self.brazo = 5; self.antebr = 4
        self.hombro_d = (4, 4); self.hombro_t = (-5, 4); self.cabeza_d = (0, 0)
        self.__dict__.update(k)

def miembro(c, a, b, ancho, col, som, pieza, luz=None):
    """un tramo de brazo o pierna con volumen: la luz arriba a la izquierda, el tono medio y la sombra abajo a la derecha"""
    if p_raiz := (pieza not in c.raiz): c.raiz[pieza] = a
    dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy or 1; L = math.sqrt(L2)
    nx, ny = -dy / L, dx / L
    if nx + ny < 0: nx, ny = -nx, -ny
    r = ancho / 2 + 0.05
    for y in range(int(min(a[1], b[1]) - r - 1), int(max(a[1], b[1]) + r + 2)):
        for x in range(int(min(a[0], b[0]) - r - 1), int(max(a[0], b[0]) + r + 2)):
            t = max(0.0, min(1.0, ((x - a[0]) * dx + (y - a[1]) * dy) / L2))
            qx, qy = a[0] + dx * t, a[1] + dy * t
            if math.hypot(x - qx, y - qy) <= r:
                d = (x - qx) * nx + (y - qy) * ny
                c.pon(x, y, som if d > r * 0.3 else (luz if luz and d < -r * 0.45 else col), pieza)

def bota(c, pie, col, som, pieza, largo=6):
    x, y = pie
    c.poli([(x - 3, y - 3), (x + 2, y - 3), (x + largo - 2, y - 1), (x + largo - 2, y), (x - 3, y)], col, pieza, lambda X, Y: col if Y < y - 1 else som)

def puno(c, m, col, som, pieza, tam=4):
    x, y = int(round(m[0])), int(round(m[1]))
    for j in range(tam):
        for i in range(tam):
            if (i, j) in ((0, 0), (tam - 1, 0), (0, tam - 1), (tam - 1, tam - 1)): continue
            c.pon(x - tam // 2 + i, y - tam // 2 + j, col if i < tam - 1 and j < tam - 1 else som, pieza)

def T3(t): return (t[1], t[2], t[0]) if len(t) == 3 else (t[0], t[1], None)

def pinta(S, P, f):
    """dibuja un fotograma del héroe S en la pose P"""
    c = Lienzo(S.lienzo[0], S.lienzo[1], S.ojo, EQ); c.fuerte = ("brazo", "mano", "arma", "escudo", "pierna_d")
    cad, cue = P["cad"], P["cue"]
    ht, hd = mas(cue, S.hombro_t), mas(cue, S.hombro_d)
    P = dict(P); P["ht"], P["hd"] = ht, hd
    if hasattr(S, "capa"): S.capa(c, P, f)
    # la pierna de atrás
    rt, pt = rodilla(mas(cad, (-2, 0)), P["pt"]); P["rt"] = rt
    pc, ps, pl = T3(S.pierna); mc, ms, ml = T3(S.manga)
    miembro(c, mas(cad, (-2, 0)), rt, S.muslo, pc, ps, "pierna_t", pl); miembro(c, rt, pt, S.espin, pc, ps, "pierna_t", pl)
    bota(c, pt, S.bota[0], S.bota[1], "pierna_t")
    # el brazo de atrás (pegado al cuerpo: el codo hacia abajo o hacia delante) y lo que lleva
    if hasattr(S, "detras"): S.detras(c, P, f)
    ct, mt = codo(ht, P["mt"], P.get("arriba_t", False)); P["ct"] = ct
    if not P.get("sin_brazo_t"):
        miembro(c, ht, ct, S.brazo, mc, ms, "brazo_t", ml); miembro(c, ct, mt, S.antebr, mc, ms, "brazo_t", ml)
        puno(c, mt, S.mano[0], S.mano[1], "mano_t")
    if hasattr(S, "arma_t"): S.arma_t(c, P, f)
    S.torso(c, P, f)
    # la pierna de delante
    rd, pd = rodilla(mas(cad, (2, 0)), P["pd"]); P["rd"] = rd
    miembro(c, mas(cad, (2, 0)), rd, S.muslo, pc, ps, "pierna_d", pl); miembro(c, rd, pd, S.espin, pc, ps, "pierna_d", pl)
    bota(c, pd, S.bota[0], S.bota[1], "pierna_d")
    if hasattr(S, "faldon"): S.faldon(c, P, f)
    # la cabeza, sobre el cuello
    filas = S.cabeza(f) if callable(S.cabeza) else S.cabeza
    w, h = max(len(r) for r in filas), len(filas)
    c.rejilla(int(round(cue[0] - w / 2 + S.cabeza_d[0] + P.get("cab", (0, 0))[0])), int(round(cue[1] - h + 1 + S.cabeza_d[1] + P.get("cab", (0, 0))[1])), filas, "cabeza")
    if hasattr(S, "pelo"): S.pelo(c, P, f)
    if hasattr(S, "arma"): S.arma(c, P, f)
    cd, md = codo(hd, P["md"], P.get("arriba_d", False)); P["cd"] = cd
    dc, ds, dl = T3(getattr(S, "manga_d", S.manga)); mano_d = getattr(S, "mano_d", S.mano)
    miembro(c, hd, cd, S.brazo, dc, ds, "brazo_d", dl); miembro(c, cd, md, S.antebr, dc, ds, "brazo_d", dl)
    puno(c, md, mano_d[0], mano_d[1], "mano_d")
    if hasattr(S, "encima"): S.encima(c, P, f)
    if hasattr(S, "efecto"): S.efecto(c, P, f)
    return c.imagen()

def andar(P, k):
    """un paso a partir del reposo: el pie de delante adelante y el de atrás atrás (k = 1) o al revés (k = -1), y el
    cuerpo un píxel arriba en el paso largo"""
    Q = dict(P)
    Q["pd"] = mas(P["pd"], (4 * k, 0)); Q["pt"] = mas(P["pt"], (-4 * k, 0))
    for j in ("cad", "cue", "mt", "md"): Q[j] = mas(P[j], (k, -1))
    return Q

def heroe(S, POSES):
    _AHORA[0] = S.clave
    P = dict(POSES); P.setdefault("w1", andar(POSES["idle"], 1)); P.setdefault("w2", andar(POSES["idle"], -1))
    return {f: pinta(S, dict(P[f], f=f), f) for f in TODOS}

def tronco(c, P, hombros, cintura, col, som, osc=None, pieza="torso", luz=None):
    """el torso de un héroe: ancho de hombros, estrecho de cintura, la luz a la izquierda y la sombra a la derecha"""
    (nx, ny), (cx, cy) = P["cue"], P["cad"]
    pts = [(nx - hombros * 0.55, ny + 2), (nx - 2, ny), (nx + 2, ny), (nx + hombros * 0.45, ny + 2), (nx + hombros * 0.5, ny + 5), (cx + cintura * 0.5, cy), (cx - cintura * 0.5, cy), (nx - hombros * 0.55, ny + 6)]
    mid = lambda y: nx + (cx - nx) * (y - ny) / max(1, cy - ny)
    def tono(x, y):
        # el ancho de esa fila y dónde cae x en él: luz a la izquierda, medio, sombra a la derecha; la cintura más oscura
        u = (y - ny) / max(1, cy - ny); izq = (nx - hombros * 0.55) * (1 - u) + (cx - cintura * 0.5) * u; der = (nx + hombros * 0.5) * (1 - u) + (cx + cintura * 0.5) * u
        v = (x - izq) / max(1, der - izq)
        if osc and u > 0.85: return osc if v > 0.5 else som
        return luz if (luz and v < 0.22) else (col if v < 0.62 else som)
    c.poli(pts, col, pieza, tono)

def hombrera(c, centro, rx, ry, col, som, osc, pieza):
    """una hombrera redonda de placas: la luz arriba a la izquierda y una franja oscura abajo"""
    x0, y0 = centro
    for y in range(int(y0 - ry) - 1, int(y0 + ry) + 2):
        for x in range(int(x0 - rx) - 1, int(x0 + rx) + 2):
            d = ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2
            if d <= 1: c.pon(x, y, osc if y > y0 + ry * 0.45 else (col if (x - x0) + (y - y0) < 0 else som), pieza)

POLVO = ((186, 176, 160), (140, 130, 114), (100, 92, 80))
# ============================================================================================= héroes de tamaño humano
def mandoble(c, mano, a, largo=24, pieza="arma", brillo=False):
    """el mandoble de Adam: hoja ancha de dos filos con su vaceo, la cruz de oro ancha, el puño de cuero y el pomo"""
    ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
    for k in range(3, largo):
        x, y = mano[0] + ux * k, mano[1] + uy * k
        c.pon(x, y, "[" if k < largo - 1 else "]", pieza); c.pon(x + vx, y + vy, "]", pieza); c.pon(x - vx, y - vy, "H", pieza)
        if k < largo - 3: c.pon(x + vx * 0.5, y + vy * 0.5, ";" if k % 5 else "]", pieza)          # el vaceo
    for t in range(-4, 5): c.pon(mano[0] + ux * 2 + vx * t, mano[1] + uy * 2 + vy * t, "g" if abs(t) < 4 else "j", pieza)   # la cruz
    c.pon(mano[0] - ux * 2, mano[1] - uy * 2, "l", pieza); c.pon(mano[0] - ux * 3, mano[1] - uy * 3, "g", pieza); c.pon(mano[0] - ux * 4, mano[1] - uy * 4, "j", pieza)
    if brillo:
        for k in range(4, largo, 2): EF.fx(c, mano[0] + ux * k + vx * 2, mano[1] + uy * k + vy * 2, EF.ORO[0], 170)
    return (mano[0] + ux * largo, mano[1] + uy * largo)

YELMO_ADAM = ["....kkkkkk....",
              "...k[[[]]]k...",
              "..k[[[]]]];k..",
              ".k[[[]]]]];;k.",
              ".k[[]]]]]];;k.",
              ".k[]kkkkkkkkk.",
              ".k[]k·o··o·k..",
              ".k[]kkkkkkkk..",
              ".k[]]]]k]k];k.",
              ".k[]]]]k]k];k.",
              "..k[]]]]];;k..",
              "...k]]]];;k...",
              "....kkkkkk...."]

def adam():
    """Adam dibujado a mano, pieza a pieza: ver heroe_adam.py"""
    import heroe_adam
    return heroe_adam.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- El Ceniciento
YELMO_CENIZA = ["..kkkkkkkkk..",
                ".kçççççÇÇÇÇk.",
                "kçççççÇÇÇÇüük",
                "kçççççÇÇÇÇüük",
                "kçÇkkkkkkkkük",
                "kçÇkokkkkokük",
                "kçÇkkkkkkkkük",
                "kçÇüçüçüçüçük",
                "kçÇüçüçüçüçük",
                "kçÇüçüçüçüçük",
                "kççÇÇÇÇÇÇÇüük",
                ".kçÇÇÇÇÇÇüük.",
                "..kkkkkkkkkk."]

def ceniciento():
    """El Ceniciento dibujado a mano: ver heroe_ceniciento.py"""
    import heroe_ceniciento
    return heroe_ceniciento.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Doña Ottavia
CABEZA_OTTAVIA = [".....kkkkk.......",
                  "...kk11111kk.....",
                  "..k111111111k....",
                  "..k1<<<<<<<1k....",
                  "kkk111111111kkkkk",
                  "k1111111111111111k",
                  ".kk/kk0000k/kkkkk.",
                  "...k/0000º0k......",
                  "...k/00o00ok......",
                  "...k/0000009k.....",
                  "...k//00!009k.....",
                  "....k/k0009k......",
                  ".....kkk99k......."]

def ottavio():
    """Ottavia dibujada a mano, con la Thompson: ver heroe_ottavio.py"""
    import heroe_ottavio
    return heroe_ottavio.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Mano de Oro
CABEZA_MANO = ["..k/k/k/kk.....",
               ".k//\\//\\//k....",
               "k//\\//\\///\\k...",
               "k/\\//\\//\\//k...",
               "k//\\/0000//k...",
               ".k//00000ª0k...",
               ".k/000o00o0k...",
               "..k000000009k..",
               "..k00~~~~~0k...",
               "...k00000k.....",
               "....kkkkk......"]

def mano_de_oro():
    """Mano de Oro dibujado a mano, con sable y guantelete: ver heroe_mano_de_oro.py"""
    import heroe_mano_de_oro
    return heroe_mano_de_oro.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Ilvaren Brasalba
CABEZA_BRASA = ["...kkkkkk...",
                "..kºººº$$k..",
                ".kºººº$$$$k.",
                "kºººº$$$$$k.",
                "kºººº$o$$o$k",
                "kºººº$$$$$)k",
                ".kºººº$$$$k.",
                "..kºº$$$)k..",
                "...kk$$)k...",
                ".....kkk...."]

def brasa():
    """Brasalba dibujado a mano: ver heroe_brasa.py"""
    import heroe_brasa
    return heroe_brasa.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Maese Croacio Verruguilla
CABEZA_RANA = ["...kkk....kkk....",
               "..kÁ\"Ák..kÁ\"Ák...",
               "..kÁ\"\"kkkkÁ\"\"k...",
               ".kóóóLLLLLLLóók..",
               "kóóóóóóóóóóóóóúk.",
               "kóÑóóóóóóóóóóúúk.",
               "kóóóóóóóóóóóóúúk.",
               "kúóóóóóóóóóóúúúk.",
               ".kkkkkkkkkkkkkkk.",
               ".kúúúúúúúúúúúúñk.",
               "..kúúúúúúúúúúñk..",
               "...kkkkkkkkkkk..."]

def humores():
    """Verruguilla dibujado a mano: ver heroe_humores.py"""
    import heroe_humores
    return heroe_humores.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Custodia Aldenvar (el Umbral)
CAPUCHA_UMBRAL = ["....kkkkkk....",
                  "...k~~~~~^k...",
                  "..k~~~~~~^^k..",
                  ".k~~~^^^^^^^k.",
                  ".k~~^ÊÊÊÊÊ^k..",
                  ".k~^ÊÊoÊÊo^k..",
                  ".k~^ÊÊÊÊÊÁ^k..",
                  ".k~^ÊÊÁÁÊÁ^k..",
                  ".k~~^ÊÊÊÁ^^k..",
                  "..k~~^ÁÁ^^k...",
                  "...kk~~^^kk...",
                  ".....kkkk....."]

def umbral():
    """Aldenvar dibujada a mano: ver heroe_umbral.py"""
    import heroe_umbral
    return heroe_umbral.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- El Vigilante
YELMO_VIGILANTE = ["...kkkkkkk...",
                   "..k[[[]]]];k..",
                   ".k[[[]]]]];;k.",
                   ".k[[[g]]]];;k.",
                   ".k[[[g]]]];;k.",
                   ".k[[kkkkkkk;k.",
                   ".k[[kgogogk;k.",
                   ".k[[kkkkkkk;k.",
                   ".k[[[g]]]];;k.",
                   ".k[[[g]]]];;k.",
                   "..k[[[]]];;k..",
                   "...kkkkkkkk..."]

def vigilante():
    """El Vigilante dibujado a mano: ver heroe_vigilante.py"""
    import heroe_vigilante
    return heroe_vigilante.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Genichiro Nakamuro
MASCARA_GENICHIRO = ["..kkkkkkkkk...",
                     ".k!!!!!!!??k..",
                     "k!!!!!!!!???k.",
                     "k!!k(k!!(k??k.",
                     "k!!!kk!!!kk?k.",
                     "k!!!!!!!!!!??k",
                     "k!!*!*!*!*!?k.",
                     ".k?*k*k*k*k?k.",
                     ".k??!!!!!!??k.",
                     "..k??????k?k..",
                     "...kkkkkkkk..."]

def genichiro():
    """Genichiro dibujado a mano: ver heroe_genichiro.py"""
    import heroe_genichiro
    return heroe_genichiro.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Capitana Dientesal
CABEZA_DIENTESAL = [".k......kkkk.....",
                    "kk....kk1111kk...",
                    "k1k.kk11111111kk.",
                    "k11k1111111111111k",
                    ".k111111gg1111111k",
                    "..kkkkkkkkkkkkkkk.",
                    "...kÍÍÍÍÍÍÍk......",
                    "...kÍÔÍÍo!ÍÓk.....",
                    "...kÍÍÍÍÍÍÓk......",
                    "...kÓÍÓÍÍÓÓk......",
                    "....kkkkkkk......."]

def dientesal():
    """Dientesal dibujada a mano: ver heroe_dientesal.py"""
    import heroe_dientesal
    return heroe_dientesal.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Reinhardt Shield
CABEZA_REINHARDT = ["...kkkkkkk...",
                    "..kÛÚÚÚÚÚÙk..",
                    ".kÛÚÚÚÚÚÚÙÙk.",
                    ".kÚÚ$$$$$ÚÙk.",
                    ".kÚ$$kk$$$Ùk.",
                    ".kÚ$$kk$o$)k.",
                    ".kÚ$$$$$$$)k.",
                    ".kÚÚ$ÚÚÚ$ÚÙk.",
                    ".kÚÚÚÚÚÚÚÚÙk.",
                    "..kÚÚÙÚÚÙÙk..",
                    "...kÙÙÙÙÙk...",
                    "....kkkkk...."]

def reinhardt():
    """Reinhardt dibujado a mano: ver heroe_reinhardt.py"""
    import heroe_reinhardt
    return heroe_reinhardt.fotos(sys.modules[__name__])

# ============================================================================================= los gigantes (2×2)
GW, GH, GS = 96, 86, 82          # el lienzo de un gigante (unas dos casillas de ancho) y su suelo

GDY = 12                         # los gigantes se dibujan bajados: sitio arriba para los cuernos, las alas y los saltos
class LienzoGigante(Lienzo):
    """un lienzo más alto que baja todo lo dibujado GDY píxeles (piezas, raíces de los miembros y efectos)"""
    def pon(self, x, y, c, p): Lienzo.pon(self, x, y + GDY, c, p)
    def poli(self, puntos, c, p, sombra=None):
        Lienzo.poli(self, [(x, y) for x, y in puntos], c, p, sombra)
    def imagen(self, *a, **k):
        if getattr(self, "efectos", None): self.efectos = [(x, y + GDY, col, al) for (x, y, col, al) in self.efectos]
        self.raiz = {q: (v[0], v[1] + GDY) for q, v in self.raiz.items()}
        return Lienzo.imagen(self, *a, **k)

def gigante(clave, ojo, dibujar):
    _AHORA[0] = clave; fotos = {}
    for f in TODOS:
        c = LienzoGigante(GW, GH + GDY, ojo, EQ); c.fuerte = ("brazo", "garra", "puno", "cola", "ala", "pata", "guadana", "espada")
        n0, m0 = len(EF.CHOQUES_FX), len(CHOQUES)
        dibujar(c, f); fotos[f] = c.imagen()
        if len(EF.CHOQUES_FX) > n0: GIG_FX.append((clave, f, "efecto", len(EF.CHOQUES_FX) - n0))
        if len(CHOQUES) > m0: GIG_FX.append((clave, f, sorted(set(p for _, p, _ in CHOQUES[m0:]))))
    return fotos
GIG_FX = []

def guadana(c, base, a, largo, curva, cols, pieza, ancho=3.2):
    """una hoja curva de hueso: sale de base con el ángulo a y se va doblando (curva > 0, hacia abajo); gruesa en la base,
    fina y afilada en la punta, con el filo claro por dentro"""
    x, y = base; pts = []
    for k in range(largo + 1):
        t = k / largo; aa = a + curva * t * t
        pts.append((x, y)); x += math.cos(aa); y += math.sin(aa)
    for k, (px, py) in enumerate(pts):
        t = k / largo; w = ancho * (1 - t * 0.85)
        aa = a + curva * t * t; nx, ny = -math.sin(aa), math.cos(aa)
        j = -w / 2
        while j <= w / 2:
            c.pon(px + nx * j, py + ny * j, cols[0] if j > w / 2 - 1 else (cols[1] if j > -w / 4 else cols[2]), pieza); j += 0.5
    return pts[-1]

def ovalo_seg(c, cx, cy, rx, ry, cols, pieza, rayas=0, rot=0.0):
    """un óvalo de quitina con su luz arriba a la izquierda y, si rayas, segmentos oscuros"""
    ca, sa = math.cos(rot), math.sin(rot)
    for y in range(int(cy - max(rx, ry)) - 1, int(cy + max(rx, ry)) + 2):
        for x in range(int(cx - max(rx, ry)) - 1, int(cx + max(rx, ry)) + 2):
            dx, dy = x - cx, y - cy; u, v = (dx * ca + dy * sa) / rx, (-dx * sa + dy * ca) / ry; d = u * u + v * v
            if d > 1: continue
            l = -(u * 0.55 + v * 0.8) + (1 - d) * 0.3
            k = cols[0] if l > 0.45 else (cols[1] if l > -0.25 else cols[2])
            if rayas and int(round(u * rayas + 50)) % 2 == 0 and abs(u) < 0.95 and d < 0.9: k = cols[2]
            c.pon(x, y, k, pieza)

# --------------------------------------------------------------------------------------------- Zaphar
HUESO = ("*", "+", "-"); VIOLETA = ("«", "<", ">")
def zaphar():
    """Zaphar dibujado pieza a pieza con poses por fotograma: ver heroe_zaphar.py"""
    import heroe_zaphar
    return heroe_zaphar.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Ebonrabia
PELO_E = ("1", "2", "3")
def ebonrabia():
    """Ebonrabia dibujado pieza a pieza con poses por fotograma: ver heroe_ebonrabia.py"""
    import heroe_ebonrabia
    return heroe_ebonrabia.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- el Primer Engranaje
def viga(c, a, b, ancho, cols, pieza):
    """un tramo de mecha: una viga de lados rectos y extremos cortados (sin redondear), luz a un lado, sombra al otro y la
    junta oscura en cada extremo"""
    dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy or 1; L = math.sqrt(L2); nx, ny = -dy / L, dx / L
    if nx + ny < 0: nx, ny = -nx, -ny
    r = ancho / 2
    for y in range(int(min(a[1], b[1]) - r - 2), int(max(a[1], b[1]) + r + 2)):
        for x in range(int(min(a[0], b[0]) - r - 2), int(max(a[0], b[0]) + r + 2)):
            t = ((x - a[0]) * dx + (y - a[1]) * dy) / L2
            if t < 0 or t > 1: continue
            d = (x - a[0]) * nx + (y - a[1]) * ny
            if abs(d) > r: continue
            k = cols[2] if d > r * 0.35 else (cols[0] if d < -r * 0.4 else cols[1])
            if t * L < 1 or (1 - t) * L < 1: k = cols[3] if len(cols) > 3 else cols[2]
            c.pon(x, y, k, pieza)

def placa(c, pts, cols, pieza, luz_arriba=True):
    """una plancha de mecha: polígono plano con el canto claro arriba a la izquierda y la sombra abajo a la derecha"""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    c.poli(pts, cols[1], pieza, lambda x, y: cols[0] if (y - y0) < 1.5 or (x - x0) < 1.5 else (cols[2] if (y1 - y) < 1.5 or (x1 - x) < 1.5 else cols[1]))

ROJO_M, VERDE_M, NEGRO_M, BLANCO_M, GRIS_M, ORO_M = ("¡", "!", "?", "3"), ("Ñ", "ó", "ú", "3"), ("¬", "#", "@", "3"), ("~", "^", "Ê", "3"), ("[", "]", ";", "·"), ("(", "g", "¿", "j")
def engranaje():
    """El Primer Engranaje dibujado pieza a pieza con poses por fotograma: ver heroe_engranaje.py"""
    import heroe_engranaje
    return heroe_engranaje.fotos(sys.modules[__name__])

# --------------------------------------------------------------------------------------------- Rykerd, el Imperdonable
PIEL_R = ("Ü", "ç", "Ç"); OSCURO_R = ("ç", "Ç", "ü")
def rykerd():
    """Rykerd dibujado pieza a pieza con poses por fotograma: ver heroe_rykerd.py"""
    import heroe_rykerd
    return heroe_rykerd.fotos(sys.modules[__name__])

TROPAS = [("adam", "Adam Kovacs", adam), ("ceniciento", "El Ceniciento", ceniciento), ("ottavio", "Doña Ottavia Umbral", ottavio),
          ("mano_de_oro", "Mano de Oro", mano_de_oro), ("brasa", "Ilvaren Brasalba", brasa), ("humores", "Maese Croacio Verruguilla", humores),
          ("umbral", "Custodia Aldenvar", umbral), ("vigilante", "El Vigilante", vigilante), ("genichiro", "Genichiro Nakamuro", genichiro),
          ("dientesal", "Capitana Dientesal", dientesal), ("reinhardt", "Reinhardt Shield", reinhardt), ("zaphar", "Zaphar (2×2)", zaphar),
          ("ebonrabia", "Ebonrabia (2×2)", ebonrabia), ("engranaje", "Primer Engranaje (2×2)", engranaje), ("rykerd", "Rykerd (2×2)", rykerd)]


def hoja_heroes(lista, nombre="anim_heroes.png"):
    E = 4; ancho = max(im.width for _, _, fo in lista for im in fo.values())
    altos = [max(im.height for im in fo.values()) for _, _, fo in lista]; ys = [sum(a + 8 for a in altos[:k]) for k in range(len(altos))]
    Hh = Image.new("RGBA", ((ancho + 4) * len(TODOS) * E, (sum(a + 8 for a in altos) + 6) * E), (70, 84, 66, 255)); dr = ImageDraw.Draw(Hh)
    for i, f in enumerate(TODOS): dr.text((i * (ancho + 4) * E + 4, 2), f, fill=(255, 255, 200))
    for j, (clave, nom, fo) in enumerate(lista):
        for i, f in enumerate(TODOS):
            im = fo[f].resize((fo[f].width * E, fo[f].height * E), Image.NEAREST)
            Hh.alpha_composite(im, (i * (ancho + 4) * E, (ys[j] + 6) * E + (altos[j] - fo[f].height) * E))
        dr.text((2, (ys[j] + 6) * E + 2), nom, fill=(255, 255, 255))
    Hh.save(os.path.join(HOJAS, nombre))
    for clave, nom, fo in lista:
        orden = ["idle", "w1", "idle", "w2"] * 2 + ["idle", "a0", "a1", "a2", "a2", "idle"] + ["h1a", "h1b", "h1c", "h1c", "idle", "h2a", "h2b", "h2c", "h2c", "idle"]
        dur = [160] * 8 + [300, 240, 90, 260, 140, 300] + [300, 200, 280, 200, 320, 300, 200, 280, 200, 320]
        cuadros = []
        for f in orden:
            im = fo[f]; fondo = Image.new("RGBA", (im.width * 5, im.height * 5), (70, 84, 66, 255)); fondo.alpha_composite(im.resize((im.width * 5, im.height * 5), Image.NEAREST)); cuadros.append(fondo.convert("RGB"))
        cuadros[0].save(os.path.join(HOJAS, "anim_heroes_%s.gif" % clave), save_all=True, append_images=cuadros[1:], duration=dur, loop=0)


if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = []
    for k, n, f in TROPAS:
        if pedidos and k not in pedidos: continue
        _AHORA[0] = k; lista.append((k, n, f()))
    hoja_heroes(lista, "anim_heroes.png" if not pedidos else "anim_heroes_prueba.png")
    if CHOQUES:
        from collections import Counter
        print("pisan la cabeza:", dict(Counter((h, p) for h, p, _ in CHOQUES)))
    print("ok", FAC, [k for k, _, _ in lista])
