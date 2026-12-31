"""Las Escuelas de Seosan en el tablero: seis fotogramas por tropa (ocho el Kirin, que vuela), con tablero_anim.py.
Como en los retratos redibujados por el usuario (24-dic-2026): kimonos verdes, armaduras lacadas de láminas rojas y
verdes, máscaras de demonio, sombreros de paja, el sombrero de cesta del monje, el negro de la Sombra; ojos verde agua.

Las reglas de pose son las de las demás facciones: el arma nunca pisa la cabeza, las manos agarran por donde toca y
los puños van encima del mango; cada pieza en su capa. Al generar, el revisor anota lo que pisa una cabeza y las manos
que quedan más lejos de lo que alcanza el brazo, y dibuja hojas/seosan_capas.png (cada pieza de un color).
Uso: python tablero_seosan.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
import efectos as EF
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tablero_criaturas import cuerpo, cuatro_patas
import tropas_px
from tropas_px import PAL

FAC = "seosan"
OJO = (168, 240, 200)
PAL.update({"%": (62, 112, 78), "&": (42, 84, 58), "|": (26, 56, 40),            # kimono verde
            "[": (92, 148, 96), "]": (62, 110, 70),                             # el verde claro del maestro y del yabusame
            "$": (204, 164, 126), ")": (152, 114, 86),                          # piel
            "!": (160, 42, 38), "?": (114, 30, 30), "(": (72, 20, 22),         # laca roja
            "^": (180, 154, 106), "~": (134, 110, 74),                          # paja
            "*": (206, 152, 46), "+": (150, 104, 30),                           # azafrán
            "=": (132, 94, 62), "/": (92, 64, 42),                              # hábito pardo
            "<": (42, 50, 72), ">": (28, 34, 52), "#": (18, 22, 34),           # el negro azulado de la Sombra
            "7": (48, 84, 58), "8": (32, 58, 40), "9": (20, 36, 26),           # laca verde del Gran Maestro
            "1": (100, 168, 124), "2": (66, 124, 90), "3": (40, 82, 60),       # jade del Kirin
            "4": (134, 76, 46), "5": (98, 54, 34), "6": (62, 34, 22),          # el caballo castaño
            "@": (196, 236, 255), "0": (120, 200, 240),                         # el rayo del Kirin
            "{": (196, 190, 180), "}": (142, 136, 128)})                        # barba gris

# --------------------------------------------------------------------------------------------- el revisor
REG = {}; CHOQUES = []; AVISOS = []; _AHORA = ["", []]
_pon0, _img0 = tropas_px.Lienzo.pon, tropas_px.Lienzo.imagen
def _pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza": CHOQUES.append((_AHORA[0], len(_AHORA[1]), p, q))
    _pon0(self, x, y, c, p)
def _img(self, *a, **k):
    _AHORA[1].append(dict(self.px)); im = _img0(self, *a, **k)
    # los efectos de ataque se pintan aparte, encima y sin perfil negro (con brillo y semitransparencia)
    if getattr(self, "efectos", None):
        for (x, y, col, al) in self.efectos:          # el revisor también mira los efectos: ninguno sobre la cabeza
            if al > 120 and self.px.get((x, y), (0, ""))[1] == "cabeza": CHOQUES.append((_AHORA[0], len(_AHORA[1]) - 1, "_efecto", (x, y)))
        p = im.load()
        for (x, y, col, al) in self.efectos:
            if not (0 <= x < im.width and 0 <= y < im.height): continue
            r0, g0, b0, a0 = p[x, y]; t = al / 255
            if a0 == 0: p[x, y] = col + (al,)
            else: p[x, y] = (int(r0 + (col[0] - r0) * t), int(g0 + (col[1] - g0) * t), int(b0 + (col[2] - b0) * t), max(a0, al))
    return im
tropas_px.Lienzo.pon, tropas_px.Lienzo.imagen = _pon, _img

def fin(spec, q):
    e = spec.get("escala", 1.0); d = spec.get("desplaza", (0, 0))
    return (round(20 + (q[0] - 20) * e) + d[0], round(37 + (q[1] - 37) * e) + d[1])

def ap(spec):
    """a_pie con el aviso de alcance: una mano más lejos de lo que llega el brazo se queda colgando del aire"""
    e = spec.get("escala", 1.0); L = 5.5 * e * 2
    for f in FOTOS:
        p = dict(BASE); p.update(spec["poses"].get(f, {})); p = {k: fin(spec, v) for k, v in p.items()}
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        bx, by = nx + (cx - nx) * 0.4 - 1.5 * e, ny + (cy - ny) * 0.4
        for h, m, cual in (((bx - 1.5 * e, by), spec["manos"][f][0], "atrás"), ((bx + 1.5 * e, by), spec["manos"][f][1], "delante")):
            d = math.dist(h, fin(spec, m))
            if d > L - 0.1: AVISOS.append((_AHORA[0], f, cual, round(d, 1), round(L, 1)))
    return a_pie(spec)

def con_agarre(spec, colp):
    """a dos manos: después del brazo de delante se repintan los dos puños encima del asta (el de atrás solo donde se veía)"""
    arma0 = spec["arma"]; vis = {}
    def arma(c, p, f, mt, md):
        vis[f] = [(mt[0] + dx, mt[1] + dy) for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)) if c.px.get((mt[0] + dx, mt[1] + dy), (0, ""))[1] == "mano_brazo_t"]
        arma0(c, p, f, mt, md)
    enc0 = spec.get("encima")
    def encima(c, p, f):
        md = fin(spec, spec["manos"][f][1])
        for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)): c.pon(md[0] + dx, md[1] + dy, colp, "mano_brazo_d")
        for q in vis.get(f, []): c.pon(q[0], q[1], colp, "mano_brazo_t")
        if enc0: enc0(c, p, f)
    spec = dict(spec); spec["arma"] = arma; spec["encima"] = encima
    return spec

def manos_dos(MD, ANG, sep=3):
    """la mano de atrás, sep px más abajo en el mango que la de delante"""
    return {f: ((round(x - math.cos(ANG[f]) * sep), round(y - math.sin(ANG[f]) * sep)), (x, y)) for f, (x, y) in MD.items()}

# --------------------------------------------------------------------------------------------- cabezas
DISCIPULO = ["....kk.....",
             "...kffk....",
             "..kkffkk...",
             ".kffffffk..",
             "kPPPPPPPPk.",
             "kff$$$$$$k.",
             "kff$o$$o$k.",
             "kff%%%%%%k.",
             ".kf%%%%%k..",
             "..kkkkkk..."]

def sombrero_paja(cara):
    return [".....kk.....",
            "....k^^k....",
            "...k^^^~k...",
            "..k^^^^~~k..",
            "kk^^^^^^~~kk",
            "k~~~~~~~~~~k",
            ".kkkkkkkkkk."] + cara

ARQUERO = sombrero_paja(["..kf$o$$ok..", "..k%%%%%%k..", "...kkkkkk..."])
MAESTRO = sombrero_paja(["..k{$o$$ok..", "..k{$$$$$k..", "..k{{{{{{k..", "...k{{{{k...", "....k{{k...."])
HERBOLARIO = sombrero_paja(["..k$$o$$ok..", "..k$$$$$)k..", "...k$$$$k...", "....kkkk...."])

KOMUSO = ["..kkkkkk..",
          ".k^~^~^~k.",
          "k^~^~^~^~k",
          "k~^~^~^~^k",
          "k^~kkkkk^k",
          "k~^kokokek",
          "k^~^~^~^~k",
          "k~^~^~^~^k",
          ".k^~^~^~k.",
          "..kkkkkk.."]

ONI_ROJO = [".g......g.",
            ".gg....gg.",
            "..gg..gg..",
            "...gGGg...",
            "..kkkkkk..",
            ".k((((((k.",
            "k((((((((k",
            "k!!!!!!!!k",
            "k!o!!!!o!k",
            "k!!!!!!!?k",
            "k!P!!!!P?k",
            ".k!!!!!?k.",
            "..kkkkkk.."]

SOMBRA = ["..kkkkkk..",
          ".k<<<<<<k.",
          "k<<<<<<<<k",
          "k<<$$$$$<k",
          "k<<$o$$o<k",
          "k<<######k",
          "k<<######k",
          ".k<<####k.",
          "..kkkkkk.."]

ONI_VERDE = ["g........g",
             "gg......gg",
             ".gg....gg.",
             "..gg..gg..",
             "...gGGg...",
             "..kkkkkk..",
             ".k888888k.",
             "k88888888k",
             "k77777777k",
             "k7o7777o7k",
             "k77777779k",
             "k7P7777P9k",
             ".k777779k.",
             "..kkkkkk.."]

JINGASA = ["....kkk....",
           "...kfffk...",
           "..kfffffk..",
           "kkfffffffkk",
           "kfffffffffk",
           ".kkkkkkkkk.",
           "..k$o$$ok..",
           "..kfffffk..",
           "..kfffffk..",
           "...kkkkk..."]

# --------------------------------------------------------------------------------------------- ropa
def kimono(col, som, osc, cuello="P", obi="e"):
    """el kimono cruzado: el cuello en V de la tela de debajo y el obi"""
    def t(c, p):
        torso_simple(col, som, cinto=False)(c, p)
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        c.linea((nx - 1, ny + 1), (nx + 2, ny + 5), cuello, "_cuello"); c.linea((nx + 3, ny + 1), (nx + 2, ny + 5), cuello, "_cuello")
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), obi, "_obi"); c.linea((cx - 5, cy - 1), (cx + 3, cy - 2), obi, "_obi")
    return t

def hakama(col, som):
    """la falda pantalón, ancha, por encima de las piernas"""
    def f(c, p):
        cx, cy = p["cadera"]; pd, pt = p["pie_d"], p["pie_t"]
        c.poli([(cx - 5, cy - 1), (cx + 4, cy - 2), (pd[0] + 2, pd[1] - 3), (pd[0] - 1, pd[1] - 2), (cx, cy + 4), (pt[0] + 1, pt[1] - 2), (pt[0] - 2, pt[1] - 3)], col, "hakama",
               lambda x, y: som if (x + y) % 4 == 0 or x > cx + 1 else col)
    return f

def laminas(col, som, cuerda, ancho=5):
    """armadura de láminas lacadas: franjas horizontales atadas con cordón"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - ancho, cy + 1), (cx + ancho - 1, cy), (nx + ancho, ny + 4), (nx + ancho - 1, ny), (nx - 2, ny - 1), (nx - ancho - 1, ny + 4)], col, "torso",
               lambda x, y: (cuerda if (y - ny) % 3 == 0 else (col if x < (cx + nx) / 2 else som)))
    return t

