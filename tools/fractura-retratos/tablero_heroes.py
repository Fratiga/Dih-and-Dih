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
    """Adam dibujado a mano, pieza a pieza: ver heroe_adam.py (la versión de tubos queda en adam_tubos)"""
    import heroe_adam
    return heroe_adam.fotos(sys.modules[__name__])

def adam_tubos():
    """Adam Kovacs, capitán de los Caballeros del Reino: armadura de placas plateada con filos verde azulado, el gran
    penacho verde que cae hacia atrás, la capa del mismo color y la hoja de acebo en el pecho; el mandoble. En reposo,
    de vigilia: la espada clavada delante, punta abajo, las dos manos sobre la cruz."""
    S = Heroe(clave="adam", ojo=(150, 255, 230), pierna=("[", "]", ";"), bota=(";", "·"), manga=("[", "]", ";"), mano=("]", ";"), muslo=6, espin=5, brazo=5, antebr=4, cabeza=YELMO_ADAM)
    DETRAS = ("a0",)                          # en la preparación la hoja va por detrás de la cabeza, a la espalda
    def capa(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        hombrera(c, mas(P["ht"], (0, -1)), 3.6, 3.2, "[", "]", ";", "hombrera_t")    # la hombrera de atrás asoma tras el cuerpo
        o = {"w1": 2, "w2": 1, "a0": -2, "a1": 3, "a2": 4, "h2b": 2, "h2c": 3}.get(f, 0)
        c.poli([(nx - 6, ny + 1), (nx + 2, ny + 1), (cx - 1, cy + 6), (cx - 4 - o, SU - 3), (cx - 12 - o * 2, SU - 4), (nx - 11 - o, ny + 14)], "%", "capa",
               lambda x, y: "|" if y > SU - 7 else ("&" if x < nx - 6 else "%"))
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 17, 10, "%", "&", osc="|", luz="%")                          # la sobreveste verde azulada
        c.poli([(nx - 5, ny), (nx + 4, ny), (nx + 3, ny + 3), (nx - 4, ny + 3)], "]", "gola", lambda x, y: "[" if y == ny else ("]" if x < nx else ";"))
        for (dx, dy, k) in ((0, 7, ":"), (-1, 6, ":"), (1, 6, ":"), (-1, 8, ":"), (1, 8, ":"), (0, 9, "'"), (0, 5, ":"), (-2, 7, "'"), (2, 7, "'"), (0, 7, "!")):
            c.pon(nx + dx, ny + dy, k, "_acebo")                                     # la hoja de acebo, con su baya roja
        c.linea((nx - 6, ny + 4), (nx - 6, cy - 2), "[", "_filo"); c.linea((nx + 7, ny + 5), (cx + 5, cy - 2), ";", "_filo")
        c.linea((cx - 6, cy - 1), (cx + 5, cy - 2), "L", "_cinto"); c.linea((cx - 6, cy), (cx + 5, cy - 1), "l", "_cinto"); c.pon(cx, cy - 1, "g", "_cinto")
    def faldon(c, P, f):
        (cx, cy) = P["cad"]
        for i, x in enumerate((cx - 5, cx - 1, cx + 3)):                          # las escarcelas, por encima de los muslos
            c.poli([(x, cy - 1), (x + 4, cy - 1), (x + 4, cy + 4), (x, cy + 5)], "[", "faldon", lambda X, Y: "[" if Y < cy + 2 else ";")
        for k in ("rt", "rd"):                                                      # las rodilleras
            x, y = P[k]; c.rejilla(int(x) - 2, int(y) - 2, [".]].", "][[;", ";[];", ".;;."], "_rodillera" + k)
    def pelo(c, P, f):                                                              # el penacho, que cae hacia atrás y ondea
        (nx, ny) = P["cue"]; top = ny - 12
        o = {"w1": 1, "w2": 2, "a1": 3, "a2": 3, "a0": -1}.get(f, 0)
        c.poli([(nx - 1, top - 1), (nx + 2, top - 2), (nx - 3, top - 4), (nx - 9 - o, top - 1), (nx - 13 - o, top + 5), (nx - 11 - o, top + 9), (nx - 7, top + 4), (nx - 3, top + 1)], "%", "penacho",
               lambda x, y: "&" if y > top + 3 else "%")
    def espada(c, P, f):
        A = {"idle": 1.57, "a0": -2.55, "a1": -0.35, "a2": 0.75, "h1a": -1.57, "h1b": -1.57, "h1c": -1.57, "h2a": -1.25, "h2b": -1.15, "h2c": -1.15}
        a = A.get(f, 1.57); m = P["md"]
        if f in ("w1", "w2"): a = 1.57
        tip = mandoble(c, (m[0] - (1 if a > 0 else 0), m[1]), a, 24 if f not in ("idle", "w1", "w2") else 22, brillo=f in ("h2b", "h2c"))
        if f == "a1": EF.media_luna(c, (m[0] - 4, m[1] + 4), 22, a - 1.6, a + 0.2, 4)
        if f == "a2": EF.impacto(c, tip[0], tip[1], 6); EF.humo(c, (tip[0] + 2, SU - 1), 3, semilla=4, cols=POLVO, fuerza=170)
        if f == "h2b": EF.brillo(c, tip, 4, EF.ORO[0], 230)
        if f == "h2c":
            EF.brillo(c, tip, 5, EF.ORO[0], 255); aro(c, P["cad"][0] + 2, SU, 22, 5, cols=EF.ORO); motas(c, (P["cad"][0] + 2, SU - 6), 14, 18, cols=EF.ORO, semilla=3, sube=10)
        if f == "h1b": aro(c, P["cad"][0] + 2, SU, 14, 3.5, cols=(EF.BLANCO, (214, 228, 236), (150, 170, 186)))
        if f == "h1c": aro(c, P["cad"][0] + 2, SU, 22, 5, cols=(EF.BLANCO, (214, 228, 236), (150, 170, 186))); motas(c, (P["cad"][0] + 2, SU - 4), 10, 20, cols=(EF.BLANCO, (190, 210, 224)), semilla=5, sube=6)
    S.capa = capa; S.torso = torso; S.faldon = faldon; S.pelo = pelo
    S.arma = lambda c, P, f: None if f in DETRAS else espada(c, P, f)
    S.detras = lambda c, P, f: espada(c, P, f) if f in DETRAS else None
    def encima(c, P, f):                                                            # las hombreras y, de vigilia, la mano de atrás sobre la cruz
        hombrera(c, mas(P["hd"], (0, -1)), 4.2, 3.4, "[", "]", ";", "hombrera_d")
        if f in ("idle", "w1", "w2", "h1a", "h1b", "h1c", "a1", "a2", "h2a", "h2b", "h2c"): puno(c, P["mt"], "]", ";", "mano_t_encima")
    S.encima = encima
    B = dict(cad=(27, 35), cue=(28, 19), pt=(21, 60), pd=(34, 60))
    POSES = {"idle": dict(B, mt=(36, 28), md=(38, 29)),
             "a0": dict(cad=(25, 36), cue=(25, 20), pt=(18, 60), pd=(33, 60), mt=(21, 24), md=(24, 23), cab=(-1, 0)),
             "a1": dict(cad=(29, 35), cue=(31, 19), pt=(20, 60), pd=(38, 60), mt=(39, 22), md=(42, 22)),
             "a2": dict(cad=(31, 37), cue=(35, 22), pt=(19, 60), pd=(42, 60), mt=(39, 33), md=(42, 34)),
             "h1a": dict(B, mt=(38, 32), md=(41, 31)), "h1b": dict(B, cad=(27, 38), mt=(38, 31), md=(41, 30)), "h1c": dict(B, cad=(27, 38), mt=(38, 31), md=(41, 30)),
             "h2a": dict(B, cue=(28, 21), mt=(36, 21), md=(39, 20)), "h2b": dict(B, cue=(28, 19), mt=(37, 20), md=(40, 19)),
             "h2c": dict(B, cue=(28, 19), mt=(37, 20), md=(40, 19))}
    return heroe(S, POSES)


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
    """El Ceniciento dibujado a mano: ver heroe_ceniciento.py (la versión de tubos queda en ceniciento_tubos)"""
    import heroe_ceniciento
    return heroe_ceniciento.fotos(sys.modules[__name__])