# --------------------------------------------------------------------------------------------- armas
def katana(c, mano, ang, largo=13, pieza="arma"):
    """el sable: el puño envuelto, la guarda redonda de oro y la hoja de acero con su curva"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for k in range(-4, 1): c.pon(mano[0] + ux * k, mano[1] + uy * k, "f" if k % 2 else "P", pieza)
    for j in (-1, 0, 1): c.pon(mano[0] + ux * 1.5 + vx * j, mano[1] + uy * 1.5 + vy * j, "G", pieza)
    for k in range(2, largo):
        cur = (k / largo) ** 2 * 1.4                     # la curva, hacia el filo de atrás
        c.pon(mano[0] + ux * k - vx * cur, mano[1] + uy * k - vy * cur, "H" if k < largo - 1 else "S", pieza)
        if k < largo - 2: c.pon(mano[0] + ux * k - vx * (cur - 0.8), mano[1] + uy * k - vy * (cur - 0.8), "S", pieza)

# --------------------------------------------------------------------------------------------- efectos de ataque
import random
BLANCO, HIELO, AZUL = (255, 255, 255), (214, 236, 250), (140, 196, 236)
def fx(c, x, y, col, al=255):
    """un píxel de efecto (se pinta encima de la figura, sin perfil)"""
    if not hasattr(c, "efectos"): c.efectos = []
    c.efectos.append((int(round(x)), int(round(y)), PAL[col] if isinstance(col, str) else col, al))

def media_luna(c, centro, r, a0, a1, grosor=3.5, cols=(BLANCO, HIELO, AZUL), alfa=255):
    """el tajo: un arco de a0 a a1 alrededor de centro, fino en el arranque y grueso hacia la hoja, con el filo blanco
    por fuera y el resto que se apaga hacia dentro"""
    pasos = int(abs(a1 - a0) * r * 2) + 2
    for i in range(pasos + 1):
        t = i / pasos; a = a0 + (a1 - a0) * t
        w = grosor * (math.sin(math.pi * min(1, t * 1.15)) ** 0.7) * (0.35 + 0.65 * t)
        k = 0.0
        while k <= w:
            col = cols[0] if k < 0.8 else (cols[1] if k < w * 0.6 else cols[2])
            al = alfa if k < w * 0.6 else int(alfa * 0.6)
            fx(c, centro[0] + math.cos(a) * (r - k), centro[1] + math.sin(a) * (r - k), col, int(al * (0.45 + 0.55 * t)))
            k += 0.5

def impacto(c, x, y, tam=4, cols=(BLANCO, HIELO, AZUL)):
    """el destello del golpe: rayos cortos alrededor y el centro blanco"""
    for k in range(8):
        a = k * math.pi / 4; largo = tam if k % 2 == 0 else tam * 0.55
        for d in range(1, int(largo) + 1):
            fx(c, x + math.cos(a) * d, y + math.sin(a) * d, cols[0] if d <= 1 else (cols[1] if d < largo - 1 else cols[2]), 255 if d < largo else 160)
    for (dx, dy) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): fx(c, x + dx, y + dy, cols[0])

def velocidad(c, punta, ang, largo=10, lineas=3, col=HIELO):
    """las líneas de velocidad detrás de una punta que avanza"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for n in range(lineas):
        j = (n - (lineas - 1) / 2) * 2.2; L = largo * (1 - abs(j) * 0.12)
        for d in range(2, int(L)):
            fx(c, punta[0] - ux * d + vx * j, punta[1] - uy * d + vy * j, col, int(230 * (1 - d / L)))

def ondas(c, centro, radios, abre=1.0, cols=(BLANCO, HIELO, AZUL)):
    """ondas que se abren hacia delante: arcos de luz cada vez más grandes y más tenues"""
    for n, r in enumerate(radios):
        pasos = int(abre * 2 * r * 2) + 2
        for i in range(pasos + 1):
            a = -abre + 2 * abre * i / pasos
            fx(c, centro[0] + math.cos(a) * r, centro[1] + math.sin(a) * r, cols[min(n, 2)], int(255 * (1 - n * 0.25)))
            fx(c, centro[0] + math.cos(a) * (r - 1), centro[1] + math.sin(a) * (r - 1), cols[2], int(150 * (1 - n * 0.25)))

def chispas(c, centro, n, r, semilla=1, cols=(BLANCO, (196, 236, 255), (120, 200, 240))):
    """chispas eléctricas: zigzags cortos alrededor de un punto"""
    rnd = random.Random(semilla)
    for k in range(n):
        a = rnd.uniform(0, 2 * math.pi); d = rnd.uniform(r * 0.4, r)
        x, y = centro[0] + math.cos(a) * d, centro[1] + math.sin(a) * d
        for s_ in range(3):
            fx(c, x, y, cols[0] if s_ == 0 else cols[1]); x += math.cos(a) + rnd.choice((-1, 1)) * 0.8; y += math.sin(a) + rnd.choice((-1, 1)) * 0.8

def rayo_q(c, p0, p1, semilla, ramas=3, salto=3.5, cols=(BLANCO, (196, 236, 255), (120, 200, 240)), grueso=1):
    """el rayo: un trazo quebrado de p0 a p1, con el núcleo blanco (de grueso px), un halo azul doble a los lados y ramas
    que se abren y se apagan"""
    rnd = random.Random(semilla)
    L = math.dist(p0, p1); n = max(3, int(L / 6)); ux, uy = (p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L; vx, vy = -uy, ux
    pts = [p0]
    for i in range(1, n):
        t = i / n; off = rnd.uniform(-1, 1) * salto * math.sin(math.pi * t) ** 0.6
        pts.append((p0[0] + (p1[0] - p0[0]) * t + vx * off, p0[1] + (p1[1] - p0[1]) * t + vy * off))
    pts.append(p1)
    def trazo(a_, b_, g=grueso, al=255, nucleo=True):
        m = int(max(abs(b_[0] - a_[0]), abs(b_[1] - a_[1])) * 2) + 1
        for i in range(m + 1):
            t = i / m; x, y = a_[0] + (b_[0] - a_[0]) * t, a_[1] + (b_[1] - a_[1]) * t
            # el núcleo nítido (blanco), un píxel de azul claro pegado y un halo muy tenue: se lee el quiebro
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    d = abs(dx) + abs(dy)
                    if d == 0 or (g >= 2 and d == 1 and dy == 1): fx(c, x + dx, y + dy, cols[0] if nucleo else cols[1], al)
                    elif d == 1: fx(c, x + dx, y + dy, cols[1], int(al * 0.75))
                    elif d == 2 and g >= 2: fx(c, x + dx, y + dy, cols[2], int(al * 0.22))
    for a_, b_ in zip(pts, pts[1:]): trazo(a_, b_)
    for k in range(ramas):                    # las ramas: salen del rayo hacia delante, más finas y más tenues
        i = rnd.randint(1, len(pts) - 2); a = math.atan2(uy, ux) + rnd.choice((-1, 1)) * rnd.uniform(0.5, 1.1)
        x, y = pts[i]; largo = rnd.uniform(5, 10); q = [(x, y)]
        for s_ in range(3):
            x += math.cos(a) * largo / 3 + rnd.uniform(-1.2, 1.2); y += math.sin(a) * largo / 3 + rnd.uniform(-1.2, 1.2); q.append((x, y))
        for a_, b_ in zip(q, q[1:]): trazo(a_, b_, g=1, al=210, nucleo=False)
    return pts

def brillo(c, centro, r, col=BLANCO, fuerza=230):
    """un resplandor redondo que se apaga hacia fuera"""
    for dx in range(-int(r), int(r) + 1):
        for dy in range(-int(r), int(r) + 1):
            d = math.hypot(dx, dy)
            if d <= r: fx(c, centro[0] + dx, centro[1] + dy, col, int(fuerza * (1 - d / r) ** 1.6))

def luz_sobre(c, centro, r, col=(214, 240, 255), fuerza=110):
    """la luz del rayo sobre la figura: aclara los píxeles del cuerpo que están cerca"""
    for (x, y) in list(c.px):
        d = math.hypot(x - centro[0], y - centro[1])
        if d < r: fx(c, x, y, col, int(fuerza * (1 - d / r)))

def estela(c, centro, r, a0, a1, n=5, col="p", pieza="_estela"):
    media_luna(c, centro, r, a0, a1, 2.5)

def yumi(c, mano, tira, arriba=15, abajo=8, pieza="arma"):
    """el arco largo de Yumigaoka: más alto que el arquero, con el agarre por debajo de la mitad; la cuerda va de punta a
    punta, o hasta la mano que tensa"""
    x, y = mano; comba = 3 if tira else 1.5
    arr = [(x + comba * math.sin(math.pi * k / arriba) * (1 - k / arriba * 0.3) - (k / arriba) ** 2 * 1.5, y - k) for k in range(arriba + 1)]
    aba = [(x + comba * 0.8 * math.sin(math.pi * k / abajo) - (k / abajo) ** 2 * 1.2, y + k) for k in range(abajo + 1)]
    for (px, py) in arr + aba: c.pon(px, py, "W", pieza)
    for (px, py) in arr[::3] + aba[::3]: c.pon(px - 1, py, "w", pieza)
    c.pon(x, y, "e", pieza); c.pon(x, y + 1, "e", pieza)
    top, bot = arr[-1], aba[-1]
    # la cuerda la tensa la mano de atrás, por el lado lejano de la cabeza: pasa por detrás de ella (la cabeza la tapa)
    def cuerda(a_, b_):
        n = int(max(abs(b_[0] - a_[0]), abs(b_[1] - a_[1])) * 2) + 1
        for i in range(n + 1):
            t = i / n; q = (int(round(a_[0] + (b_[0] - a_[0]) * t)), int(round(a_[1] + (b_[1] - a_[1]) * t)))
            if c.px.get(q, (0, ""))[1] != "cabeza": c.pon(q[0], q[1], "p", "_cuerda")
    if tira: cuerda(top, tira); cuerda(tira, bot)
    else: cuerda(top, bot)

# --------------------------------------------------------------------------------------------- Discípulo de escuela
def discipulo():
    """Discípulo de escuela: el kimono verde ceñido, la cinta blanca en la frente con las puntas al aire, el moño y el
    embozo verde; el sable a dos manos. Anda en guardia media; alza el sable delante de la cara y corta de arriba abajo
    con un tajo que deja estela. La hoja va siempre por delante de la cara."""
    ANG = {"idle": -0.75, "w1": -0.72, "w2": -0.78, "a0": -1.45, "a1": -0.45, "a2": 0.65}
    MD = {"idle": (27, 22), "w1": (27, 23), "w2": (26, 22), "a0": (26, 15), "a1": (30, 19), "a2": (30, 26)}
    def capa(c, p, f):                       # las puntas de la cinta, al aire por detrás de la cabeza
        nx, ny = p["cuello"]; vu = {"w1": 1, "w2": 2, "a1": 2, "a2": 3}.get(f, 0)
        c.linea((nx - 5, ny - 6), (nx - 9 - vu, ny - 5 + vu // 2), "P", "cinta"); c.linea((nx - 5, ny - 5), (nx - 8 - vu, ny - 2), "p", "cinta")
    def arma(c, p, f, mt, md):
        katana(c, md, ANG[f])
        # el corte amplio: la hoja barre desde arriba hasta delante y abajo, y deja la media luna de todo el arco
        # el arco empieza por delante de la cara (nunca la cruza) y barre hasta la hoja
        if f == "a1": media_luna(c, md, 15, -1.85, ANG[f], 5)
        if f == "a2": media_luna(c, md, 15, -1.3, ANG[f], 6.5, alfa=230)
    POS = dict(CUERPO_GOLPE)
    POS["idle"] = dict(cuello=(22, 17))                     # el cuello sobre el pecho, no atrás
    POS["w1"] = dict(CUERPO_GOLPE["w1"], cuello=(22, 18)); POS["w2"] = dict(CUERPO_GOLPE["w2"], cuello=(22, 18))
    return ap(con_agarre({"ojo": OJO, "pierna": ("%", "&"), "brazo": ("%", "&"), "cabeza": DISCIPULO, "ancla": (-3, -12), "bota": "fff",
                          "lienzo": (50, 40), "torso": kimono("%", "&", "|"), "faldon": hakama("&", "|"), "capa": capa, "arma": arma,
                          "poses": POS, "puno": "$", "manos": manos_dos(MD, ANG)}, "$"))

# --------------------------------------------------------------------------------------------- Arquero de Yumigaoka
def arquero():
    """Arquero de Yumigaoka: el sombrero de paja, la armadura ligera de láminas de color paja y el arco largo, más alto
    que él, con el agarre por debajo de la mitad; la aljaba a la espalda. Anda con el arco en la mano; se planta, tensa
    hasta la mejilla y suelta."""
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(17, 32), pie_t=(14, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"a0": FIRME, "a1": dict(FIRME, cuello=(19, 17)), "a2": dict(FIRME, cuello=(19, 17))}
    def capa(c, p, f):                       # la aljaba, con las plumas asomando por encima del hombro
        nx, ny = p["cuello"]
        c.poli([(nx - 6, ny - 3), (nx - 3, ny - 4), (nx - 1, ny + 8), (nx - 4, ny + 9)], "L", "aljaba", lambda x, y: "L" if x < nx - 3 else "l")
        for (dx, dy) in ((-6, -5), (-5, -6), (-4, -5)): c.pon(nx + dx, ny + dy, "P", "plumas")
    def arma(c, p, f, mt, md):
        tira = {"a0": (md[0] - 4, md[1]), "a1": mt}.get(f)
        yumi(c, md, tira)
        if tira: c.linea(tira, (md[0] + 3, md[1]), "W", "_flecha"); c.pon(md[0] + 4, md[1], "H", "_flecha")
        if f == "a0": fx(c, md[0] + 5, md[1], BLANCO, 160)
        if f == "a2":                          # la flecha ya suelta, lejos, con su estela; la cuerda aún vibra
            EF.flecha(c, md[0] + 16, md[1], 0, largo=10)                  # la flecha larga de Yumigaoka, plumas blancas
    return ap({"ojo": OJO, "pierna": ("~", "/"), "brazo": ("~", "/"), "cabeza": ARQUERO, "ancla": (-6, -12), "bota": "eee",
               "lienzo": (46, 40), "torso": laminas("^", "~", "/"), "faldon": hakama("~", "/"), "capa": capa, "arma": arma, "arma_encima": True,
               "poses": POS, "flex": (-1, 1), "puno": "$",
               "manos": {"idle": ((19, 26), (28, 25)), "w1": ((20, 26), (29, 25)), "w2": ((19, 25), (28, 24)),
                         "a0": ((25, 20), (30, 20)), "a1": ((19, 19), (30, 20)), "a2": ((16, 18), (30, 20))}})

# --------------------------------------------------------------------------------------------- Monje de Senkai
def monje_senkai():
    """Monje de Senkai: el sombrero de cesta que le tapa la cabeza, la túnica azafrán y el rosario grande de cuentas
    oscuras. Camina con las manos juntas; las junta delante del pecho, empuja las palmas y suelta una onda de luz."""
    def arma(c, p, f, mt, md):
        nx, ny = p["cuello"]
        for k in range(9):                     # el rosario, colgando del cuello
            t = k / 8; c.pon(nx - 2 + t * 5 + math.sin(t * math.pi) * 1, ny + 2 + math.sin(t * math.pi) * 6, "e" if k % 2 else "w", "_rosario")
        if f == "a0":                          # la luz se junta entre las palmas
            for (dx, dy, al) in ((1, -1, 255), (2, -1, 200), (1, -2, 200), (0, -1, 160), (1, 0, 160), (2, -2, 120), (3, -1, 110)): fx(c, md[0] + dx, md[1] + dy, BLANCO if al > 200 else HIELO, al)
        if f == "a1": ondas(c, (md[0] + 1, md[1] - 1), (3, 6), 0.9)
        if f == "a2": ondas(c, (md[0] + 1, md[1] - 1), (6, 9, 12), 0.8); impacto(c, md[0] + 14, md[1] - 1, 3)
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return ap({"ojo": OJO, "pierna": ("*", "+"), "brazo": ("*", "+"), "cabeza": KOMUSO, "ancla": (-4, -11), "lienzo": (52, 40),
               "torso": tunica("*", "+", "+"), "sin_piernas": True, "arma": arma, "arma_encima": True, "poses": POS, "puno": "$",
               "manos": {"idle": ((21, 24), (24, 23)), "w1": ((21, 25), (24, 24)), "w2": ((21, 24), (24, 23)),
                         "a0": ((22, 22), (25, 21)), "a1": ((23, 21), (29, 21)), "a2": ((23, 21), (30, 21))}})

# --------------------------------------------------------------------------------------------- Guardián de templo (grande)
def guardian():
    """Guardián de templo: la armadura lacada de láminas rojas, la máscara de demonio con colmillos y el yelmo con la
    media luna de oro; la lanza de hoja curva a dos manos. Anda con la lanza alzada delante; la levanta, la barre hacia
    delante y la descarga. El asta va siempre por delante de la máscara."""
    inv = lambda q: (20 + (q[0] - 22) / 1.2, 37 + (q[1] - 42) / 1.2)
    F = {"idle": ((22, 31), (23, 20), (31, 25), -1.25), "w1": ((22, 31), (23, 21), (31, 26), -1.25), "w2": ((22, 31), (23, 20), (30, 25), -1.25),
         "a0": ((21, 31), (20, 20), (26, 31), -0.12), "a1": ((24, 31), (28, 21), (34, 28), -0.06), "a2": ((25, 31), (29, 21), (37, 28), -0.04)}
    # el ataque es de lanza: recoge la lanza a la cintura con la hoja al frente, se lanza a fondo y clava
    PIES = {"idle": ((15, 42), (27, 42)), "w1": ((14, 42), (29, 42)), "w2": ((18, 42), (24, 42)),
            "a0": ((13, 42), (26, 42)), "a1": ((14, 42), (34, 42)), "a2": ((15, 42), (35, 42))}
    POS, MANOS = {}, {}
    for f, (cad, cue, md, a) in F.items():
        rod = [max((ik(mas(cad, d), pie, 6.3, 6.3, flex=s) for s in (1, -1)), key=lambda r: r[0]) for d, pie in zip(((-2, 0), (2, 0)), PIES[f])]
        POS[f] = {"cadera": inv(cad), "cuello": inv(cue), "rodilla_t": inv(rod[0]), "pie_t": inv(PIES[f][0]), "rodilla_d": inv(rod[1]), "pie_d": inv(PIES[f][1])}
        mt = (round(md[0] - math.cos(a) * 4), round(md[1] - math.sin(a) * 4))
        MANOS[f] = (inv(mt), inv(md))
    def arma(c, p, f, mt, md):
        a = F[f][3]; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        culo = (md[0] - ux * 9, md[1] - uy * 9); cab = (md[0] + ux * 12, md[1] + uy * 12)
        asta(c, culo, cab, "!", "?")
        for k in range(7):                     # la hoja curva
            cur = (k / 6) ** 2 * 2
            c.pon(cab[0] + ux * k + vx * cur, cab[1] + uy * k + vy * cur, "H" if k < 6 else "S", "arma")
            if k < 5: c.pon(cab[0] + ux * k + vx * (cur + 1), cab[1] + uy * k + vy * (cur + 1), "S", "arma")
        for j in (-1, 1): c.pon(cab[0] + vx * j * 1.5, cab[1] + vy * j * 1.5, "G", "arma")
        tip = (cab[0] + ux * 7, cab[1] + uy * 7)
        # la escuela del templo: antes de clavar, la lanza da un molinete completo alrededor de las manos
        if f == "a0": media_luna(c, md, 11, 2.9, 0.4, 3, alfa=200)              # el molinete pasa por debajo de las manos
        if f == "a1": media_luna(c, md, 12, 0.9, -0.5, 3.5); velocidad(c, (tip[0] - 3, tip[1]), a, 10, 2)
        if f == "a2": velocidad(c, tip, a, 9, 2); impacto(c, tip[0] + 2, tip[1], 5)
    def faldon(c, p):                        # las faldas de láminas sobre los muslos
        cx, cy = p["cadera"]
        c.poli([(cx - 6, cy - 1), (cx + 5, cy - 2), (cx + 6, cy + 5), (cx - 7, cy + 5)], "!", "kusazuri", lambda x, y: "(" if (y - cy) % 3 == 0 else ("!" if x < cx else "?"))
    return ap(con_agarre({"ojo": (255, 138, 90), "pierna": ("?", "("), "brazo": ("!", "?"), "cabeza": ONI_ROJO, "ancla": (-4, -13), "bota": "(((",
                          "lienzo": (66, 46), "desplaza": (2, 5), "escala": 1.2, "grueso": 1, "caderas": ((-2, 0), (2, 0)),
                          "torso": laminas("!", "?", "(", 6), "faldon": faldon, "arma": arma, "poses": POS, "puno": "(", "manos": MANOS}, "("))

# --------------------------------------------------------------------------------------------- Sombra de Tetsumura
def sombra():
    """Sombra de Tetsumura: de negro azulado de los pies a la cabeza, la cara tapada y los ojos verde agua; la hoja corta
    en la mano y el shuriken en la otra. Se escurre agachada; amaga, se lanza y apuñala, y la hoja deja estela."""
    AG = dict(cadera=(19, 28), cuello=(22, 19), rodilla_t=(15, 32), pie_t=(12, 37), rodilla_d=(24, 31), pie_d=(27, 37))
    POS = {"idle": AG, "w1": dict(AG, rodilla_d=(25, 32), pie_d=(29, 37), rodilla_t=(15, 33), pie_t=(11, 36)),
           "w2": dict(AG, rodilla_t=(21, 32), pie_t=(23, 37), rodilla_d=(20, 33), pie_d=(16, 36)),
           "a0": dict(cadera=(18, 29), cuello=(19, 20), rodilla_t=(14, 33), pie_t=(11, 37), rodilla_d=(23, 32), pie_d=(25, 37)),
           "a1": dict(cadera=(22, 27), cuello=(27, 19), rodilla_t=(16, 31), pie_t=(11, 35), rodilla_d=(27, 30), pie_d=(31, 35)),
           "a2": dict(cadera=(23, 28), cuello=(27, 20), rodilla_t=(17, 32), pie_t=(12, 37), rodilla_d=(28, 31), pie_d=(32, 37))}
    def estrella(c, x, y, giro):
        """el shuriken en vuelo: cuatro puntas de acero que giran (en cruz o en aspa) con el brillo del centro"""
        pts = ((1, 0), (2, 0), (-1, 0), (-2, 0), (0, 1), (0, 2), (0, -1), (0, -2)) if giro % 2 == 0 else ((1, 1), (2, 2), (-1, -1), (-2, -2), (1, -1), (2, -2), (-1, 1), (-2, 2))
        for (dx, dy) in pts: fx(c, x + dx, y + dy, (214, 222, 232) if abs(dx) + abs(dy) < 3 else (150, 160, 176), 255)
        fx(c, x, y, BLANCO)
    def arma(c, p, f, mt, md):
        if f in ("idle", "w1", "w2"):        # al paso, la hoja corta en la mano
            a = 0.6; ux, uy = math.cos(a), math.sin(a)
            for k in range(1, 6): c.pon(md[0] + 1 + ux * k, md[1] + uy * k, "H" if k < 5 else "S", "arma")
            c.pon(md[0] + 1, md[1] - 1, "G", "arma")
        # la escuela de las sombras: guarda la hoja, saca el shuriken y lo lanza; vuela girando y se clava lejos
        if f == "a1": estrella(c, md[0] + 9, md[1] - 1, 0); velocidad(c, (md[0] + 7, md[1] - 1), 0, 6, 2)
        if f == "a2":
            estrella(c, md[0] + 17, md[1] - 1, 1); velocidad(c, (md[0] + 15, md[1] - 1), 0, 8, 2)
            impacto(c, md[0] + 19, md[1] - 1, 3)
    def detras(c, p, f):                     # el shuriken de reserva en la mano de atrás, al paso
        if f in ("idle", "w1", "w2", "a0"):  # al armar el lanzamiento, el shuriken asoma en la mano de atrás
            m = fin({}, POS_M[f][0]); c.rejilla(m[0] - 1, m[1] - 2, [".S.", "SkS", ".S."], "shuriken")
    POS_M = {"idle": ((19, 27), (25, 26)), "w1": ((20, 27), (26, 26)), "w2": ((19, 26), (25, 25)),
             "a0": ((14, 25), (23, 26)), "a1": ((22, 24), (31, 21)), "a2": ((23, 24), (31, 23))}
    return ap({"ojo": OJO, "pierna": ("<", ">"), "brazo": ("<", ">"), "cabeza": SOMBRA, "ancla": (-6, -10), "bota": "###", "lienzo": (46, 40),
               "torso": torso_simple("<", ">", cinto=False, ancho=4), "capa": detras, "arma": arma, "poses": POS, "puno": ">", "brazo_t_tras_pierna": True,
               "manos": POS_M})

# --------------------------------------------------------------------------------------------- Maestro de escuela
def maestro():
    """Maestro de escuela: viejo, de barba gris bajo el sombrero de paja, el kimono verde claro con el emblema y los dos
    sables al cinto. Anda tranquilo con la mano en la empuñadura; se agacha, desenvaina de un tajo y la hoja queda al
    frente. La vaina sigue en la cadera."""
    POS = {"a0": dict(cadera=(19, 28), cuello=(19, 19), rodilla_d=(24, 32), pie_d=(27, 37), rodilla_t=(15, 33), pie_t=(12, 37)),
           "a1": dict(cadera=(21, 28), cuello=(24, 19), rodilla_d=(26, 32), pie_d=(30, 37), rodilla_t=(16, 33), pie_t=(11, 37)),
           "a2": dict(cadera=(22, 28), cuello=(25, 19), rodilla_d=(27, 32), pie_d=(30, 37), rodilla_t=(17, 33), pie_t=(12, 37)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    def vainas(c, p):                        # las dos vainas cruzadas en la cadera, por delante del obi
        cx, cy = p["cadera"]
        c.linea((cx - 7, cy + 1), (cx + 5, cy - 4), "f", "vaina"); c.linea((cx - 7, cy + 2), (cx + 5, cy - 3), "e", "vaina")
        c.linea((cx - 5, cy + 2), (cx + 3, cy - 1), "f", "vaina_corta")
        c.pon(cx + 6, cy - 4, "G", "vaina"); c.pon(cx + 7, cy - 5, "f", "vaina"); c.pon(cx + 8, cy - 5, "P", "vaina")
    def arma(c, p, f, mt, md):
        if f in ("a1", "a2"):
            a = -0.4 if f == "a1" else -0.95; katana(c, md, a)
            # desenvaina de abajo arriba: la media luna arranca en la vaina, junto a la cadera, y sube hasta la hoja
            media_luna(c, md, 13, 1.1, a, 3.5 if f == "a1" else 4.5, alfa=255 if f == "a1" else 220)
    def torso(c, p):
        kimono("[", "]", "%", "p")(c, p); (nx, ny) = p["cuello"]; c.rejilla(nx - 3, ny + 3, [".g.", "gjg", ".g."], "_emblema")
    return ap({"ojo": OJO, "pierna": ("]", "%"), "brazo": ("[", "]"), "cabeza": MAESTRO, "ancla": (-4, -12), "bota": "fff", "brazo_t_tras_pierna": True,
               "lienzo": (50, 40), "torso": torso, "faldon": lambda c, p: (hakama("%", "&")(c, p), vainas(c, p)), "arma": arma, "arma_encima": True,
               "poses": POS, "puno": "$",
               # el brazo de atrás cuelga casi recto por detrás del cuerpo: ni el codo ni la manga asoman por la espalda
               "manos": {"idle": ((20, 31), (26, 24)), "w1": ((20, 31), (26, 25)), "w2": ((20, 31), (25, 24)),
                         "a0": ((20, 31), (26, 24)), "a1": ((21, 31), (31, 21)), "a2": ((22, 31), (32, 23))}})

# --------------------------------------------------------------------------------------------- Monje herbolario
def herbolario():
    """Monje herbolario: el hábito pardo, el sombrero de paja y el cuenco de madera con hierbas. Es apoyo: camina con
    el cuenco en las manos; lo alza y de él suben hojas y motas verdes que van hacia los suyos."""
    def arma(c, p, f, mt, md):
        x, y = md[0] - 2, md[1]
        c.rejilla(x - 1, y - 1, ["k%&%k..", "kWWWWWk", ".kwwwk."], "cuenco")
        VERDE = ((190, 250, 170), (120, 220, 130), (70, 170, 90))
        def mota(px_, py_, al=255):              # una mota de curación: una crucecita verde con el centro claro
            fx(c, px_, py_, VERDE[0], al)
            for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)): fx(c, px_ + dx, py_ + dy, VERDE[1], int(al * 0.7))
        if f == "a1":
            for k in range(3): mota(x + 6 + math.cos(k * 2.1) * 2, y - 3 - k * 2, 255 - k * 40)
        if f == "a2":                            # suben en espiral hacia los suyos, y algunas hojas
            for k in range(6): mota(x + 4 + k * 1.6 + math.cos(k * 1.3) * 2.5, y - 4 - k * 1.5 + math.sin(k * 1.3) * 1.5, 255 - k * 25)
            for (dx, dy) in ((5, -2), (10, -6)): fx(c, x + dx, y + dy, (92, 148, 96)); fx(c, x + dx + 1, y + dy - 1, (62, 110, 70))
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(21, 17), cadera=(20, 27)), "a2": dict(cuello=(22, 17), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return ap({"ojo": OJO, "pierna": ("=", "/"), "brazo": ("=", "/"), "cabeza": HERBOLARIO, "ancla": (-6, -12), "lienzo": (46, 40),
               "torso": tunica("=", "/", "/"), "sin_piernas": True, "arma": arma, "arma_encima": True, "poses": POS, "puno": "$",
               "manos": {"idle": ((22, 26), (27, 26)), "w1": ((22, 27), (27, 27)), "w2": ((21, 26), (26, 26)),
                         "a0": ((22, 24), (27, 23)), "a1": ((22, 21), (27, 19)), "a2": ((23, 21), (28, 19))}})

# --------------------------------------------------------------------------------------------- Gran Maestro de Kaishoto
def gran_maestro():
    """Gran Maestro de Kaishoto: la armadura lacada verde, la máscara de demonio con los ojos de oro, el yelmo de grandes
    cuernos dorados y el estandarte a la espalda; el abanico de mando. Avanza firme; alza el abanico, lo barre adelante y
    lo deja apuntando, y salta un destello dorado (manda a los suyos)."""
    def capa(c, p, f):                       # el estandarte a la espalda: el asta y la bandera verde con el emblema de oro
        nx, ny = p["cuello"]; ond = {"w1": 1, "w2": -1, "a1": 1}.get(f, 0)
        # el sashimono: estrecho y alto, asomando por encima de los hombros
        c.linea((nx - 5, ny + 6), (nx - 5, ny - 18), "w", "asta_estandarte")
        c.poli([(nx - 6, ny - 17), (nx - 10, ny - 17 + ond), (nx - 10, ny - 4 + ond), (nx - 6, ny - 4)], "%", "estandarte", lambda x, y: "&" if x < nx - 8 else "%")
        c.pon(nx - 8, ny - 12 + ond, "g", "_emblema"); c.pon(nx - 8, ny - 11 + ond, "G", "_emblema")
    def arma(c, p, f, mt, md):
        a = {"a0": -1.5, "a1": -0.5, "a2": -0.15}.get(f, -1.0); ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        c.linea(md, (md[0] + ux * 3, md[1] + uy * 3), "e", "abanico")
        for k in range(3, 7):
            w = 1 + (k - 3) * 0.6
            for j in (-w, 0, w): c.pon(md[0] + ux * k + vx * j, md[1] + uy * k + vy * j, "f" if abs(j) < 0.5 else "G", "abanico")
        tip = (md[0] + ux * 7, md[1] + uy * 7)
        if f == "a1": media_luna(c, md, 8, -1.6, a, 2.5, cols=((255, 244, 184), (244, 204, 96), (196, 144, 52)))          # el barrido del abanico
        if f == "a2":                            # la orden: una onda dorada que sale del abanico, con destellos
            ondas(c, tip, (3, 6, 9), 0.85, cols=((255, 244, 184), (244, 204, 96), (196, 144, 52)))
            for (dx, dy) in ((11, -5), (13, 4), (15, -1)): impacto(c, tip[0] + dx, tip[1] + dy, 2, cols=((255, 244, 184), (244, 204, 96), (196, 144, 52)))
    POS = dict(CUERPO_GOLPE)
    return ap({"ojo": (255, 211, 106), "pierna": ("8", "9"), "brazo": ("7", "8"), "cabeza": ONI_VERDE, "ancla": (-4, -14), "bota": "999",
               "lienzo": (58, 46), "desplaza": (0, 6),
               "torso": laminas("7", "8", "9"), "faldon": lambda c, p: c.poli([(p["cadera"][0] - 6, p["cadera"][1] - 1), (p["cadera"][0] + 5, p["cadera"][1] - 2), (p["cadera"][0] + 6, p["cadera"][1] + 5), (p["cadera"][0] - 7, p["cadera"][1] + 5)],
                                                                    "7", "kusazuri", lambda x, y: "9" if (y - p["cadera"][1]) % 3 == 0 else "8"),
               "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "9",
               "manos": {"idle": ((17, 26), (27, 23)), "w1": ((17, 27), (27, 24)), "w2": ((16, 26), (26, 23)),
                         "a0": ((16, 25), (25, 13)), "a1": ((18, 25), (30, 18)), "a2": ((18, 25), (32, 21))}})

# --------------------------------------------------------------------------------------------- Lancero de templo
def lancero():
    """Lancero de templo: el sombrero negro de ala plana, el embozo negro, la armadura lacada roja; el yari largo.
    Avanza con la lanza alta; estocada a fondo."""
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 15, mt[1] - uy * 15); punta = (md[0] + ux * 7, md[1] + uy * 7)
        asta(c, culo, punta); punta_acero(c, punta, a, 5)
        tip = (punta[0] + ux * 5, punta[1] + uy * 5)
        # la escuela del yari: tres estocadas tan rápidas que se ven las puntas de antes, por encima y por debajo
        if f == "a1":
            velocidad(c, (tip[0] - 2, tip[1]), a, 12, 2)
            for dy, al in ((-3, 150), (3, 110)):
                for k in range(7): fx(c, tip[0] - k, tip[1] + dy, (214, 222, 232), max(40, al - k * 18))
                fx(c, tip[0] + 1, tip[1] + dy, BLANCO, al)
        if f == "a2":
            impacto(c, tip[0] + 1, tip[1], 4); impacto(c, tip[0] - 1, tip[1] - 3, 2); impacto(c, tip[0] - 1, tip[1] + 3, 2)
    return ap(con_agarre({"ojo": OJO, "pierna": ("f", "c"), "brazo": ("!", "?"), "cabeza": JINGASA, "ancla": (-5, -12), "bota": "fff",
                          "lienzo": (54, 40), "desplaza": (3, 0),
                          "torso": laminas("!", "?", "("), "faldon": hakama("f", "c"), "arma": arma, "poses": CUERPO_ESTOCADA, "puno": "$",
                          "manos": {"idle": ((21, 25), (26, 21)), "w1": ((21, 26), (26, 22)), "w2": ((20, 25), (25, 21)),
                                    "a0": ((15, 26), (21, 24)), "a1": ((21, 26), (28, 23)), "a2": ((24, 25), (31, 23))}}, "$"))

# --------------------------------------------------------------------------------------------- Arquero yabusame (a caballo)
def yabusame():
    """Arquero yabusame: el caballo castaño con la lista blanca y la crin oscura; encima, el arquero de sombrero de paja
    y kimono verde claro con el arco largo de Yumigaoka. Galopa con el arco en la mano; tensa, suelta y la flecha sale
    por delante."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(60, 49, OJO, EQ); c.fuerte = ("arma", "brazo", "mano")
        dy = 3 + {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "4", "5", "6", "6", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        sube = -2 if f == "a0" else 0
        for (x, y) in ((50, 15), (51, 16), (52, 17)): c.pon(x, y + dy + sube, "P", "_lista")          # la lista blanca
        for (x, y) in [(40, 14), (39, 16), (38, 18), (37, 20), (41, 13)]: c.pon(x, y + dy, "6", "_crin")
        c.poli(g([(22, 20), (32, 20), (33, 25), (21, 25)]), "!", "silla", lambda x, y: "!" if y < 23 + dy else "?")
        c.tramo(*g([(27, 21), (30, 26)]), 3, "]", "%", "pierna_j"); c.tramo(*g([(30, 26), (29, 30)]), 2, "]", "%", "pierna_j")
        c.poli(g([(24, 11), (30, 11), (32, 16), (30, 21), (24, 21), (23, 15)]), "[", "jinete", lambda x, y: "[" if x < 28 else "]")
        c.rejilla(21, 0 + dy, ARQUERO, "cabeza")
        tira = f in ("a0", "a1")
        mano = (34, 14 + dy)
        cuerda = (28, 14 + dy) if f == "a1" else ((31, 14 + dy) if f == "a0" else None)
        yumi(c, mano, cuerda, 12, 7)
        if tira: c.linea(cuerda, (mano[0] + 3, mano[1]), "W", "_flecha"); c.pon(mano[0] + 4, mano[1], "H", "_flecha")
        if f == "a0": fx(c, mano[0] + 5, mano[1], BLANCO, 160)
        if f == "a2":                            # la flecha ya suelta, lejos, con su estela
            EF.flecha(c, mano[0] + 19, mano[1], 0, largo=10)
        h = (29, 13 + dy)
        brazo(c, h, ik(h, mano, 3.5, 3.5, 1), mano, "[", "]", "brazo_d", "$")
        if cuerda: brazo(c, (26, 13 + dy), ik((26, 13 + dy), cuerda, 3, 3, -1), cuerda, "[", "]", "brazo_t", "$")
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Kirin (vuela)
def kirin():
    """Kirin: el ciervo dragón de escamas de jade, las astas de oro, la crin de rayos que chisporrotea y la cola de
    dragón con su borla. Vuela siempre: galopa en el aire, con las patas que se estiran y se recogen y unas nubecillas
    bajo las pezuñas; nunca toca el suelo. Para atacar se encabrita y suelta por el cuerno un rayo en línea recta."""
    fotos = {}
    # (rodilla, pezuña) de la delantera y de la trasera, relativas al hombro y a la cadera: estiradas o recogidas
    ESTIRADO = (((4, 4), (9, 5)), ((-4, 4), (-9, 6)))
    RECOGIDO = (((3, 5), (1, 8)), ((-2, 5), (1, 8)))
    MEDIO = (((3, 5), (6, 8)), ((-3, 5), (-5, 8)))
    PATAS = {"idle": MEDIO, "w1": ESTIRADO, "w2": RECOGIDO, "v1": ESTIRADO, "v2": RECOGIDO, "a0": RECOGIDO, "a1": ESTIRADO, "a2": ESTIRADO}
    for f in FOTOS + VUELO:
        c = Lienzo(82, 54, (240, 240, 160), EQ); c.fuerte = ("astas", "cabeza_k")
        dy = {"w1": -1, "w2": 1, "a0": -2, "v1": -1, "v2": 1}.get(f, 0) + 8
        sube = 3 if f == "a0" else 0
        hom, cad = (32, 27 + dy - sube), (16, 28 + dy)
        (dr, dp), (tr, tp) = PATAS[f]
        def pata_k(base, rod, pez, cols, pieza):
            pts = [base, (base[0] + rod[0], base[1] + rod[1]), (base[0] + pez[0], base[1] + pez[1])]
            pata(c, pts, [4, 3], cols[0], cols[1], "k", pieza)
            c.rejilla(int(pts[2][0]) - 1, int(pts[2][1]), ["gg"], pieza + "_pezuna")
            return pts[2]
        # las patas de lejos, en sombra
        pata_k((hom[0] - 2, hom[1]), dr, (dp[0] - 2, dp[1] - 1), ("2", "3"), "pata_dl"); pata_k((cad[0] + 2, cad[1]), tr, (tp[0] + 1, tp[1] - 1), ("2", "3"), "pata_tl")
        ond = {"w1": -1, "w2": 1, "v1": -1, "v2": 1, "a1": 1}.get(f, 0)
        cola = [(12, 25), (9, 23 + ond), (6, 25 - ond), (4, 22 + ond)]
        for a_, b_ in zip(cola, cola[1:]): c.tramo((a_[0], a_[1] + dy), (b_[0], b_[1] + dy), 3, "2", "3", "cola")
        for (x, y) in ((0, 19), (1, 18), (0, 21), (-1, 20)): c.pon(x + 4, y + ond + dy, "@", "_borla")
        cuerpo(c, 24, 26 + dy - sube // 2, 11, 5.5, "1", "2", "3")
        for k in range(6): c.pon(16 + k * 3, 28 + dy - sube // 2 + (k % 2), "3", "_escamas")
        c.poli([(30, 23 + dy - sube), (36, 15 + dy - sube), (41, 17 + dy - sube), (38, 26 + dy - sube), (33, 29 + dy - sube)], "1", "cuello", lambda x, y: "2" if x > 38 else "1")
        hx, hy = 37, 10 + dy - sube
        c.rejilla(hx, hy, ["..kkkk....", ".k1111k...", "k111o11kk.", "k1111111kk", ".k2222211k", "..kkk22kk."], "cabeza_k")
        c.linea((hx + 3, hy), (hx + 1, hy - 4), "g", "astas"); c.linea((hx + 1, hy - 4), (hx - 1, hy - 6), "G", "astas"); c.pon(hx + 2, hy - 3, "G", "astas")
        c.linea((hx + 5, hy), (hx + 6, hy - 5), "g", "astas"); c.pon(hx + 7, hy - 6, "G", "astas")
        # la crin de rayos: chisporrotea a lo largo del cuello y cambia de forma en cada fotograma
        n_f = (FOTOS + VUELO).index(f)
        crin = [(35 - k * 2.2, 14 + dy - sube + k * 2.1) for k in range(6)]
        rnd = random.Random(10 + n_f)
        for k, (x0, y0) in enumerate(crin):
            alto = rnd.randint(2, 4) + (2 if f in ("a0", "a1", "a2") else 0)
            x, y = x0, y0
            for s_ in range(alto):
                fx(c, x, y, BLANCO if s_ == 0 else ((196, 236, 255) if s_ < alto - 1 else (120, 200, 240)), 255 - s_ * 30)
                x += rnd.choice((-1, 0, 1)) - 0.4; y -= 1
        p1 = pata_k(hom, dr, dp, ("1", "2"), "pata_dc"); p2 = pata_k(cad, tr, tp, ("1", "2"), "pata_tc")
        for (px, py) in (p1, p2):                # las nubecillas bajo las pezuñas
            c.rejilla(int(px) - 2, int(py) + 2, [".pp.", "pPPp"], "_nube")
        cuerno = (hx + 7, hy - 6)
        puntas = [(hx - 1, hy - 6), (hx + 7, hy - 6)]
        if f == "a0":                            # carga: se forma una bola de luz en el cuerno y saltan arcos entre las astas
            brillo(c, cuerno, 5, (196, 236, 255), 200); brillo(c, cuerno, 2.5, BLANCO, 255)
            rayo_q(c, puntas[0], puntas[1], semilla=21, ramas=0, salto=2, cols=((230, 246, 255), (160, 216, 250), (110, 170, 230)))
            chispas(c, cuerno, 10, 7, semilla=4)
        if f == "a1":                            # sale el rayo: quebrado, grueso, con ramas; la cabeza ya se ilumina
            luz_sobre(c, cuerno, 12, fuerza=80)
            brillo(c, cuerno, 4, BLANCO, 255)
            rayo_q(c, cuerno, (cuerno[0] + 20, cuerno[1] + 3), semilla=6, ramas=2, salto=5, grueso=2)
            chispas(c, cuerno, 6, 5, semilla=5)
        if f == "a2":                            # el rayo entero en línea recta, con otro más tenue al lado; estalla al llegar
            fin_r = (c.w - 11, cuerno[1] + 5)
            luz_sobre(c, cuerno, 16, fuerza=110)
            rayo_q(c, (cuerno[0] + 3, cuerno[1] + 2), (fin_r[0] - 4, fin_r[1] - 3), semilla=11, ramas=1, salto=4,
                   cols=((196, 236, 255), (140, 200, 240), (90, 150, 210)))
            rayo_q(c, cuerno, fin_r, semilla=8, ramas=4, salto=6, grueso=2)
            brillo(c, cuerno, 4, BLANCO, 255)
            brillo(c, fin_r, 7, (196, 236, 255), 210)
            impacto(c, fin_r[0], fin_r[1], 7, cols=(BLANCO, (196, 236, 255), (120, 200, 240)))
            for k in range(12):                  # el anillo del estallido
                t = k * math.pi / 6; fx(c, fin_r[0] + math.cos(t) * 5, fin_r[1] + math.sin(t) * 5, (196, 236, 255), 200)
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Discípulo de escuela", discipulo), ("cazador", "Arquero de Yumigaoka", arquero), ("arcanista", "Monje de Senkai", monje_senkai),
          ("paladin", "Guardián de templo", guardian), ("picaro", "Sombra de Tetsumura", sombra), ("maestro", "Maestro de escuela", maestro),
          ("monje", "Monje herbolario", herbolario), ("lider", "Gran Maestro de Kaishoto", con_habilidad(gran_maestro, FAC)), ("piquero", "Lancero de templo", lancero),
          ("hostigador", "Arquero yabusame", yabusame), ("kirin", "Kirin", kirin)]

COLORES_CAPAS = {"cabeza": (230, 210, 90), "torso": (150, 150, 150), "brazo_d": (60, 200, 120), "mano_brazo_d": (160, 255, 190),
                 "brazo_t": (60, 90, 200), "mano_brazo_t": (120, 160, 255), "pierna_t": (90, 60, 140), "pierna_d": (180, 120, 220)}
def capas(lista, ruta):
    E = 4; filas = []
    for clave, _, fotos in lista:
        fila = []
        for i, f in enumerate([k for k in FOTOS + VUELO if k in fotos]):
            px = REG[clave][i]; w, h = fotos[f].size
            im = Image.new("RGBA", (w, h), (28, 28, 30, 255)); p = im.load()
            for (x, y), (_, pz) in px.items():
                if 0 <= x < w and 0 <= y < h:
                    col = COLORES_CAPAS.get(pz)
                    if col is None: col = (220, 60, 40) if pz.startswith(("arma", "abanico", "cuenco", "shuriken", "vaina")) else ((255, 255, 255) if pz.startswith("_") else (120, 110, 100))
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
    hoja_rev(FAC, lista); capas(lista, os.path.join(HOJAS, "seosan_capas.png"))
    nombres = FOTOS + VUELO; vistos = {}
    for (k, i, pz, q) in CHOQUES: vistos.setdefault((k, nombres[i] if i < len(nombres) else i, pz), []).append(q)
    for (k, f, pz), qs in sorted(vistos.items(), key=str): print("pisa la cabeza:", k, f, pz, len(qs))
    for a in AVISOS: print("mano fuera de alcance:", *a)
    print("ok", FAC, [k for k, _, _ in lista])