def ceniciento_tubos():
    """El Ceniciento, Mano de Ceniza Coronada: un rey quemado, alto y ancho, de yelmo de cubo con rendijas y la corona
    de puntas que arde; el cuerpo de ceniza apelmazada en bloques, como un muro que se resquebraja, y las dos manos en
    llamas. Sin arma: el fuego es su arma. Anda pesado, con los brazos separados del cuerpo."""
    S = Heroe(clave="ceniciento", ojo=(255, 150, 60), pierna=("{", "}", "="), bota=("=", "8"), manga=("{", "}", "="), mano=("ç", "Ç"),
              muslo=7, espin=6, brazo=6, antebr=5, cabeza=YELMO_CENIZA, hombro_d=(5, 4), hombro_t=(-6, 4))
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 20, 12, "{", "}", osc="=", luz="{")
        for j in range(ny + 3, cy, 3):                                             # los bloques de ceniza, con sus juntas
            c.linea((nx - 9 + (j % 2), j), (nx + 8, j), "=", "_junta")
            for x in range(nx - 8 + ((j // 3) % 2) * 2, nx + 9, 4): c.pon(x, j + 1, "=", "_junta"); c.pon(x, j + 2, "=", "_junta")
        for (dx, dy) in ((-3, 6), (2, 10), (-1, 14)): EF.fx(c, nx + dx, ny + dy, EF.FUEGO[1], 200)   # brasas en las grietas
    def faldon(c, P, f):
        (cx, cy) = P["cad"]
        c.poli([(cx - 7, cy - 1), (cx + 6, cy - 1), (cx + 7, cy + 5), (cx + 2, cy + 7), (cx - 3, cy + 5), (cx - 8, cy + 6)], "}", "faldon", lambda x, y: "=" if y > cy + 3 else "}")
    def pelo(c, P, f):                                                              # la corona de puntas, ardiendo
        (nx, ny) = P["cue"]; top = ny - 13 + P.get("cab", (0, 0))[1]; cx0 = nx + P.get("cab", (0, 0))[0]
        for k, dx in enumerate((-5, -2, 1, 4)):
            c.linea((cx0 + dx, top + 1), (cx0 + dx - 1, top - 3 - (k % 2)), "¿", "cuernos"); c.pon(cx0 + dx - 1, top - 3 - (k % 2), "(", "cuernos")
        for k, dx in enumerate((-5, -1, 3)): EF.llamas(c, (cx0 + dx, top - 4), -math.pi / 2, 4 + (k + {"w1": 1, "a1": 2}.get(f, 0)) % 3, semilla=k + len(f))
    def efecto(c, P, f):
        md, mt = P["md"], P["mt"]
        if f not in ("a1", "a2", "h1b", "h1c", "h2b", "h2c"):                      # las manos arden siempre
            EF.llamas(c, (md[0], md[1] - 2), -math.pi / 2, 4, semilla=3); EF.llamas(c, (mt[0], mt[1] - 2), -math.pi / 2, 3, semilla=5)
        if f == "a0": EF.brillo(c, (md[0], md[1] - 3), 3, EF.FUEGO[0], 220)
        if f == "a1": EF.llamas(c, (md[0] + 2, md[1]), 0.0, 14, semilla=7); EF.brillo(c, (md[0] + 1, md[1]), 3, EF.FUEGO[0], 240)
        if f == "a2":
            EF.llamas(c, (md[0] + 2, md[1]), 0.05, 10, semilla=8); EF.impacto(c, md[0] + 14, md[1] + 1, 6, cols=EF.FUEGO)
            for (dx, se) in ((10, 3), (16, 4)): EF.humo(c, (md[0] + dx, md[1] - 3), 3, semilla=se, fuerza=160)
        V = EF.VERDE
        if f == "h1a": EF.brillo(c, md, 3, V[0], 200)
        if f in ("h1b", "h1c"):                                                     # Volved: las manos de hueso salen del suelo con fuego verde
            for k, x in enumerate((44, 51) if f == "h1b" else (42, 48, 54)):
                c.linea((x, SU), (x, SU - 5), "*", "_hueso"); c.linea((x - 1, SU - 5), (x - 2, SU - 7), "*", "_hueso"); c.linea((x + 1, SU - 5), (x + 2, SU - 7), "*", "_hueso"); c.pon(x, SU - 7, "*", "_hueso")
                EF.llamas(c, (x, SU - 7), -math.pi / 2, 5, semilla=k + 2, cols=V)
            EF.humo(c, (md[0], SU - 1), 2.5, semilla=4, cols=POLVO, fuerza=150)
        if f == "h2a": EF.brillo(c, md, 3, EF.FUEGO[0], 200); EF.brillo(c, mt, 3, EF.FUEGO[0], 200)
        if f in ("h2b", "h2c"):                                                     # Marea de ceniza: una ola de ceniza y brasas que avanza
            for k in range(5 if f == "h2b" else 8):
                EF.humo(c, (P["cad"][0] + 6 + k * 4, SU - 3 - (k % 2) * 2), 3, semilla=k + 1, cols=((150, 140, 130), (110, 102, 96), (74, 68, 64)), fuerza=200)
            motas(c, (P["cad"][0] + 18, SU - 10), 10, 14, cols=EF.FUEGO, semilla=9, sube=8)
    S.torso = torso; S.faldon = faldon; S.pelo = pelo; S.efecto = efecto
    S.encima = lambda c, P, f: (hombrera(c, mas(P["hd"], (1, 1)), 4.2, 3.2, "{", "}", "=", "hombrera_d"))
    B = dict(cad=(28, 35), cue=(28, 20), pt=(20, 60), pd=(36, 60))
    POSES = {"idle": dict(B, mt=(17, 37), md=(40, 36)),
             "a0": dict(cad=(26, 36), cue=(25, 21), pt=(18, 60), pd=(34, 60), mt=(16, 36), md=(25, 31)),
             "a1": dict(cad=(30, 35), cue=(33, 20), pt=(20, 60), pd=(40, 60), mt=(20, 36), md=(45, 26)),
             "a2": dict(cad=(31, 36), cue=(35, 21), pt=(20, 60), pd=(41, 60), mt=(22, 36), md=(46, 27)),
             "h1a": dict(B, cad=(28, 38), cue=(30, 23), mt=(18, 40), md=(40, 44)),
             "h1b": dict(cad=(28, 44), cue=(32, 28), pt=(18, 60), pd=(38, 60), mt=(20, 46), md=(40, 56)),
             "h1c": dict(cad=(28, 44), cue=(32, 28), pt=(18, 60), pd=(38, 60), mt=(20, 46), md=(40, 56)),
             "h2a": dict(B, mt=(20, 32), md=(36, 32)), "h2b": dict(B, mt=(13, 28), md=(44, 26)), "h2c": dict(B, cad=(29, 35), cue=(30, 20), mt=(13, 27), md=(46, 25))}
    return heroe(S, POSES)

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
    """Ottavia dibujada a mano, con la Thompson: ver heroe_ottavio.py (la versión de tubos queda en ottavio_tubos)"""
    import heroe_ottavio
    return heroe_ottavio.fotos(sys.modules[__name__])

def ottavio_tubos():
    """Doña Ottavia Umbral, dueña del Mercado de las Sombras: sombrero de ala ancha con la cinta violeta y una pluma,
    la melena oscura por la espalda, el abrigo negro largo y abierto sobre la blusa clara, el abanico de naipes en la
    mano. De pie con un brazo en jarras, cargando el peso en una pierna: no necesita ponerse en guardia."""
    S = Heroe(clave="ottavio", ojo=(220, 120, 255), pierna=("#", "@"), bota=("@", "3"), manga=("¬", "#", "@"), mano=("0", "9"),
              muslo=5, espin=4, brazo=4, antebr=3, cabeza=CABEZA_OTTAVIA, hombro_d=(3, 4), hombro_t=(-4, 4), cabeza_d=(1, 0))
    def capa(c, P, f):                                                              # la melena cae por la espalda
        (nx, ny) = P["cue"]
        c.poli([(nx - 3, ny - 6), (nx - 8, ny - 4), (nx - 10, ny + 6), (nx - 7, ny + 10), (nx - 3, ny + 4)], "/", "pelo", lambda x, y: "\\" if x < nx - 7 else "/")
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 13, 8, "#", "@", osc="3", luz="¬")
        c.poli([(nx - 2, ny), (nx + 3, ny), (cx + 2, cy - 2), (cx - 1, cy - 2)], "~", "blusa", lambda x, y: "~" if x < nx + 1 else "^")
        c.pon(nx, ny + 2, "<", "_lazo"); c.pon(nx + 1, ny + 2, "<", "_lazo"); c.pon(nx - 1, ny + 3, "«", "_lazo")
        c.linea((cx - 4, cy - 2), (cx + 4, cy - 3), "3", "_cinto")
    def faldon(c, P, f):                                                            # el abrigo largo, abierto, que llega a la rodilla y se mueve
        (cx, cy) = P["cad"]; o = {"w1": 2, "w2": -1, "a1": 3, "a2": 3, "h2b": 6, "h2c": 8}.get(f, 0)
        c.poli([(cx - 5, cy - 3), (cx - 1, cy - 2), (cx - 2, cy + 12), (cx - 9 - o, cy + 13), (cx - 8, cy + 4)], "#", "abrigo_t", lambda x, y: "@" if x < cx - 6 else "#")
        c.poli([(cx + 2, cy - 3), (cx + 5, cy - 3), (cx + 8 + o // 2, cy + 12), (cx + 2, cy + 12)], "#", "abrigo_d", lambda x, y: "@" if x > cx + 5 else "#")
    def pelo(c, P, f):                                                              # la pluma del sombrero
        (nx, ny) = P["cue"]; top = ny - 12
        c.linea((nx - 2, top + 2), (nx - 8, top - 3), "<", "penacho"); c.linea((nx - 3, top + 3), (nx - 9, top - 1), "«", "penacho"); c.pon(nx - 9, top - 3, "«", "penacho")
    def naipes(c, m, abre=1, pieza="arma"):
        for k in range(3):                                                          # el abanico de naipes
            a = -2.1 + k * 0.35 * abre; ux, uy = math.cos(a), math.sin(a)
            for t in range(1, 5): c.pon(m[0] + ux * t, m[1] + uy * t, "~" if t < 4 else "!", pieza); c.pon(m[0] + ux * t + 1, m[1] + uy * t, "^", pieza)
    def arma(c, P, f):
        m = P["md"]
        if f in ("idle", "w1", "w2", "a0", "h2a"): naipes(c, m)
        def naipe(x, y):                                                           # un naipe en vuelo, de canto, con su filo violeta
            for (dx, dy, col) in ((0, 0, EF.BLANCO), (1, 0, (200, 190, 200)), (2, 0, (200, 190, 200)), (1, 1, (180, 60, 60)), (3, 0, (210, 160, 255))): EF.fx(c, x + dx, y + dy, col)
        if f == "a1":                                                               # a distancia: los tres naipes salen en abanico
            for k in range(3): naipe(m[0] + 8 + k * 5, m[1] - 4 + k * 2)
            EF.velocidad(c, (m[0] + 7, m[1] - 2), 0.1, 10, 2, col=(220, 190, 255))
        if f == "a2":                                                               # y se clavan lejos, con el corte de sombra
            x0 = m[0] + 24
            for k in range(3): naipe(x0 + k * 2, m[1] - 4 + k * 3); EF.fx(c, x0 - 3 + k * 2, m[1] - 4 + k * 3, (190, 130, 240), 160)
            EF.media_luna(c, (x0 + 3, m[1] - 1), 5, -1.2, 0.8, 2, cols=((240, 220, 255), (190, 130, 240), (120, 60, 180)))
        if f in ("h1a", "h1b", "h1c"):                                              # Una oferta: tiende la bolsa
            c.rejilla(int(m[0]) - 1, int(m[1]) - 4, [".kk.", "kLLk", "LlLL", "kLLk"], "bolsa")
            if f != "h1a": motas(c, (m[0] + 2, m[1] - 6), 6 if f == "h1b" else 10, 6, cols=EF.ORO, semilla=4, sube=4); EF.brillo(c, (m[0] + 1, m[1] - 5), 2.5, EF.ORO[0], 200)
        if f in ("h2b", "h2c"):                                                     # La noche es nuestra: la envuelve la sombra
            for k in range(6 if f == "h2b" else 9):
                EF.humo(c, (P["cad"][0] - 12 + k * 4, SU - 6 - (k % 3) * 6), 3.5, semilla=k + 2, cols=((150, 100, 200), (90, 50, 140), (50, 26, 80)), fuerza=170)
    S.capa = capa; S.torso = torso; S.faldon = faldon; S.pelo = pelo; S.arma = arma
    B = dict(cad=(27, 36), cue=(28, 21), pt=(23, 60), pd=(33, 60))
    POSES = {"idle": dict(B, mt=(22, 33), md=(37, 26)),
             "a0": dict(B, cue=(26, 21), mt=(22, 33), md=(31, 24)),
             "a1": dict(B, cad=(28, 36), cue=(31, 21), pd=(37, 60), mt=(22, 33), md=(42, 25)),
             "a2": dict(B, cad=(29, 36), cue=(32, 22), pd=(38, 60), mt=(22, 34), md=(43, 27)),
             "h1a": dict(B, mt=(22, 33), md=(37, 30)), "h1b": dict(B, cue=(29, 21), mt=(22, 33), md=(41, 29)), "h1c": dict(B, cue=(29, 21), mt=(22, 33), md=(41, 29)),
             "h2a": dict(B, mt=(22, 33), md=(36, 27)), "h2b": dict(B, mt=(14, 30), md=(41, 29)), "h2c": dict(B, mt=(13, 29), md=(43, 28))}
    return heroe(S, POSES)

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
    """Mano de Oro dibujado a mano, con sable y guantelete: ver heroe_mano_de_oro.py (la versión de tubos queda en mano_de_oro_tubos)"""
    import heroe_mano_de_oro
    return heroe_mano_de_oro.fotos(sys.modules[__name__])

def mano_de_oro_tubos():
    """Mano de Oro, que ha servido y combatido contra casi todos: pelo negro rizado y revuelto, la sonrisa ancha, el
    pañuelo verde al cuello y la capa parda gastada; el brazo derecho es un guantelete de oro entero. En reposo enseña el
    puño de oro, chulesco, con la otra mano en el cinto."""
    S = Heroe(clave="mano_de_oro", ojo=(250, 210, 110), pierna=("L", "l", "e"), bota=("e", "3"), manga=("8", "»", "3"), mano=("0", "9"),
              manga_d=("g", "G", "j"), mano_d=("g", "j"), muslo=6, espin=5, brazo=5, antebr=5, cabeza=CABEZA_MANO)
    def capa(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]; o = {"w1": 2, "w2": 1, "a1": 3, "a2": 4}.get(f, 0)
        c.poli([(nx - 6, ny + 1), (nx + 3, ny + 1), (cx - 1, cy + 4), (cx - 5 - o, SU - 6), (cx - 11 - o, SU - 7), (nx - 10 - o, ny + 12)], "8", "capa", lambda x, y: "»" if x < nx - 7 else "8")
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 15, 10, "»", "8", osc="3", luz="»")
        c.poli([(nx - 5, ny - 1), (nx + 5, ny - 1), (nx + 4, ny + 3), (nx, ny + 5), (nx - 5, ny + 3)], ":", "panuelo", lambda x, y: ":" if x < nx else "'")
        c.linea((cx - 5, cy - 2), (cx + 5, cy - 3), "e", "_cinto"); c.pon(cx, cy - 2, "g", "_cinto")
    def encima(c, P, f):                                                            # los nudillos del guantelete
        m = P["md"]; c.pon(m[0] + 1, m[1] - 2, "(", "_nudillo"); c.pon(m[0] + 2, m[1] - 1, "(", "_nudillo")
        hombrera(c, mas(P["hd"], (0, -1)), 3.6, 3, "g", "G", "j", "hombrera_d")
    def efecto(c, P, f):
        m = P["md"]
        if f == "a1": EF.velocidad(c, (m[0] + 1, m[1]), 0.0, 10, 3, col=EF.ORO[0])
        if f == "a2": EF.impacto(c, m[0] + 4, m[1], 6, cols=EF.ORO); motas(c, (m[0] + 8, m[1]), 7, 6, cols=EF.ORO, semilla=3)
        if f == "h1b": EF.fx(c, m[0] + 1, m[1] - 8, EF.ORO[0]); EF.fx(c, m[0] + 2, m[1] - 8, EF.ORO[1]); EF.brillo(c, (m[0] + 1, m[1] - 8), 2, EF.ORO[0], 180)
        if f == "h1c": EF.fx(c, m[0] + 1, m[1] - 13, EF.ORO[0]); EF.fx(c, m[0] + 1, m[1] - 12, EF.ORO[1]); EF.brillo(c, (m[0] + 1, m[1] - 13), 3, EF.ORO[0], 220)
        if f in ("h2b", "h2c"):                                                     # Paga doble: llueven monedas en el área
            for k in range(8 if f == "h2b" else 14):
                x = P["cad"][0] + 6 + (k * 7) % 24; y = SU - 30 + (k * 11) % 28
                EF.fx(c, x, y, EF.ORO[0]); EF.fx(c, x + 1, y, EF.ORO[1]); EF.fx(c, x, y - 2, EF.ORO[2], 120)
            if f == "h2c": aro(c, P["cad"][0] + 16, SU, 14, 3.5, cols=EF.ORO)
    S.capa = capa; S.torso = torso; S.encima = encima; S.efecto = efecto
    B = dict(cad=(27, 36), cue=(28, 21), pt=(21, 60), pd=(34, 60))
    POSES = {"idle": dict(B, mt=(22, 34), md=(36, 24)),
             "a0": dict(cad=(25, 37), cue=(24, 22), pt=(18, 60), pd=(33, 60), mt=(20, 34), md=(26, 32)),
             "a1": dict(cad=(30, 36), cue=(33, 21), pt=(20, 60), pd=(40, 60), mt=(23, 34), md=(45, 25)),
             "a2": dict(cad=(31, 37), cue=(34, 22), pt=(20, 60), pd=(41, 60), mt=(24, 35), md=(46, 26)),
             "h1a": dict(B, mt=(22, 34), md=(37, 30)), "h1b": dict(B, mt=(22, 34), md=(38, 24)), "h1c": dict(B, cue=(28, 20), mt=(22, 34), md=(38, 23)),
             "h2a": dict(B, mt=(22, 34), md=(36, 28)), "h2b": dict(B, mt=(22, 34), md=(38, 23)), "h2c": dict(B, mt=(22, 34), md=(40, 22))}
    return heroe(S, POSES)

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
    """Brasalba dibujado a mano: ver heroe_brasa.py (la versión de tubos queda en brasa_tubos)"""
    import heroe_brasa
    return heroe_brasa.fotos(sys.modules[__name__])

def brasa_tubos():
    """Ilvaren Brasalba, del Colegio de la Brasa Viva: elfo pálido de orejas largas y la melena de fuego que se agita
    hacia atrás, la túnica parda oscura hasta los pies; la llama le arde en la palma. Erguido y quieto, la llama en alto
    delante del pecho, la otra mano a la espalda."""
    S = Heroe(clave="brasa", ojo=(255, 190, 70), pierna=("8", "»", "3"), bota=("3", "3"), manga=("8", "»", "3"), mano=("º", "$"),
              muslo=5, espin=4, brazo=4, antebr=3, cabeza=CABEZA_BRASA)
    def capa(c, P, f):                                                              # la melena de fuego, por detrás de la cabeza
        (nx, ny) = P["cue"]; o = {"w1": 1, "w2": 2, "a1": 3, "a2": 2, "h1b": 3, "h1c": 4}.get(f, 0)
        c.poli([(nx + 1, ny - 11), (nx - 4, ny - 13), (nx - 10 - o, ny - 9), (nx - 13 - o, ny - 2), (nx - 9, ny + 4), (nx - 4, ny - 2)], "á", "llamas_pelo",
               lambda x, y: "é" if y < ny - 9 else ("í" if x < nx - 9 else "á"))
        for k in range(3): EF.llamas(c, (nx - 11 - o + k * 2, ny - 6 - k * 3), math.pi + 0.5, 3, semilla=k + len(f))
    def torso(c, P, f):
        tronco(c, P, 13, 9, "»", "8", osc="3", luz="»")
        (nx, ny), (cx, cy) = P["cue"], P["cad"]; c.linea((nx, ny + 1), (cx, cy - 1), "3", "_cruce")
    def faldon(c, P, f):                                                            # la túnica larga hasta los pies
        (cx, cy) = P["cad"]; m = max(-2, min(2, round((P["pd"][0] - cx - 6) / 2)))
        c.poli([(cx - 6, cy - 2), (cx + 5, cy - 2), (cx + 9 + m, SU - 1), (cx + m, SU), (cx - 9 + m, SU - 1)], "»", "tunica", lambda x, y: "3" if y > SU - 3 else ("»" if x < cx else "8"))
    def pelo(c, P, f):                                                              # la oreja de elfo
        (nx, ny) = P["cue"]; c.linea((nx - 3, ny - 5), (nx - 6, ny - 9), "º", "_oreja"); c.pon(nx - 6, ny - 9, "$", "_oreja")
    def efecto(c, P, f):
        m = P["md"]; palma = (m[0] + 1, m[1] - 3)
        if f in ("idle", "w1", "w2", "h1a", "h2a"): EF.llamas(c, palma, -math.pi / 2, 5, semilla=2 + len(f)); EF.brillo(c, palma, 2.5, EF.FUEGO[0], 180)
        if f == "a0": EF.brillo(c, palma, 4, EF.FUEGO[0], 240); EF.llamas(c, palma, -math.pi / 2, 7, semilla=3)
        if f == "a1": EF.brillo(c, (m[0] + 6, m[1] - 1), 4, EF.FUEGO[0], 255); EF.llamas(c, (m[0] + 3, m[1] - 1), 0.0, 8, semilla=4)
        if f == "a2":
            x, y = m[0] + 18, m[1]; EF.impacto(c, x, y, 7, cols=EF.FUEGO); EF.ondas(c, (x, y), (3, 6), 3.2, cols=EF.FUEGO)
            for (dx, se) in ((-4, 2), (4, 3)): EF.humo(c, (x + dx, y - 4), 3, semilla=se, fuerza=150)
        if f in ("h1b", "h1c"):                                                     # Pira: la llama le crece encima y cae una columna de fuego lejos
            EF.llamas(c, palma, -math.pi / 2, 8, semilla=5)
            x = P["cad"][0] + 24; n = 3 if f == "h1b" else 5
            for k in range(n): EF.llamas(c, (x - 4 + k * 2, SU), -math.pi / 2, 8 + (k % 2) * 6 + (4 if f == "h1c" else 0), semilla=k + 6)
            if f == "h1c": aro(c, x, SU, 8, 2.5, cols=EF.FUEGO)
        if f in ("h2b", "h2c"):                                                     # Muro de fuego: una línea de llamas delante
            for k in range(4 if f == "h2b" else 7): EF.llamas(c, (P["cad"][0] + 12 + k * 3, SU), -math.pi / 2, 6 + (k * 5) % 7, semilla=k + 2)
    S.capa = capa; S.torso = torso; S.faldon = faldon; S.pelo = pelo; S.efecto = efecto
    B = dict(cad=(27, 36), cue=(28, 21), pt=(23, 60), pd=(33, 60))
    POSES = {"idle": dict(B, mt=(22, 32), md=(36, 29)),
             "a0": dict(B, cue=(27, 21), mt=(30, 30), md=(33, 30)),
             "a1": dict(B, cad=(28, 36), cue=(31, 21), pd=(37, 60), mt=(23, 32), md=(43, 26)),
             "a2": dict(B, cad=(29, 36), cue=(32, 22), pd=(38, 60), mt=(23, 33), md=(43, 27)),
             "h1a": dict(B, mt=(22, 32), md=(36, 27)), "h1b": dict(B, mt=(22, 32), md=(38, 22)), "h1c": dict(B, mt=(22, 32), md=(38, 21)),
             "h2a": dict(B, mt=(22, 32), md=(36, 30)), "h2b": dict(B, cad=(28, 37), mt=(22, 33), md=(41, 33)), "h2c": dict(B, cad=(28, 37), mt=(22, 33), md=(42, 34))}
    return heroe(S, POSES)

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
    """Verruguilla dibujado a mano: ver heroe_humores.py (la versión de tubos queda en humores_tubos)"""
    import heroe_humores
    return heroe_humores.fotos(sys.modules[__name__])

def humores_tubos():
    """Maese Croacio Verruguilla, del Colegio de los Humores: una rana grande con las gafas de latón de dos cristales
    verdes subidas a la frente, la bocaza de oreja a oreja, el gabán gris violáceo con botones de latón, los guantes
    verdes; el matraz en alto. Encorvado y paticorto, se balancea al andar."""
    S = Heroe(clave="humores", ojo=(160, 255, 140), pierna=("ó", "ú", "ñ"), bota=("ú", "ñ"), manga=("Ê", "Á", "É"), mano=(":", "'"),
              muslo=6, espin=5, brazo=5, antebr=4, cabeza=CABEZA_RANA, cabeza_d=(1, 1))
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 16, 14, "Á", "É", osc="É", luz="Ê")
        for j in range(4): c.pon(nx + 2, ny + 4 + j * 3, "g", "_boton")
        c.linea((nx + 1, ny + 2), (nx + 1, cy - 1), "É", "_solapa")
    def faldon(c, P, f):
        (cx, cy) = P["cad"]; o = {"w1": 1, "w2": -1}.get(f, 0)
        c.poli([(cx - 7, cy - 2), (cx + 7, cy - 2), (cx + 8 + o, cy + 7), (cx - 8 + o, cy + 7)], "Á", "gaban", lambda x, y: "É" if x > cx + 2 or y > cy + 5 else "Á")
    def pelo(c, P, f):                                                              # el brote que le sale de la cabeza
        (nx, ny) = P["cue"]; top = ny - 12
        c.linea((nx + 1, top), (nx + 1, top - 3), "'", "pelo_brote"); c.pon(nx, top - 4, ":", "pelo_brote"); c.pon(nx + 2, top - 4, ":", "pelo_brote")
    def matraz(c, m, pieza="arma"):
        c.rejilla(int(m[0]) - 1, int(m[1]) - 6, [".kk.", ".kk.", "k::k", "k:Ñk", "k::k", ".kk."], pieza)
    VERDE_G = ((200, 255, 170), (120, 220, 120), (60, 150, 80))
    def arma(c, P, f):
        m = P["md"]
        if f in ("idle", "w1", "w2", "a0", "h1a", "h1b", "h1c", "h2a"): matraz(c, m)
        if f in ("idle", "w1", "w2"): EF.fx(c, m[0] + 1, m[1] - 8, VERDE_G[0], 160)
        if f == "a1": EF.frasco(c, m[0] + 9, m[1] - 8, giro=1, liquido=VERDE_G, estela=[(m[0] + 3, m[1] - 4), (m[0] + 6, m[1] - 7)])
        if f == "a2":
            for k, (dx, dy) in enumerate(((16, -2), (20, 0), (12, 1), (18, 3))): EF.humo(c, (m[0] + dx, m[1] + dy), 3.5, semilla=k + 2, cols=VERDE_G, fuerza=200)
        if f in ("h1b", "h1c"): aro(c, P["cad"][0] + 2, SU, 12 if f == "h1b" else 18, 4, cols=VERDE_G); motas(c, (P["cad"][0] + 2, SU - 8), 8 if f == "h1b" else 14, 16, cols=VERDE_G, semilla=6, sube=10)
        if f in ("h2b", "h2c"):
            for k in range(5 if f == "h2b" else 9): EF.humo(c, (P["cad"][0] + 8 + k * 3, SU - 6 - (k % 3) * 4), 3.5, semilla=k + 3, cols=((190, 230, 120), (130, 170, 70), (80, 110, 40)), fuerza=170)
    S.torso = torso; S.faldon = faldon; S.pelo = pelo; S.arma = arma
    B = dict(cad=(27, 38), cue=(29, 25), pt=(21, 60), pd=(34, 60))
    POSES = {"idle": dict(B, mt=(20, 37), md=(41, 27)),
             "a0": dict(B, cue=(27, 25), mt=(20, 37), md=(39, 20)),
             "a1": dict(B, cad=(28, 38), cue=(31, 25), pd=(37, 60), mt=(21, 37), md=(42, 24)),
             "a2": dict(B, cad=(29, 39), cue=(32, 26), pd=(38, 60), mt=(21, 38), md=(42, 29)),
             "h1a": dict(B, mt=(20, 37), md=(41, 28)), "h1b": dict(B, mt=(20, 37), md=(42, 24)), "h1c": dict(B, mt=(20, 37), md=(42, 23)),
             "h2a": dict(B, mt=(20, 37), md=(38, 29)), "h2b": dict(B, mt=(20, 37), md=(42, 30)), "h2c": dict(B, mt=(20, 37), md=(43, 31))}
    return heroe(S, POSES)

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
    """Aldenvar dibujada a mano: ver heroe_umbral.py (la versión de tubos queda en umbral_tubos)"""
    import heroe_umbral
    return heroe_umbral.fotos(sys.modules[__name__])

def umbral_tubos():
    """Custodia Aldenvar, del Colegio del Umbral: una anciana de capucha blanca y la túnica violeta hasta el suelo con
    la orla clara; el báculo de runas con el cristal morado. Apoyada en el báculo, algo encorvada, pero firme."""
    S = Heroe(clave="umbral", ojo=(200, 150, 255), pierna=("<", ">", ">"), bota=(">", "3"), manga=("«", "<", ">"), mano=("Ê", "Á"),
              muslo=5, espin=4, brazo=4, antebr=4, cabeza=CAPUCHA_UMBRAL)
    RUNA = ((240, 220, 255), (190, 140, 255), (120, 70, 200))
    def capa(c, P, f):                                                              # el chal blanco que cae por la espalda
        (nx, ny) = P["cue"]
        c.poli([(nx - 4, ny - 2), (nx - 8, ny + 2), (nx - 9, ny + 12), (nx - 4, ny + 10), (nx - 1, ny + 2)], "~", "chal", lambda x, y: "^" if x < nx - 6 else "~")
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 14, 11, "<", ">", osc=">", luz="«")
        c.poli([(nx - 4, ny), (nx + 4, ny), (nx + 2, ny + 4), (nx - 3, ny + 4)], "~", "chal_d", lambda x, y: "~" if x < nx else "^")
        c.linea((cx - 5, cy - 2), (cx + 5, cy - 3), "g", "_cinto")
    def faldon(c, P, f):
        (cx, cy) = P["cad"]; m = max(-2, min(2, round((P["pd"][0] - cx - 6) / 2)))
        c.poli([(cx - 7, cy - 2), (cx + 6, cy - 2), (cx + 10 + m, SU - 1), (cx + m, SU), (cx - 10 + m, SU - 1)], "<", "tunica", lambda x, y: "~" if y > SU - 3 else ("<" if x < cx else ">"))
    def baculo(c, P, f, a, m):
        ux, uy = math.cos(a), math.sin(a)
        bot, top = (m[0] - ux * 16, m[1] - uy * 16), (m[0] + ux * 12, m[1] + uy * 12)
        c.linea(bot, top, "L", "arma"); c.linea((bot[0] + 1, bot[1]), (top[0] + 1, top[1]), "l", "arma")
        c.rejilla(int(top[0]) - 2, int(top[1]) - 4, [".kk.", "k«<k", "k«<k", ".k<k", ".kk."], "cristal")
        return (top[0], top[1] - 2)
    def arma(c, P, f):
        a = {"a0": -1.3, "a1": -0.15, "a2": -0.1, "h1b": -1.57, "h1c": -1.57, "h2b": -1.3, "h2c": -1.3}.get(f, -1.57)
        luz = baculo(c, P, f, a, P["md"])
        if f in ("idle", "w1", "w2"): EF.fx(c, luz[0], luz[1], RUNA[0], 170)
        if f == "a0": EF.brillo(c, luz, 3.5, RUNA[0], 230)
        if f == "a1": EF.rayo_q(c, luz, (luz[0] + 12, luz[1] + 1), semilla=3, ramas=1, salto=2, cols=RUNA)
        if f == "a2": EF.rayo_q(c, luz, (luz[0] + 16, luz[1] + 2), semilla=5, ramas=2, salto=3, cols=RUNA); EF.impacto(c, luz[0] + 16, luz[1] + 2, 5, cols=RUNA)
        if f in ("h1b", "h1c"):                                                     # Muro de runas: tres pilares
            for k in range(2 if f == "h1b" else 3): runa(c, P["cad"][0] + 14 + k * 6, SU - 1, RUNA, alto=8 + (4 if f == "h1c" else 0))
            aro(c, P["md"][0], SU, 5, 1.5, cols=RUNA)
        if f in ("h2b", "h2c"):                                                     # Sello: el círculo de glifos dorados
            aro(c, P["cad"][0] + 14, SU, 10 if f == "h2b" else 14, 3, cols=EF.ORO)
            if f == "h2c":
                for k in range(6): EF.fx(c, P["cad"][0] + 14 + math.cos(k) * 10, SU + math.sin(k) * 2.5 - 1, EF.ORO[0])
    S.capa = capa; S.torso = torso; S.faldon = faldon; S.arma = arma
    B = dict(cad=(26, 36), cue=(28, 22), pt=(21, 60), pd=(32, 60))
    POSES = {"idle": dict(B, mt=(21, 33), md=(37, 33)),
             "a0": dict(B, cue=(27, 21), mt=(21, 33), md=(36, 28)),
             "a1": dict(B, cad=(27, 36), cue=(30, 22), pd=(36, 60), mt=(22, 33), md=(39, 27)),
             "a2": dict(B, cad=(28, 36), cue=(31, 22), pd=(37, 60), mt=(22, 34), md=(40, 28)),
             "h1a": dict(B, mt=(21, 33), md=(37, 30)), "h1b": dict(B, cad=(26, 37), mt=(21, 34), md=(38, 40)), "h1c": dict(B, cad=(26, 37), mt=(21, 34), md=(38, 40)),
             "h2a": dict(B, mt=(21, 33), md=(37, 30)), "h2b": dict(B, mt=(21, 33), md=(38, 28)), "h2c": dict(B, mt=(21, 33), md=(38, 27))}
    return heroe(S, POSES)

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
    """El Vigilante dibujado a mano: ver heroe_vigilante.py (la versión de tubos queda en vigilante_tubos)"""
    import heroe_vigilante
    return heroe_vigilante.fotos(sys.modules[__name__])

def vigilante_tubos():
    """El Vigilante, custodio de la Catedral de la Vigilia: armadura plateada con filos de oro, el yelmo cerrado con la
    cruz dorada, el halo sobre la cabeza y las dos alas grandes de plumas grises, abiertas; la maza de vigilia de cabeza
    dorada, colgando. Las alas le duplican el tamaño: impone desde lejos."""
    S = Heroe(clave="vigilante", ojo=(255, 232, 140), pierna=("[", "]", ";"), bota=(";", "·"), manga=("[", "]", ";"), mano=("]", ";"),
              muslo=6, espin=5, brazo=5, antebr=4, cabeza=YELMO_VIGILANTE)
    ABRE = {"idle": 0, "w1": 1, "w2": -1, "a0": 3, "a1": -2, "a2": -1, "h1a": 2, "h1b": 3, "h1c": 3, "h2a": 2, "h2b": 5, "h2c": 6}
    def capa(c, P, f):                                                              # las alas, por detrás de todo
        (nx, ny) = P["cue"]; ab = ABRE.get(f, 0)
        for lado, x0 in ((-1, nx - 4), (1, nx + 3)):
            tip = (x0 + lado * (14 + ab), ny - 12 - ab * 2); low = (x0 + lado * (8 + ab // 2), ny + 22)
            c.poli([(x0, ny + 1), tip, (tip[0] + lado * 2, tip[1] + 6), low, (x0, ny + 14)], "Ê", "ala" + str(lado),
                   lambda x, y, lado=lado: "Á" if (x + y * lado) % 5 == 0 else ("Ê" if y < ny + 4 else "Á"))
            for k in range(4): c.linea((x0 + lado * (3 + k * 3), ny + 2 + k), (x0 + lado * (4 + k * 3), ny + 16 + k), "É", "_pluma" + str(lado))
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 16, 10, "]", ";", osc="·", luz="[")
        c.poli([(nx - 4, ny + 3), (nx + 4, ny + 3), (cx + 3, cy + 6), (cx - 4, cy + 6)], "~", "tabardo", lambda x, y: "~" if x < nx + 1 else "^")
        c.linea((nx, ny + 5), (nx, ny + 12), "!", "_cruz"); c.linea((nx - 2, ny + 7), (nx + 2, ny + 7), "!", "_cruz")
        c.linea((nx - 7, ny + 3), (nx - 7, cy - 1), "g", "_filo")
    def pelo(c, P, f):                                                              # el halo
        (nx, ny) = P["cue"]; top = ny - 13 + P.get("cab", (0, 0))[1]
        for k in range(12):
            a = k / 12 * math.pi * 2; c.pon(nx + math.cos(a) * 6, top - 2 + math.sin(a) * 1.5, "g" if k % 2 else "(", "halo")
    def maza(c, m, a, pieza="arma"):
        ux, uy = math.cos(a), math.sin(a); cab = (m[0] + ux * 11, m[1] + uy * 11)
        c.linea((m[0] - ux * 3, m[1] - uy * 3), cab, "l", pieza); c.linea((m[0] - ux * 3 + 1, m[1] - uy * 3), (cab[0] + 1, cab[1]), "L", pieza)
        c.rejilla(int(cab[0]) - 2, int(cab[1]) - 2, [".gkg.", "ggGgg", "kG(Gk", "ggGgg", ".gkg."], pieza)
        return cab
    DETRAS = ("a0",)
    def arma(c, P, f):
        a = {"a0": -2.4, "a1": -0.6, "a2": 0.7, "h2b": -1.57, "h2c": -1.57}.get(f, 1.4)
        cab = maza(c, P["md"], a)
        if f == "a1": EF.media_luna(c, P["md"], 12, a - 0.85, a + 0.15, 3.5, cols=EF.ORO)
        if f == "a2": EF.impacto(c, cab[0] + 1, cab[1] + 1, 6, cols=EF.ORO); runa(c, cab[0] + 1, cab[1] + 2, EF.LUZ, alto=10)
        if f == "h2b": EF.brillo(c, cab, 4, EF.LUZ[0], 230)
        if f == "h2c": EF.brillo(c, cab, 5, EF.LUZ[0], 255); aro(c, P["cad"][0], SU, 22, 5, cols=EF.LUZ); motas(c, (P["cad"][0], SU - 8), 12, 18, cols=EF.LUZ, semilla=7, sube=8)
    def efecto(c, P, f):
        if f in ("h1b", "h1c"):                                                     # Juicio: la columna de luz sobre el enemigo
            x = P["cad"][0] + 22
            for k in range(3 if f == "h1b" else 5): runa(c, x - 2 + k, SU - 1, EF.LUZ, alto=24 + (k % 2) * 6)
            if f == "h1c": aro(c, x, SU, 6, 1.8, cols=EF.LUZ); EF.brillo(c, (x, SU - 12), 4, EF.LUZ[0], 200)
    S.capa = capa; S.torso = torso; S.pelo = pelo; S.efecto = efecto
    S.arma = lambda c, P, f: None if f in DETRAS else arma(c, P, f)
    S.detras = lambda c, P, f: arma(c, P, f) if f in DETRAS else None
    S.encima = lambda c, P, f: hombrera(c, mas(P["hd"], (1, 1)), 3.8, 3, "[", "]", ";", "hombrera_d")
    B = dict(cad=(30, 36), cue=(31, 21), pt=(24, 60), pd=(36, 60))
    POSES = {"idle": dict(B, mt=(25, 34), md=(39, 35)),
             "a0": dict(B, cue=(29, 21), mt=(25, 34), md=(27, 25)),
             "a1": dict(B, cad=(32, 36), cue=(34, 21), pd=(40, 60), mt=(26, 34), md=(42, 23)),
             "a2": dict(B, cad=(33, 37), cue=(36, 22), pd=(41, 60), mt=(27, 35), md=(44, 33)),
             "h1a": dict(B, mt=(25, 34), md=(41, 30)), "h1b": dict(B, mt=(25, 34), md=(43, 26)), "h1c": dict(B, mt=(25, 34), md=(43, 26)),
             "h2a": dict(B, mt=(25, 34), md=(39, 30)), "h2b": dict(B, mt=(25, 34), md=(40, 30)), "h2c": dict(B, mt=(25, 34), md=(40, 30))}
    S.lienzo = (W0 + 8, H0)
    return heroe(S, POSES)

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
    """Genichiro dibujado a mano: ver heroe_genichiro.py (la versión de tubos queda en genichiro_tubos)"""
    import heroe_genichiro
    return heroe_genichiro.fotos(sys.modules[__name__])

def genichiro_tubos():
    """Genichiro Nakamuro, samurái de la Escuela del Río Rojo: la máscara de demonio dragón roja con colmillos y las
    astas, la melena blanca y salvaje que le cae por la espalda, la armadura de láminas rojas y el hakama negro; la
    katana en su vaina. En reposo, agazapado en guardia de iaijutsu: una mano en la vaina, la otra sobre la empuñadura."""
    S = Heroe(clave="genichiro", ojo=(255, 230, 90), pierna=("2", "1", "3"), bota=("3", "3"), manga=("!", "?", "("), mano=("0", "9"),
              muslo=6, espin=5, brazo=5, antebr=4, cabeza=MASCARA_GENICHIRO)
    def capa(c, P, f):                                                              # la melena blanca, larga y revuelta, por la espalda
        (nx, ny) = P["cue"]; o = {"w1": 1, "w2": 2, "a1": 5, "a2": 6, "h1b": 4, "h1c": 5}.get(f, 0)
        pts = [(nx + 1, ny - 10), (nx - 4, ny - 12), (nx - 11 - o, ny - 6), (nx - 14 - o, ny + 4), (nx - 10 - o // 2, ny + 12), (nx - 6, ny + 6), (nx - 2, ny)]
        c.poli(pts, "~", "melena", lambda x, y: "^" if (x + y) % 3 == 0 else "~")
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 16, 10, "!", "?", osc="(", luz="¡")
        for j in range(ny + 4, cy - 1, 2): c.linea((nx - 7, j), (nx + 7, j), "?", "_lamina")
        c.linea((cx - 5, cy - 2), (cx + 5, cy - 3), "1", "_obi"); c.linea((cx - 5, cy - 1), (cx + 5, cy - 2), "2", "_obi")
    def faldon(c, P, f):                                                            # las faldas de láminas sobre el hakama
        (cx, cy) = P["cad"]
        c.poli([(cx - 7, cy - 1), (cx + 6, cy - 1), (cx + 8, cy + 6), (cx - 8, cy + 6)], "?", "kusazuri", lambda x, y: "(" if (y - cy) % 2 == 0 else "?")
    def pelo(c, P, f):                                                              # las astas de dragón
        (nx, ny) = P["cue"]; top = ny - 10 + P.get("cab", (0, 0))[1]; x0 = nx + P.get("cab", (0, 0))[0]
        for lado in (-1, 1):
            b = (x0 + lado * 4, top); m = (x0 + lado * 6, top - 5); t = (x0 + lado * 4, top - 9)
            c.linea(b, m, "?", "astas"); c.linea(m, t, "?", "astas"); c.linea(m, (m[0] + lado * 3, m[1] - 2), "?", "astas"); c.pon(t[0], t[1], "!", "astas")
    def katana(c, m, a, largo=17, pieza="arma"):
        ux, uy = math.cos(a), math.sin(a)
        for k in range(2, largo): c.pon(m[0] + ux * k, m[1] + uy * k, "H" if k % 4 else "S", pieza); c.pon(m[0] + ux * k - uy * 0.7, m[1] + uy * k + ux * 0.7, "S", pieza)
        c.pon(m[0] + ux * 1.5, m[1] + uy * 1.5, "g", pieza); c.linea((m[0] - ux * 3, m[1] - uy * 3), m, "3", pieza)
        return (m[0] + ux * largo, m[1] + uy * largo)
    def vaina(c, P):                                                                # la vaina a la cadera, hacia atrás
        (cx, cy) = P["cad"]; c.linea((cx + 5, cy - 2), (cx - 12, cy + 2), "3", "vaina"); c.linea((cx + 5, cy - 1), (cx - 12, cy + 3), "1", "vaina")
    def arma(c, P, f):
        m = P["md"]
        if f in ("idle", "w1", "w2", "a0"):
            c.linea((m[0] - 1, m[1]), (m[0] + 4, m[1] - 1), "3", "arma"); c.pon(m[0] + 4, m[1] - 1, "g", "arma")   # la empuñadura asoma de la vaina
            if f == "a0": EF.fx(c, m[0] + 5, m[1] - 1, EF.BLANCO, 220)
            return
        a = {"a1": 0.0, "a2": -0.75, "h1a": 0.3, "h1b": 0.0, "h1c": 0.0, "h2a": -0.2, "h2b": -0.05, "h2c": -0.05}.get(f, 0.0)
        tip = katana(c, m, a)
        if f == "a1": EF.media_luna(c, (m[0] - 6, m[1] - 2), 24, -0.45, 0.35, 4)                # el iai: un tajo horizontal enorme
        if f == "a2": EF.media_luna(c, (m[0] - 4, m[1] + 4), 22, -0.95, -0.4, 3.5); EF.impacto(c, tip[0], tip[1], 5)
        if f in ("h1b", "h1c"): barrido(c, (P["cad"][0] + 1, P["cad"][1] - 6), 22, 6, -0.3, -0.3 + (math.pi * (1.2 if f == "h1b" else 2)), grosor=3.5)
        if f in ("h2b", "h2c"): aro(c, tip[0] + 6, SU, 6 if f == "h2b" else 8, 2, cols=((255, 200, 190), (230, 70, 60), (150, 30, 30)))
    S.capa = capa; S.torso = torso; S.faldon = faldon; S.pelo = pelo; S.arma = arma; S.detras = lambda c, P, f: vaina(c, P)
    AG = dict(cad=(26, 39), cue=(29, 24), pt=(16, 60), pd=(37, 60))                # agazapado, las piernas abiertas
    POSES = {"idle": dict(AG, mt=(27, 38), md=(31, 37)),
             "w1": dict(AG, cad=(27, 38), cue=(30, 23), pt=(14, 60), pd=(40, 60), mt=(28, 37), md=(32, 36)),
             "w2": dict(AG, cad=(25, 38), cue=(28, 23), pt=(19, 60), pd=(34, 60), mt=(26, 37), md=(30, 36)),
             "a0": dict(cad=(25, 41), cue=(28, 27), pt=(14, 60), pd=(36, 60), mt=(26, 40), md=(30, 39)),
             "a1": dict(cad=(31, 38), cue=(36, 24), pt=(16, 60), pd=(45, 60), mt=(24, 37), md=(42, 29)),
             "a2": dict(cad=(32, 37), cue=(37, 23), pt=(18, 60), pd=(46, 60), mt=(25, 36), md=(42, 26)),
             "h1a": dict(AG, mt=(26, 38), md=(36, 33)), "h1b": dict(AG, cad=(27, 37), cue=(29, 22), mt=(24, 36), md=(40, 29)),
             "h1c": dict(AG, cad=(27, 37), cue=(28, 22), mt=(22, 35), md=(41, 30)),
             "h2a": dict(AG, cad=(27, 37), cue=(30, 22), mt=(26, 36), md=(40, 28)), "h2b": dict(AG, cad=(28, 36), cue=(31, 21), mt=(26, 35), md=(42, 26)),
             "h2c": dict(AG, cad=(28, 36), cue=(31, 21), mt=(26, 35), md=(42, 26))}
    return heroe(S, POSES)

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
    """Dientesal dibujada a mano: ver heroe_dientesal.py (la versión de tubos queda en dientesal_tubos)"""
    import heroe_dientesal
    return heroe_dientesal.fotos(sys.modules[__name__])

def dientesal_tubos():
    """Capitana Dientesal, la voz de Cala Ronca: el tricornio negro, la cara de pulpo verde azulado con un ojo rojo y
    los tentáculos que le cuelgan como una barba sobre el pecho, la casaca negra larga con botones dorados; la pistola y
    el alfanje. En reposo, la pistola alzada junto a la cara, el alfanje bajo: una pirata que manda."""
    S = Heroe(clave="dientesal", ojo=(255, 90, 80), pierna=("#", "@", "3"), bota=("3", "3"), manga=("#", "@", "3"), mano=("Í", "Ó"),
              muslo=5, espin=5, brazo=5, antebr=4, cabeza=CABEZA_DIENTESAL, cabeza_d=(1, 0))
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 15, 10, "#", "@", osc="3", luz="¬")
        for j in range(4): c.pon(nx + 3, ny + 5 + j * 3, "g", "_boton")
        c.linea((nx - 6, ny + 4), (nx - 6, cy - 1), "g", "_ribete")
    def faldon(c, P, f):
        (cx, cy) = P["cad"]; o = {"w1": 2, "w2": -1, "a1": 2, "a2": 3}.get(f, 0)
        c.poli([(cx - 6, cy - 3), (cx - 1, cy - 2), (cx - 2, cy + 13), (cx - 10 - o, cy + 14), (cx - 9, cy + 4)], "#", "casaca_t", lambda x, y: "3" if y > cy + 11 else ("@" if x < cx - 7 else "#"))
        c.poli([(cx + 2, cy - 3), (cx + 6, cy - 3), (cx + 9 + o // 2, cy + 13), (cx + 2, cy + 13)], "#", "casaca_d", lambda x, y: "3" if y > cy + 11 else "#")
    def pelo(c, P, f):                                                              # los tentáculos, como una barba que se mueve
        (nx, ny) = P["cue"]; o = {"w1": 1, "w2": -1, "a1": 1, "a2": 2}.get(f, 0)
        for k, dx in enumerate((-2, 0, 2, 4)):
            pts = [(nx + dx, ny - 1), (nx + dx + (k % 2) - o * 0.5, ny + 3), (nx + dx - 1 + o * 0.3, ny + 6 + (k % 2))]
            c.linea(pts[0], pts[1], "Í", "melena" + str(k)); c.linea(pts[1], pts[2], "Ó", "melena" + str(k)); c.pon(pts[2][0], pts[2][1], "Ô", "melena" + str(k))
    def pistola(c, m, a, pieza="arma"):
        ux, uy = math.cos(a), math.sin(a)
        c.linea(m, (m[0] + ux * 6, m[1] + uy * 6), "s", pieza); c.linea((m[0] - uy, m[1] + ux), (m[0] + ux * 5 - uy, m[1] + uy * 5 + ux), "d", pieza)
        c.linea(m, (m[0] - ux * 1 + uy * 3, m[1] - uy * 1 - ux * 3 + 3), "L", pieza)
        return (m[0] + ux * 7, m[1] + uy * 7)
    def arma(c, P, f):
        m = P["md"]
        if f in ("h1a", "h1b", "h1c"):                                              # Andanada de barriles: lanza el barril en arco
            if f == "h1a": c.rejilla(int(m[0]) - 2, int(m[1]) - 5, ["kkkk", "kLLk", "kllk", "kLLk", "kkkk"], "barril")
            if f == "h1b": c.rejilla(int(m[0]) + 8, int(m[1]) - 12, ["kkkk", "kLLk", "kllk", "kLLk", "kkkk"], "_barril_vuela"); EF.fx(c, m[0] + 10, m[1] - 13, EF.FUEGO[0])
            if f == "h1c":
                x = P["cad"][0] + 24; EF.impacto(c, x, SU - 6, 7, cols=EF.FUEGO); aro(c, x, SU, 10, 2.5, cols=EF.FUEGO)
                for (dx, se) in ((-4, 2), (4, 3), (0, 5)): EF.humo(c, (x + dx, SU - 8), 3, semilla=se, fuerza=160)
            return
        if f in ("h2a", "h2b", "h2c"):                                              # Limonada de a bordo: alza la botella y sana a los suyos
            c.rejilla(int(m[0]) - 1, int(m[1]) - 6, [".k.", "kgk", "k:k", "k:k", "kkk"], "botella")
            if f != "h2a": aro(c, P["cad"][0], SU, 12 if f == "h2b" else 18, 3.5, cols=EF.ORO); motas(c, (P["cad"][0], SU - 8), 8 if f == "h2b" else 14, 16, cols=EF.ORO, semilla=4, sube=10)
            return
        a = {"a0": -0.1, "a1": -0.05, "a2": -0.05}.get(f, -1.5)
        boca = pistola(c, m, a)
        if f == "a1": EF.llamas(c, (boca[0] + 1, boca[1]), 0.0, 5, semilla=3); EF.brillo(c, boca, 3, EF.FUEGO[0], 240); EF.bala(c, boca[0] + 12, boca[1], 0)
        if f == "a2": EF.humo(c, (boca[0] + 3, boca[1] - 1), 3, semilla=4); EF.humo(c, (boca[0] + 7, boca[1] - 3), 2.5, semilla=5, fuerza=150); EF.impacto(c, boca[0] + 16, boca[1], 4)
    def alfanje(c, P, f):                                                           # el alfanje en la otra mano, bajo
        m = P["mt"]; a = 1.9
        for k in range(2, 11):
            t = k / 10; x = m[0] + math.cos(a) * k - t * t * 2; y = m[1] + math.sin(a) * k
            c.pon(x, y, "H", "alfanje"); c.pon(x + 1, y, "S", "alfanje")
        c.pon(m[0], m[1] + 1, "g", "alfanje"); c.pon(m[0] + 1, m[1] + 1, "g", "alfanje")
    S.torso = torso; S.faldon = faldon; S.pelo = pelo; S.arma = arma; S.arma_t = alfanje
    B = dict(cad=(27, 36), cue=(28, 21), pt=(21, 60), pd=(34, 60))
    POSES = {"idle": dict(B, mt=(20, 34), md=(38, 21)),
             "a0": dict(B, cue=(27, 21), mt=(20, 34), md=(38, 25)),
             "a1": dict(B, cad=(28, 36), cue=(30, 21), pd=(37, 60), mt=(21, 34), md=(41, 24)),
             "a2": dict(B, cad=(27, 36), cue=(28, 21), mt=(20, 34), md=(39, 23)),
             "h1a": dict(B, cue=(26, 21), mt=(20, 34), md=(30, 27)), "h1b": dict(B, cad=(29, 36), cue=(31, 20), pd=(37, 60), mt=(21, 34), md=(41, 22)),
             "h1c": dict(B, cad=(29, 36), cue=(31, 20), pd=(37, 60), mt=(21, 34), md=(42, 26)),
             "h2a": dict(B, mt=(20, 34), md=(37, 26)), "h2b": dict(B, mt=(20, 34), md=(38, 22)), "h2c": dict(B, mt=(20, 34), md=(38, 22))}
    return heroe(S, POSES)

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
    """Reinhardt dibujado a mano: ver heroe_reinhardt.py (la versión de tubos queda en reinhardt_tubos)"""
    import heroe_reinhardt
    return heroe_reinhardt.fotos(sys.modules[__name__])

def reinhardt_tubos():
    """Reinhardt Shield, general de la Legión Negra: el más ancho de todos, de armadura gris de placas con filos y gola
    amarillos, la melena y la barba rojas, el parche en el ojo; la alabarda de hoja dorada. En reposo, la alabarda
    plantada a su lado como un estandarte y el otro puño en la cadera."""
    S = Heroe(clave="reinhardt", ojo=(150, 230, 230), pierna=("Ê", "Á", "É"), bota=("É", "3"), manga=("Ê", "Á", "É"), mano=("Á", "É"),
              muslo=7, espin=6, brazo=6, antebr=5, cabeza=CABEZA_REINHARDT, hombro_d=(5, 4), hombro_t=(-6, 4))
    def torso(c, P, f):
        (nx, ny), (cx, cy) = P["cue"], P["cad"]
        tronco(c, P, 20, 12, "Á", "É", osc="3", luz="Ê")
        c.poli([(nx - 6, ny), (nx + 6, ny), (nx + 5, ny + 3), (nx - 5, ny + 3)], "(", "gola", lambda x, y: "(" if y < ny + 2 else "¿")
        c.linea((nx - 8, ny + 7), (nx + 8, ny + 7), "(", "_filo"); c.linea((nx, ny + 3), (cx, cy - 2), "¿", "_filo")
        c.linea((cx - 6, cy - 2), (cx + 6, cy - 3), "e", "_cinto"); c.pon(cx, cy - 2, "(", "_cinto")
    def faldon(c, P, f):
        (cx, cy) = P["cad"]
        for x in (cx - 6, cx - 1, cx + 4):
            c.poli([(x, cy - 1), (x + 4, cy - 1), (x + 4, cy + 5), (x, cy + 6)], "Á", "faldon", lambda X, Y: "Ê" if Y < cy + 1 else ("Á" if Y < cy + 4 else "É"))
    def alabarda(c, m, a, pieza="arma"):
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        bot, top = (m[0] - ux * 18, m[1] - uy * 18), (m[0] + ux * 12, m[1] + uy * 12)
        c.linea(bot, top, "L", pieza); c.linea((bot[0] + vx * 0.8, bot[1] + vy * 0.8), (top[0] + vx * 0.8, top[1] + vy * 0.8), "l", pieza)
        for k in range(5):                                                         # la hoja de hacha dorada y la punta
            hx, hy = top[0] - ux * k, top[1] - uy * k
            for t in range(1, 5 - k // 2): c.pon(hx + vx * t, hy + vy * t, "(" if t < 3 else "¿", pieza)
        for k in range(1, 5): c.pon(top[0] + ux * k, top[1] + uy * k, "(" if k < 4 else "¿", pieza)
        c.pon(top[0] - vx * 2, top[1] - vy * 2, "¿", pieza)
        return (top[0] + ux * 4, top[1] + uy * 4)
    DETRAS = ("a0",)
    def arma(c, P, f):
        a = {"a0": -2.35, "a1": -0.55, "a2": 0.6, "h2b": -0.05, "h2c": -0.05}.get(f, -1.57)
        tip = alabarda(c, P["md"], a)
        if f == "a1": EF.media_luna(c, P["md"], 16, a - 1.4, a + 0.1, 4)
        if f == "a2": EF.impacto(c, tip[0], tip[1], 6); EF.humo(c, (tip[0] + 2, SU - 1), 3, semilla=4, cols=POLVO, fuerza=180); EF.ondas(c, (tip[0], SU - 2), (3, 5), 3.2, cols=POLVO)
        if f in ("h1b", "h1c"): aro(c, P["cad"][0], SU, 14 if f == "h1b" else 22, 4, cols=(EF.BLANCO, (200, 206, 214), (130, 136, 148)))
        if f == "h1c":
            for k in range(5): EF.fx(c, P["cad"][0] - 18 + k * 9, SU - 4, (230, 232, 238)); EF.fx(c, P["cad"][0] - 18 + k * 9, SU - 5, (180, 186, 196))
        if f in ("h2b", "h2c"): barrido(c, (P["cad"][0], P["cad"][1] - 4), 24, 6, -0.5, -0.5 + math.pi * (1.1 if f == "h2b" else 2), grosor=4)
    S.torso = torso; S.faldon = faldon
    S.arma = lambda c, P, f: None if f in DETRAS else arma(c, P, f)
    S.detras = lambda c, P, f: arma(c, P, f) if f in DETRAS else None
    S.encima = lambda c, P, f: hombrera(c, mas(P["hd"], (0, -1)), 5, 3.6, "Ê", "Á", "É", "hombrera_d")
    S.capa = lambda c, P, f: hombrera(c, mas(P["ht"], (0, -1)), 4.4, 3.4, "Ê", "Á", "É", "hombrera_t")
    B = dict(cad=(27, 35), cue=(28, 20), pt=(20, 60), pd=(36, 60))
    POSES = {"idle": dict(B, mt=(19, 34), md=(39, 31)),
             "a0": dict(cad=(25, 36), cue=(25, 21), pt=(18, 60), pd=(34, 60), mt=(20, 34), md=(23, 24)),
             "a1": dict(cad=(30, 35), cue=(33, 20), pt=(20, 60), pd=(40, 60), mt=(22, 34), md=(42, 23)),
             "a2": dict(cad=(31, 37), cue=(35, 22), pt=(20, 60), pd=(41, 60), mt=(24, 35), md=(42, 33)),
             "h1a": dict(B, mt=(19, 34), md=(39, 29)), "h1b": dict(B, cad=(27, 37), mt=(19, 35), md=(39, 38)), "h1c": dict(B, cad=(27, 37), mt=(19, 35), md=(39, 38)),
             "h2a": dict(B, cue=(27, 21), mt=(19, 34), md=(38, 33)), "h2b": dict(B, cad=(28, 36), mt=(20, 34), md=(40, 30)), "h2c": dict(B, cad=(28, 36), mt=(20, 34), md=(40, 30))}
    return heroe(S, POSES)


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
    """Zaphar dibujado pieza a pieza con poses por fotograma: ver heroe_zaphar.py (la versión anterior queda en zaphar_tubos)"""
    import heroe_zaphar
    return heroe_zaphar.fotos(sys.modules[__name__])

def zaphar_tubos():
    """Zaphar, primer vástago de la Reina: un insecto rey erguido, más alto que nada en el tablero. El abdomen violeta
    segmentado le cuelga detrás, las patas de insecto gruesas, en tres tramos, el tronco alto de placas de hueso con púas
    en la espalda y el manto de quitina violeta sobre los hombros, dos guadañas enormes plegadas delante como una mantis y
    dos bracitos; la cabeza de hueso, grande, con cuatro ojos violeta, las mandíbulas dentadas y dos cuernos altísimos."""
    def pata(c, cad, rod, tob, pie, cols, pieza, g=5):
        miembro(c, cad, rod, g, cols[1], cols[2], pieza, cols[0]); miembro(c, rod, tob, g - 1.2, cols[1], cols[2], pieza, cols[0])
        miembro(c, tob, pie, g - 2.2, cols[1], cols[2], pieza, cols[0]); c.pon(rod[0], rod[1] - 3, cols[0], "_pua"); c.pon(rod[0] + 1, rod[1] - 2, cols[1], "_pua")
    def dib(c, f):
        lean = {"a0": (-4, 1), "a1": (4, 2), "a2": (7, 5), "h1a": (-3, 2), "h1b": (9, 6), "h1c": (11, 8), "h2a": (0, -1), "h2b": (0, -3), "h2c": (0, -3)}.get(f, (0, 0))
        bob = {"w1": -1, "w2": 1}.get(f, 0); fase = {"w1": 4, "w2": -4}.get(f, 0)
        hip = (42, 54 + bob); cue = (50 + lean[0], 24 + lean[1] + bob); (nx, ny) = cue
        LEJOS = ("-", "-", "»")
        # la guadaña de atrás (más oscura) y las patas de lejos
        ht = mas(cue, (-5, 6)); ct = mas(ht, (8, 12)) if f not in ("a0", "h2b", "h2c") else mas(ht, (-2, -8))
        ab = {"a0": (-2.5, 1.9), "a1": (-0.8, 2.3), "a2": (0.3, 1.7), "h1b": (-0.3, 2.0), "h1c": (-0.3, 2.0), "h2b": (-2.1, 1.6), "h2c": (-2.2, 1.6)}.get(f, (-1.5, 2.7))
        miembro(c, ht, ct, 5, "+", "-", "brazo_t", "*"); guadana(c, ct, ab[0], 24, ab[1], ("+", "-", "-"), "guadana_t", ancho=4.2)
        pata(c, mas(hip, (-6, 1)), (36 - fase // 2, 63), (31 - fase // 2, 72), (27 - fase, GS), ("+", "-", "-"), "pata_t0", 4.4)
        pata(c, mas(hip, (4, 1)), (52 + fase // 2, 63), (49 + fase // 2, 72), (52 + fase, GS), ("+", "-", "-"), "pata_t1", 4.4)
        # el abdomen colgando detrás, segmentado, con púas
        ovalo_seg(c, hip[0] - 17, hip[1] - 4 + bob, 17, 11, VIOLETA, "abdomen", rayas=5, rot=0.4)
        for k in range(6): c.linea((hip[0] - 30 + k * 4, hip[1] - 13 + k * 1.5), (hip[0] - 31 + k * 4, hip[1] - 16 + k * 1.5), "*", "_pua_abd%d" % k)
        # las patas de cerca
        pata(c, mas(hip, (-3, 3)), (40 + fase // 2, 65), (35 + fase // 2, 73), (32 + fase, GS), HUESO, "pata_d0", 5.4)
        pata(c, mas(hip, (6, 3)), (57 - fase // 2, 64), (54 - fase // 2, 73), (58 - fase, GS), HUESO, "pata_d1", 5.4)
        # el tronco alto de placas de hueso, con púas en la espalda
        c.poli([(nx - 11, ny + 3), (nx + 7, ny + 1), (nx + 10, ny + 10), (hip[0] + 8, hip[1]), (hip[0] - 7, hip[1] + 2), (nx - 13, ny + 13)], "+", "torso",
               lambda x, y: ("*" if x < nx - 6 + (y - ny) * 0.2 else ("+" if x < nx + 4 + (y - ny) * 0.1 else "-")))
        for j in range(ny + 7, hip[1] - 2, 4): c.linea((nx - 11 + (j - ny) * 0.15, j), (nx + 8 - (j - ny) * 0.05, j), "-", "_placa")
        for k in range(6): c.linea((nx - 12 + k * 0.6, ny + 4 + k * 5), (nx - 19 - k * 0.4, ny + 1 + k * 5), "*", "_pua_esp%d" % k); c.pon(nx - 19 - k * 0.4, ny + 1 + k * 5, "+", "_pua_esp%d" % k)
        # el manto de quitina violeta sobre los hombros, con el borde dentado
        c.poli([(nx - 15, ny + 3), (nx - 5, ny - 4), (nx + 9, ny - 2), (nx + 13, ny + 7), (nx + 7, ny + 11), (nx + 2, ny + 8), (nx - 3, ny + 13), (nx - 9, ny + 9), (nx - 14, ny + 14), (nx - 17, ny + 9)], "<", "manto",
               lambda x, y: "«" if y < ny + 1 else ("<" if x < nx else ">"))
        # los bracitos que agarran
        hb = mas(cue, (3, 16)); mb = mas(hb, (8, 5) if f not in ("h1b", "h1c") else (10, 0))
        miembro(c, hb, mb, 2.6, "*", "-", "bracito", "*"); c.pon(mb[0] + 1, mb[1], "-", "bracito"); c.pon(mb[0] + 2, mb[1] + 1, "-", "bracito")
        ALZA = f in ("a0", "h2b", "h2c")                                          # la guadaña alzada va por detrás de la cabeza
        def guad_d():
            # la guadaña de delante, plegada como una mantis
            ad = {"a0": (-2.6, 1.9), "a1": (-0.6, 2.4), "a2": (0.5, 1.6), "h1b": (-0.2, 2.0), "h1c": (-0.1, 2.0), "h2b": (-2.3, 1.5), "h2c": (-2.4, 1.5)}.get(f, (-1.35, 2.8))
            hd = mas(cue, (7, 7)); cd = mas(hd, (9, 12)) if f not in ("a0", "h2b", "h2c") else mas(hd, (2, -8))
            miembro(c, hd, cd, 5.6, "*", "-", "brazo_d", "*")
            tip = guadana(c, cd, ad[0], 30, ad[1], ("*", "+", "-"), "guadana_d", ancho=5)

            return tip, cd
        if ALZA: tip, cd = guad_d()
        def cabeza():
            # la cabeza: grande y alargada, cuatro ojos, los cuernos altísimos curvados hacia atrás y las mandíbulas
            hx, hy = nx + 4, ny - 8
            abre = 5 if f in ("h1b", "h1c") else (2 if f in ("a1", "h2b", "h2c") else 0)
            for lado in (-1, 1):
                base = (hx - 2 + lado * 4, hy - 5)
                guadana(c, base, -1.7 + lado * 0.2, 26, -1.1 if lado < 0 else -0.9, ("*", "+", "-"), "cuernos%d" % lado, ancho=3.6)
            c.poli([(hx - 8, hy - 6), (hx + 3, hy - 9), (hx + 10, hy - 5), (hx + 16, hy + 1), (hx + 12, hy + 6), (hx + 2, hy + 8), (hx - 7, hy + 5)], "*", "cabeza",
                   lambda x, y: "*" if x < hx + 2 else ("+" if y < hy + 2 else "-"))
            c.linea((hx - 2, hy - 7), (hx - 2, hy + 5), "<", "_surco"); c.linea((hx + 4, hy - 7), (hx + 7, hy + 1), "<", "_surco")
            for (ex, ey) in ((hx + 2, hy - 4), (hx + 8, hy - 3), (hx + 4, hy - 1), (hx + 10, hy)): c.pon(ex, ey, "o", "_ojos"); c.pon(ex + 1, ey, "«", "_ojos")
            for lado in (0, 1):
                m0 = (hx + 12, hy + 5); ang_m = 0.4 + lado * 0.6 + (abre * 0.12 if lado else -abre * 0.12)
                fin = guadana(c, m0, ang_m - 0.5, 14, 1.1, ("*", "+", "-"), "mandibula%d" % lado, ancho=3.4)
                for t in (4, 8): c.pon(m0[0] + math.cos(ang_m) * t, m0[1] + math.sin(ang_m) * t + 1, "-", "mandibula%d" % lado)

            return hx, hy
        hx, hy = cabeza()
        if not ALZA: tip, cd = guad_d()
        if f == "a1": EF.media_luna(c, (cd[0] + 4, cd[1] + 8), 24, -1.1, 0.5, 4.5, cols=((255, 240, 255), (210, 170, 240), (140, 90, 190)))
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 8); EF.humo(c, (tip[0], GS - 1), 4, semilla=3, cols=POLVO, fuerza=180)
        if f == "h1c": EF.impacto(c, hx + 22, hy + 10, 7)
        if f in ("h2b", "h2c"):                                                     # la llamada de la colmena: el chillido y dos obreras
            EF.ondas(c, (hx + 26, hy + 4), (4, 7, 10) if f == "h2c" else (4, 7), 2.4, cols=((240, 220, 255), (190, 140, 240), (120, 70, 180)))
            if f == "h2c":
                for ox in (70, 82):
                    ovalo_seg(c, ox, GS - 6, 5, 3.5, VIOLETA, "_obrera%d" % ox); ovalo_seg(c, ox + 6, GS - 9, 3, 2.8, HUESO, "_obrera_cab%d" % ox)
                    for k in range(3): c.linea((ox - 3 + k * 3, GS - 4), (ox - 4 + k * 3, GS), "-", "_obrera_pata%d" % ox)
    return gigante("zaphar", (210, 130, 255), dib)


# --------------------------------------------------------------------------------------------- Ebonrabia
PELO_E = ("1", "2", "3")
def ebonrabia():
    """Ebonrabia dibujado pieza a pieza con poses por fotograma: ver heroe_ebonrabia.py (la versión anterior queda en ebonrabia_tubos)"""
    import heroe_ebonrabia
    return heroe_ebonrabia.fotos(sys.modules[__name__])

def ebonrabia_tubos():
    """Ebonrabia, de la sangre del Behemoth: un gorila enorme de pelo negro con las puntas de oro, encorvado y apoyado en
    los nudillos de unos brazos larguísimos, los cuernos curvos hacia atrás, el pecho lila, los ojos rojos y los colmillos.
    El Salto del trueno: se agacha, salta y al caer revienta el suelo en anillo (polvo y chispas), sin proyectiles."""
    def dib(c, f):
        alto = {"a0": -8, "h2b": -16}.get(f, 0); bob = {"w1": -1, "w2": 1}.get(f, 0); baja = {"h2a": 5, "h2c": 3, "a1": 2}.get(f, 0)
        hip = (36, 52 + bob + baja + alto); hom = (52, 32 + bob + baja + alto) if f != "a0" else (46, 22 + alto + 8)
        if f in ("h1b", "h1c"): hom = (56, 34)
        # sombra en el suelo cuando salta
        if f == "h2b":
            for x in range(26, 66): c.pon(x, GS, (40, 36, 44), "_sombra"); c.pon(x + 2, GS + 1, (40, 36, 44), "_sombra") if 30 < x < 60 else None
        # el brazo de atrás
        if f == "a0": pt_ = mas(hom, (-6, -22)); ct_ = mas(hom, (-8, -10))
        elif f in ("a1", "a2"): pt_ = (62, GS - 1); ct_ = (54, 54)
        elif f == "h2b": pt_ = mas(hom, (-6, 14)); ct_ = mas(hom, (-12, 8))
        else: pt_ = (58 + {"w1": 3, "w2": -3}.get(f, 0), GS - 1); ct_ = mas(hom, (-2, 18))
        miembro(c, mas(hom, (-6, 2)), ct_, 8, "2", "3", "brazo_t", "1"); miembro(c, ct_, pt_, 7, "2", "3", "brazo_t", "1"); puno(c, pt_, "2", "3", "puno_t", 6)
        # las piernas cortas y gruesas
        for k, (kx, px) in enumerate(((30, 24), (40, 40))):
            fx = {"w1": 3, "w2": -3}.get(f, 0) * (1 if k else -1)
            if f == "h2b": rod, pie = (kx + 4, hip[1] + 6), (kx + 2, hip[1] + 13)
            else: rod, pie = (kx + 2, hip[1] + 14 - baja // 2), (px + fx, GS)
            col = ("2", "3", "2") if k == 0 else PELO_E
            miembro(c, mas(hip, (-4 + k * 6, 0)), rod, 9, col[0], col[2], "pierna%d" % k, col[0] if k else None); miembro(c, rod, pie, 7, col[0], col[2], "pierna%d" % k, col[0] if k else None)
            c.poli([(pie[0] - 4, pie[1] - 2), (pie[0] + 4, pie[1] - 2), (pie[0] + 5, pie[1]), (pie[0] - 4, pie[1])], "3", "pie%d" % k)
        # el cuerpo: espalda enorme y jorobada, el pecho lila delante
        (sx, sy), (cx, cy) = hom, hip
        c.poli([(cx - 10, cy + 2), (cx - 12, cy - 8), (sx - 14, sy - 4), (sx - 4, sy - 10), (sx + 8, sy - 6), (sx + 10, sy + 4), (cx + 10, cy - 2), (cx + 6, cy + 4)], "1", "torso",
               lambda x, y: "1" if y < sy + (x - sx) * 0.1 - 2 else ("2" if x < cx + 4 else "3"))
        c.poli([(sx + 1, sy + 2), (sx + 9, sy + 3), (cx + 9, cy - 4), (cx + 3, cy + 1)], "5", "pecho", lambda x, y: "5" if x < sx + 4 + (y - sy) * 0.2 else "6")
        for j in range(sy + 5, cy - 2, 3): c.linea((sx + 3 + (j - sy) * 0.15, j), (sx + 8 + (j - sy) * 0.1, j), "6", "_costilla")
        # las puntas de oro del pelo por la espalda
        for k in range(9):
            x = cx - 10 + k * 3.2; y = sy - 6 + abs(k - 5) * 1.6 + (cy - sy) * (1 - k / 9) * 0.15
            c.linea((x, y), (x - 2, y - 4), "1", "melena%d" % k); c.pon(x - 2, y - 4, "4", "melena%d" % k); c.pon(x - 1, y - 3, "4", "melena%d" % k)
        # el brazo de delante
        if f == "a0": pd_ = mas(hom, (4, -24)); cd_ = mas(hom, (8, -12))
        elif f in ("a1", "a2"): pd_ = (72, GS - 1); cd_ = (66, 52)
        elif f == "h2b": pd_ = mas(hom, (6, 14)); cd_ = mas(hom, (12, 8))
        else: pd_ = (70 + {"w1": -3, "w2": 3}.get(f, 0), GS - 1); cd_ = mas(hom, (12, 18))
        miembro(c, mas(hom, (4, 3)), cd_, 9, "1", "3", "brazo_d", "1"); miembro(c, cd_, pd_, 8, "1", "3", "brazo_d", "1"); puno(c, pd_, "2", "3", "puno_d", 7)
        for k in range(3): c.linea((cd_[0] - 3 + k * 3, cd_[1] - 2), (cd_[0] - 5 + k * 3, cd_[1] - 6), "1", "melena_b%d" % k); c.pon(cd_[0] - 5 + k * 3, cd_[1] - 6, "4", "melena_b%d" % k)
        # la cabeza, baja entre los hombros: cresta, cuernos, ojos rojos, la boca con colmillos
        hx, hy = sx + 9, sy + 2
        if f in ("h1b", "h1c"): hx, hy = sx + 12, sy + 3
        boca = 3 if f in ("h1b", "h1c", "a0", "a1") else 1
        for lado in (-1, 1):
            b0 = (hx - 2 + lado * 3, hy - 6); guadana(c, b0, -2.4 if lado < 0 else -2.1, 13, 1.3, ("7", "(", "¿"), "cuernos%d" % lado, ancho=3)
        c.poli([(hx - 6, hy - 6), (hx + 4, hy - 8), (hx + 9, hy - 4), (hx + 10, hy + 2), (hx + 8, hy + 6 + boca), (hx - 2, hy + 6 + boca), (hx - 6, hy + 2)], "1", "cabeza",
               lambda x, y: "2" if y > hy + 1 else ("1" if x < hx + 3 else "2"))
        c.linea((hx - 4, hy - 3), (hx + 8, hy - 3), "3", "_ceja")
        c.pon(hx + 3, hy - 2, "o", "_ojos"); c.pon(hx + 7, hy - 2, "o", "_ojos")
        c.linea((hx + 1, hy + 3), (hx + 9, hy + 3), "3", "_boca"); c.linea((hx + 1, hy + 3 + boca), (hx + 9, hy + 3 + boca), "3", "_boca")
        for x in (hx + 3, hx + 7): c.pon(x, hy + 4, "~", "_colmillo"); c.pon(x, hy + 2 + boca, "~", "_colmillo")
        if boca > 1:
            for y in range(hy + 4, hy + 3 + boca): c.linea((hx + 2, y), (hx + 8, y), "!", "_boca_in")
        # los golpes y las habilidades
        if f == "a1": EF.impacto(c, 72, GS - 2, 7); EF.impacto(c, 62, GS - 2, 5)
        if f == "a2":
            aro(c, 66, GS, 16, 3.5, cols=POLVO)
            for (dx, se) in ((-10, 3), (0, 4), (10, 5)): EF.humo(c, (66 + dx, GS - 3), 4, semilla=se, cols=POLVO, fuerza=190)
        if f in ("h1b", "h1c"):                                                     # Rugido: ondas de la boca y el anillo en el suelo
            EF.ondas(c, (hx + 20, hy + 4), (4, 8, 12) if f == "h1c" else (4, 8), 2.6, cols=((255, 236, 200), (240, 180, 110), (180, 110, 60)))
            if f == "h1c": aro(c, 46, GS, 26, 5, cols=((255, 236, 200), (240, 180, 110), (180, 110, 60)))
        if f == "h2a": EF.humo(c, (36, GS - 1), 3, semilla=2, cols=POLVO, fuerza=150)
        if f == "h2b": EF.velocidad(c, (46, hip[1] + 16), math.pi / 2, 10, 3, col=(220, 220, 220))
        if f == "h2c":                                                              # cae: la sacudida en anillo, polvo y chispas del trueno
            aro(c, 46, GS, 30, 6, cols=(EF.BLANCO, (210, 230, 255), (140, 170, 220))); aro(c, 46, GS, 20, 4.5, cols=POLVO)
            for (dx, se) in ((-24, 2), (-12, 3), (12, 4), (24, 5)): EF.humo(c, (46 + dx, GS - 3), 4, semilla=se, cols=POLVO, fuerza=200)
            for k in range(6): EF.rayo_q(c, (46 + math.cos(k) * 16, GS - 2), (46 + math.cos(k) * 24, GS - 8 - (k % 3) * 3), semilla=k, ramas=0, salto=2)
    return gigante("ebonrabia", (255, 60, 40), dib)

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
    """El Primer Engranaje dibujado pieza a pieza con poses por fotograma: ver heroe_engranaje.py (la versión anterior queda en engranaje_tubos)"""
    import heroe_engranaje
    return heroe_engranaje.fotos(sys.modules[__name__])

def engranaje_tubos():
    """El Primer Engranaje, el primer forjado de Nernib: un mecha geométrico, todo vigas y planchas con aristas. La cabeza
    blanca con el visor azul, la cresta roja y los dos cuernos amarillos en V; el peto negro con la V plateada y el
    emblema dorado; hombreras angulosas; un brazo rojo y otro verde; piernas de bloques. Empuña la espada ardiente."""
    def dib(c, f):
        bob = {"w1": -1, "w2": 1}.get(f, 0); lean = {"a0": -2, "a1": 3, "a2": 4}.get(f, 0)
        hip = (44, 52 + bob); sh = (46 + lean, 29 + bob); (sx, sy), (cx, cy) = sh, hip
        paso = {"w1": 4, "w2": -4, "a1": 3, "a2": 4, "a0": -2}.get(f, 0)
        # la pierna de atrás y el brazo de atrás (verde)
        def pierna(k, pie, cols):
            base = mas(hip, (-5 + k * 9, 2)); rod = ((base[0] + pie[0]) / 2 + 2, (base[1] + pie[1]) / 2 - 1)
            viga(c, base, rod, 10, cols, "pierna%d" % k); viga(c, rod, (pie[0], pie[1] - 3), 9, cols, "pierna%d" % k)
            placa(c, [(rod[0] - 4, rod[1] - 3), (rod[0] + 4, rod[1] - 3), (rod[0] + 5, rod[1] + 2), (rod[0] - 3, rod[1] + 3)], ORO_M, "rodilla%d" % k)
            placa(c, [(pie[0] - 5, pie[1] - 4), (pie[0] + 4, pie[1] - 4), (pie[0] + 7, pie[1]), (pie[0] - 5, pie[1])], cols, "pie%d" % k)
        pierna(0, (36 - paso, GS), ("Ê", "Á", "É", "3"))
        mt = {"a0": (40, 14), "a1": (54, 40), "a2": (52, 44), "h1b": (38, 22), "h1c": (38, 20)}.get(f, (34, 48))
        hbt = mas(sh, (-13, 4)); cbt = ((hbt[0] + mt[0]) / 2 - 2, (hbt[1] + mt[1]) / 2 + 1)
        viga(c, hbt, cbt, 9, VERDE_M, "brazo_t"); viga(c, cbt, mt, 10, VERDE_M, "brazo_t")
        placa(c, [(mt[0] - 4, mt[1] - 3), (mt[0] + 3, mt[1] - 3), (mt[0] + 3, mt[1] + 4), (mt[0] - 4, mt[1] + 4)], VERDE_M, "puno_t")
        placa(c, [(hbt[0] - 6, hbt[1] - 5), (hbt[0] + 4, hbt[1] - 6), (hbt[0] + 5, hbt[1] + 3), (hbt[0] - 6, hbt[1] + 4)], VERDE_M, "hombro_t")
        # la cintura y el peto
        placa(c, [(cx - 8, cy - 6), (cx + 8, cy - 6), (cx + 9, cy + 3), (cx - 9, cy + 3)], GRIS_M, "cintura")
        placa(c, [(sx - 14, sy), (sx + 13, sy), (sx + 10, sy + 14), (cx + 8, cy - 6), (cx - 9, cy - 6), (sx - 13, sy + 14)], NEGRO_M, "torso")
        c.poli([(sx - 9, sy + 2), (sx - 6, sy + 2), (sx, sy + 12), (sx + 6, sy + 2), (sx + 9, sy + 2), (sx, sy + 17)], "]", "_v", lambda x, y: "[" if x < sx else "]")
        c.poli([(sx - 2, sy + 9), (sx + 2, sy + 9), (sx + 3, sy + 12), (sx, sy + 15), (sx - 3, sy + 12)], "(", "_emblema", lambda x, y: "(" if y < sy + 12 else "¿")
        pierna(1, (52 + paso, GS), GRIS_M)
        def cabeza():
            # la cabeza: casco blanco, visor azul, cresta roja y los cuernos amarillos en V
            hx, hy = sx + 1, sy - 9
            for lado in (-1, 1):
                c.poli([(hx + lado * 3, hy - 4), (hx + lado * 5, hy - 4), (hx + lado * 10, hy - 13), (hx + lado * 9, hy - 14)], "(", "cuernos%d" % lado, lambda x, y: "(" if y < hy - 8 else "¿")
            placa(c, [(hx - 6, hy - 6), (hx + 6, hy - 6), (hx + 7, hy + 4), (hx + 3, hy + 8), (hx - 3, hy + 8), (hx - 7, hy + 4)], BLANCO_M, "cabeza")
            c.poli([(hx - 1, hy - 9), (hx + 1, hy - 9), (hx + 1, hy - 3), (hx - 1, hy - 3)], "!", "cuernos_cresta")
            c.poli([(hx - 5, hy - 1), (hx + 6, hy - 1), (hx + 6, hy + 1), (hx - 5, hy + 1)], '"', "_visor", lambda x, y: '"' if y < hy + 1 else "ß")
            c.pon(hx + 4, hy, "o", "_visor")
            c.poli([(hx - 3, hy + 3), (hx + 3, hy + 3), (hx + 2, hy + 7), (hx - 2, hy + 7)], "]", "_boca", lambda x, y: "]" if (y - hy) % 2 else ";")

        if f != "a0": cabeza()
        # el brazo de delante (rojo) y la espada ardiente
        md = {"a0": (44, 12), "a1": (62, 36), "a2": (60, 46), "h1b": (60, 26), "h1c": (60, 24), "h2b": (58, 40), "h2c": (58, 40)}.get(f, (58, 46))
        a = {"a0": -2.5, "a1": -0.4, "a2": 0.65, "h2b": 1.4, "h2c": 1.4}.get(f, 1.35)
        def espada():
            ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
            for k in range(4, 32):
                x, y = md[0] + ux * k, md[1] + uy * k
                for t in (-1.5, -0.5, 0.5, 1.5): c.pon(x + vx * t, y + vy * t, "H" if t < 0 else ("!" if abs(t) > 1 else "¡"), "espada")
            for t in range(-5, 6): c.pon(md[0] + ux * 3 + vx * t, md[1] + uy * 3 + vy * t, "(" if abs(t) < 5 else "¿", "espada")
            c.linea((md[0] - ux * 3, md[1] - uy * 3), (md[0] + ux * 2, md[1] + uy * 2), "3", "espada")
            for k in range(8, 32, 5): EF.fx(c, md[0] + ux * k + vx * 2.5, md[1] + uy * k + vy * 2.5, EF.FUEGO[1], 170)
            return (md[0] + ux * 32, md[1] + uy * 32)
        if f == "a0": tip = espada()                                                # alzada por detrás de la cabeza
        hbd = mas(sh, (12, 5)); cbd = ((hbd[0] + md[0]) / 2 + 2, (hbd[1] + md[1]) / 2 + 2)
        if f != "a0": tip = espada()
        viga(c, hbd, cbd, 10, ROJO_M, "brazo_d"); viga(c, cbd, md, 11, ROJO_M, "brazo_d")
        placa(c, [(md[0] - 4, md[1] - 4), (md[0] + 4, md[1] - 4), (md[0] + 4, md[1] + 4), (md[0] - 4, md[1] + 4)], ROJO_M, "puno_d")
        placa(c, [(hbd[0] - 5, hbd[1] - 6), (hbd[0] + 6, hbd[1] - 5), (hbd[0] + 7, hbd[1] + 4), (hbd[0] - 5, hbd[1] + 5)], ROJO_M, "hombro_d")
        if f == "a0": cabeza()                                                     # con la espada alzada detrás, la cabeza delante
        if f == "a1": EF.media_luna(c, (md[0] - 6, md[1] + 6), 30, -1.4, 0.2, 5, cols=EF.FUEGO)
        if f == "a2": EF.impacto(c, tip[0], tip[1], 8, cols=EF.FUEGO); EF.humo(c, (tip[0], GS - 1), 4, semilla=3, cols=POLVO, fuerza=170)
        VER = EF.VERDE
        if f in ("h1b", "h1c"):                                                     # Reparar: la mano verde en alto y las motas verdes en anillo
            EF.brillo(c, (mt[0], mt[1] - 5), 3, VER[0], 220); aro(c, 46, GS, 18 if f == "h1b" else 26, 4.5, cols=VER); motas(c, (46, GS - 10), 10 if f == "h1b" else 16, 22, cols=VER, semilla=4, sube=10)
        if f in ("h2b", "h2c"):                                                     # Línea de montaje: chispas y un autómata nuevo a su lado
            EF.chispas(c, (70, GS - 6), 6, 5, semilla=3)
            if f == "h2c":
                x0 = 72
                placa(c, [(x0 - 4, GS - 18), (x0 + 4, GS - 18), (x0 + 4, GS - 11), (x0 - 4, GS - 11)], ("Ü", "ç", "Ç", "3"), "_automata_cab")
                c.pon(x0 - 2, GS - 15, "o", "_automata_ojo"); c.pon(x0 + 1, GS - 15, "o", "_automata_ojo")
                placa(c, [(x0 - 6, GS - 10), (x0 + 6, GS - 10), (x0 + 6, GS - 3), (x0 - 6, GS - 3)], ("Ü", "ç", "Ç", "3"), "_automata_cuerpo")
                for dx in (-4, 3): viga(c, (x0 + dx, GS - 3), (x0 + dx, GS), 3, GRIS_M, "_automata_pata%d" % dx)
                aro(c, x0, GS, 8, 2, cols=EF.ORO)
    return gigante("engranaje", (150, 230, 255), dib)

# --------------------------------------------------------------------------------------------- Rykerd, el Imperdonable
PIEL_R = ("Ü", "ç", "Ç"); OSCURO_R = ("ç", "Ç", "ü")
def rykerd():
    """Rykerd dibujado pieza a pieza con poses por fotograma: ver heroe_rykerd.py (la versión anterior queda en rykerd_tubos)"""
    import heroe_rykerd
    return heroe_rykerd.fotos(sys.modules[__name__])

def rykerd_tubos():
    """Rykerd, el Imperdonable, lo que los Hijos del Acero no debieron cazar: un kaiju erguido como Godzilla, de patas
    enormes, la cola gruesa apoyada en el suelo y bracitos; la piel de piedra y hueso parda, las placas dorsales de hueso
    de la cabeza a la cola y el cráneo alargado de Shara Ishvalda, de hueso pardo, con el ojo rojo y las fauces llenas
    de colmillos. La Ira: las placas y las fauces se encienden de rojo y suelta un haz rojo en línea. El Salto: abre las
    membranas de los brazos como alas, salta y cae levantando polvo."""
    ROJO = ((255, 220, 210), (255, 70, 50), (180, 20, 20))
    def dib(c, f):
        alto = -14 if f == "h2b" else 0; baja = {"h2a": 4, "h2c": 2}.get(f, 0); bob = {"w1": -1, "w2": 1}.get(f, 0)
        hip = (40, 50 + bob + alto + baja)
        cab = {"a0": (-4, -6), "a1": (6, 6), "a2": (8, 8), "h1a": (-2, -4), "h1b": (0, -2), "h1c": (2, 0)}.get(f, (0, 0))
        sh = (49, 26 + bob + alto + baja)
        nk = (55 + cab[0] * 0.5, 17 + cab[1] * 0.5 + bob + alto + baja); hd = (61 + cab[0], 12 + cab[1] + bob + alto + baja)
        ira = f in ("h1a", "h1b", "h1c")
        if f == "h2b":
            for x in range(20, 64): c.pon(x, GS, (40, 34, 30), "_sombra")
        # las alas (membranas) en el salto, detrás de todo
        if f in ("h2a", "h2b", "h2c"):
            ab = {"h2a": 0.6, "h2b": 1.0, "h2c": 0.8}[f]
            for lado, base in ((-1, mas(sh, (-6, 2))), (1, mas(sh, (4, 3)))):
                tip = (base[0] + lado * 8 - 10, base[1] - 26 * ab); low = (base[0] - 20 - (4 if lado < 0 else 0), base[1] + 14)
                c.poli([base, tip, (tip[0] - 6, tip[1] + 10), low], "ç" if lado > 0 else "Ç", "ala%d" % lado, lambda x, y: "ü" if (x + y) % 6 == 0 else ("ç" if lado > 0 else "Ç"))
                c.linea(base, tip, "+", "_hueso_ala%d" % lado); c.linea(tip, low, "-", "_hueso_ala%d" % lado)
        # la cola, gruesa, apoyada en el suelo y curvada hacia atrás
        cola = [mas(hip, (-6, 4)), (20, hip[1] + 14 - alto * 0.6), (8, GS - 6 + (alto * 0.3)), (0, GS - 1 + alto * 0.2)]
        for k, (a, b) in enumerate(zip(cola, cola[1:])): miembro(c, a, b, (12, 8, 5)[k], "ç", "ü", "cola", "Ü")
        for k in range(5):
            t = k / 5; x = cola[0][0] + (cola[-1][0] - cola[0][0]) * t; y = cola[0][1] + (cola[-1][1] - cola[0][1]) * t - 5 + t * 2
            c.poli([(x - 2, y + 2), (x + 1, y - 5 + t * 2), (x + 3, y + 2)], "*", "placa_cola%d" % k, lambda X, Y: "*" if X < x + 1 else "+")
            if ira: EF.fx(c, x + 1, y - 3, ROJO[1], 200)
        # la pierna de atrás
        fz = {"w1": 3, "w2": -3}.get(f, 0)
        def pata(k, pie, col):
            base = mas(hip, (-3 + k * 8, 2))
            if f == "h2b": rod, tob, pie = mas(base, (8, 8)), mas(base, (3, 14)), mas(base, (8, 16))
            else: rod, tob = (base[0] + 7, base[1] + 12 - baja), (pie[0] - 5, pie[1] - 8)
            miembro(c, base, rod, 13, col[1], col[2], "pierna%d" % k, col[0]); miembro(c, rod, tob, 9, col[1], col[2], "pierna%d" % k, col[0]); miembro(c, tob, pie, 7, col[1], col[2], "pierna%d" % k, col[0])
            for t in range(3): c.linea((pie[0] + 1 + t * 2, pie[1] - 1), (pie[0] + 3 + t * 2, pie[1]), "*", "_garra%d" % k)
        pata(0, (36 - fz, GS), OSCURO_R)
        # el cuerpo erguido, el vientre claro y las placas dorsales
        (sx, sy), (cx, cy) = sh, hip
        c.poli([(cx - 12, cy + 4), (cx - 14, cy - 6), (sx - 12, sy - 2), (sx - 3, sy - 6), (sx + 9, sy - 2), (sx + 12, sy + 10), (cx + 14, cy - 2), (cx + 9, cy + 7)], "ç", "torso",
               lambda x, y: "Ü" if x > sx + 2 + (y - sy) * 0.2 else ("ç" if x > cx - 4 else "Ç"))
        for j in range(sy + 2, cy, 3): c.linea((sx + 4 + (j - sy) * 0.22, j), (sx + 9 + (j - sy) * 0.15, j), "Ç", "_vientre")
        for k in range(6):                                                           # las placas de hueso, de la nuca a la cadera
            t = k / 5; x = sx - 4 - (sx - cx + 6) * t; y = sy - 6 + (cy - sy) * t
            h = 7 - abs(k - 2)
            c.poli([(x - 3, y + 2), (x - 1, y - h), (x + 2, y - h + 2), (x + 3, y + 2)], "*", "placa%d" % k, lambda X, Y: "*" if X < x else ("+" if Y < y - 2 else "-"))
            if ira: EF.fx(c, x, y - h + 1, ROJO[0], 220); EF.fx(c, x, y - h + 2, ROJO[1], 200)
        # los bracitos con garras
        ab = mas(sh, (6, 8)); mano = mas(ab, (7, 6) if f not in ("h2a", "h2b", "h2c") else (6, -2))
        miembro(c, ab, mano, 4, "ç", "Ç", "brazo", "Ü")
        for t in range(3): c.linea((mano[0] + t, mano[1]), (mano[0] + 2 + t, mano[1] + 2), "*", "_garra_b")
        pata(1, (50 + fz, GS), PIEL_R)
        # el cuello y el cráneo alargado de Shara Ishvalda: hueso pardo, cresta, ojo rojo y fauces de colmillos
        miembro(c, mas(sh, (2, 2)), nk, 11, "ç", "Ç", "cuello", "Ü")
        hx, hy = hd; abre = {"a1": 4, "a2": 1, "h1b": 3, "h1c": 5}.get(f, 1)
        c.poli([(hx - 8, hy - 4), (hx - 2, hy - 8), (hx + 6, hy - 7), (hx + 16, hy - 3), (hx + 20, hy + 1), (hx + 17, hy + 3), (hx - 2, hy + 4), (hx - 8, hy + 3)], "Ü", "cabeza",
               lambda x, y: "Ü" if y < hy - 2 else ("ç" if y < hy + 1 else "Ç"))
        c.poli([(hx - 6, hy + 3 + abre), (hx + 16, hy + 4 + abre), (hx + 12, hy + 7 + abre), (hx - 4, hy + 7 + abre)], "ç", "cabeza_mandibula", lambda x, y: "Ç" if y > hy + 5 + abre else "ç")
        for x in range(int(hx), int(hx + 16), 3): c.pon(x, hy + 4, "*", "_colmillo"); c.pon(x + 1, hy + 3 + abre, "*", "_colmillo")
        if abre > 1:
            for y in range(int(hy + 5), int(hy + 3 + abre)): c.linea((hx, y), (hx + 14, y), "ü" if not ira else "!", "_fauces")
        c.linea((hx - 6, hy - 3), (hx + 12, hy - 3), "Ç", "_surco"); c.linea((hx + 2, hy - 6), (hx + 10, hy - 4), "Ç", "_surco")
        c.pon(hx + 2, hy - 2, "o", "_ojo"); c.pon(hx + 3, hy - 2, "o", "_ojo"); c.pon(hx + 2, hy - 1, "!", "_ojo")
        for k in range(4): c.linea((hx - 6 - k, hy - 4 + k), (hx - 11 - k * 2, hy - 7 + k), "+", "cuernos%d" % k)     # la cresta de cuernos hacia atrás
        boca = (hx + 21, hy + 4)
        if f == "a1": EF.velocidad(c, (boca[0] + 6, boca[1]), 0.2, 8, 3)
        if f == "a2": EF.impacto(c, boca[0] + 3, boca[1] + 1, 7)
        if f == "h1b": EF.brillo(c, (boca[0] + 2, boca[1]), 3.5, ROJO[0], 230)
        if f == "h1c": EF.haz(c, (boca[0] + 1, boca[1]), 26, 0.05, cols=ROJO, grosor=2); EF.brillo(c, (boca[0] + 1, boca[1]), 4, ROJO[0], 255)
        if f == "h2a": EF.humo(c, (44, GS - 1), 3, semilla=2, cols=POLVO, fuerza=150)
        if f == "h2b": EF.velocidad(c, (44, hip[1] + 20), math.pi / 2, 10, 3, col=(220, 220, 220))
        if f == "h2c":
            aro(c, 44, GS, 30, 6, cols=POLVO)
            for (dx, se) in ((-24, 2), (-10, 3), (10, 4), (24, 5)): EF.humo(c, (44 + dx, GS - 3), 4.5, semilla=se, cols=POLVO, fuerza=200)
    return gigante("rykerd", (255, 40, 30), dib)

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
