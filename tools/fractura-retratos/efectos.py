"""Efectos de ataque comunes a todas las facciones del tablero (25-dic-2026), los mismos que Seosan: se pintan aparte,
encima de la figura y sin perfil negro, con brillo y semitransparencia (antes llevaban el perfil de las figuras y
parecían cadenas de puntos). Al importar este módulo, el lienzo pinta sus efectos al hacer la imagen; si un efecto cae
sobre una cabeza, se avisa al terminar.

  fx(c, x, y, col, alfa)                      un píxel de efecto
  media_luna(c, centro, r, a0, a1, grosor)    el tajo: arco fino al arrancar y grueso hacia la hoja, filo blanco
  impacto(c, x, y, tam)                       el destello del golpe
  velocidad(c, punta, ang, largo, lineas)     líneas de velocidad detrás de una punta que avanza
  ondas(c, centro, radios, abre)              ondas que se abren hacia delante
  chispas(c, centro, n, r)                    chispas eléctricas
  rayo_q(c, p0, p1, semilla, ramas, salto)    el rayo quebrado con núcleo, halo y ramas
  brillo(c, centro, r, col)                   un resplandor redondo
  luz_sobre(c, centro, r)                     la luz de un efecto sobre la figura
  humo(c, centro, r, semilla, col)            una bocanada de humo o polvo, que se deshace
  llamas(c, base, ang, largo)                 un chorro de fuego
  proyectil(c, x, y, ang, largo, cols)        un proyectil genérico con su estela (mejor los de forma propia:)
  flecha, flecha_corta, virote, jabalina, esquirlas, frasco, bala, monedas: cada tipo con su dibujo y su perfil"""
import math, random, atexit
import tropas_px
from tropas_px import PAL

BLANCO, HIELO, AZUL = (255, 255, 255), (214, 236, 250), (140, 196, 236)
ORO = ((255, 244, 184), (244, 204, 96), (196, 144, 52))
FUEGO = ((255, 244, 200), (255, 190, 80), (220, 96, 40))
VERDE = ((200, 255, 170), (120, 220, 120), (60, 150, 80))
CHOQUES_FX = []

_img0 = tropas_px.Lienzo.imagen
def _img(self, *a, **k):
    im = _img0(self, *a, **k)
    if getattr(self, "efectos", None):
        for (x, y, col, al) in self.efectos:
            if al > 120 and self.px.get((x, y), (0, ""))[1] == "cabeza": CHOQUES_FX.append((x, y))
        p = im.load()
        for (x, y, col, al) in self.efectos:
            if not (0 <= x < im.width and 0 <= y < im.height): continue
            r0, g0, b0, a0 = p[x, y]; t = al / 255
            if a0 == 0: p[x, y] = col + (al,)
            else: p[x, y] = (int(r0 + (col[0] - r0) * t), int(g0 + (col[1] - g0) * t), int(b0 + (col[2] - b0) * t), max(a0, al))
        self.efectos = []
    return im
if not getattr(tropas_px.Lienzo, "_con_efectos", False):
    tropas_px.Lienzo.imagen = _img; tropas_px.Lienzo._con_efectos = True
atexit.register(lambda: CHOQUES_FX and print("efectos sobre una cabeza:", len(CHOQUES_FX), "píxeles"))

def fx(c, x, y, col, al=255):
    if not hasattr(c, "efectos") or c.efectos is None: c.efectos = []
    c.efectos.append((int(round(x)), int(round(y)), PAL[col] if isinstance(col, str) else col, int(al)))

def media_luna(c, centro, r, a0, a1, grosor=3.5, cols=(BLANCO, HIELO, AZUL), alfa=255):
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
    for k in range(8):
        a = k * math.pi / 4; largo = tam if k % 2 == 0 else tam * 0.55
        for d in range(1, int(largo) + 1):
            fx(c, x + math.cos(a) * d, y + math.sin(a) * d, cols[0] if d <= 1 else (cols[1] if d < largo - 1 else cols[2]), 255 if d < largo else 160)
    for (dx, dy) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): fx(c, x + dx, y + dy, cols[0])

def velocidad(c, punta, ang, largo=10, lineas=2, col=HIELO, sep=2.2):
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for n in range(lineas):
        j = (n - (lineas - 1) / 2) * sep; L = largo * (1 - abs(j) * 0.1)
        for d in range(2, int(L)):
            fx(c, punta[0] - ux * d + vx * j, punta[1] - uy * d + vy * j, col, int(230 * (1 - d / L)))

def ondas(c, centro, radios, abre=1.0, cols=(BLANCO, HIELO, AZUL), ang=0.0):
    for n, r in enumerate(radios):
        pasos = int(abre * 2 * r * 2) + 2
        for i in range(pasos + 1):
            a = ang - abre + 2 * abre * i / pasos
            fx(c, centro[0] + math.cos(a) * r, centro[1] + math.sin(a) * r, cols[min(n, 2)], int(255 * (1 - n * 0.25)))
            fx(c, centro[0] + math.cos(a) * (r - 1), centro[1] + math.sin(a) * (r - 1), cols[2], int(150 * (1 - n * 0.25)))

def chispas(c, centro, n, r, semilla=1, cols=(BLANCO, (196, 236, 255), (120, 200, 240))):
    rnd = random.Random(semilla)
    for k in range(n):
        a = rnd.uniform(0, 2 * math.pi); d = rnd.uniform(r * 0.4, r)
        x, y = centro[0] + math.cos(a) * d, centro[1] + math.sin(a) * d
        for s_ in range(3):
            fx(c, x, y, cols[0] if s_ == 0 else cols[1]); x += math.cos(a) + rnd.choice((-1, 1)) * 0.8; y += math.sin(a) + rnd.choice((-1, 1)) * 0.8

def rayo_q(c, p0, p1, semilla, ramas=3, salto=3.5, cols=(BLANCO, (196, 236, 255), (120, 200, 240)), grueso=1):
    rnd = random.Random(semilla)
    L = max(1, math.dist(p0, p1)); n = max(3, int(L / 6)); ux, uy = (p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L; vx, vy = -uy, ux
    pts = [p0]
    for i in range(1, n):
        t = i / n; off = rnd.uniform(-1, 1) * salto * math.sin(math.pi * t) ** 0.6
        pts.append((p0[0] + (p1[0] - p0[0]) * t + vx * off, p0[1] + (p1[1] - p0[1]) * t + vy * off))
    pts.append(p1)
    def trazo(a_, b_, g=grueso, al=255, nucleo=True):
        m = int(max(abs(b_[0] - a_[0]), abs(b_[1] - a_[1])) * 2) + 1
        for i in range(m + 1):
            t = i / m; x, y = a_[0] + (b_[0] - a_[0]) * t, a_[1] + (b_[1] - a_[1]) * t
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    d = abs(dx) + abs(dy)
                    if d == 0 or (g >= 2 and d == 1 and dy == 1): fx(c, x + dx, y + dy, cols[0] if nucleo else cols[1], al)
                    elif d == 1: fx(c, x + dx, y + dy, cols[1], int(al * 0.75))
                    elif d == 2 and g >= 2: fx(c, x + dx, y + dy, cols[2], int(al * 0.22))
    for a_, b_ in zip(pts, pts[1:]): trazo(a_, b_)
    for k in range(ramas):
        i = rnd.randint(1, len(pts) - 2); a = math.atan2(uy, ux) + rnd.choice((-1, 1)) * rnd.uniform(0.5, 1.1)
        x, y = pts[i]; largo = rnd.uniform(5, 10); q = [(x, y)]
        for s_ in range(3):
            x += math.cos(a) * largo / 3 + rnd.uniform(-1.2, 1.2); y += math.sin(a) * largo / 3 + rnd.uniform(-1.2, 1.2); q.append((x, y))
        for a_, b_ in zip(q, q[1:]): trazo(a_, b_, g=1, al=210, nucleo=False)
    return pts

def brillo(c, centro, r, col=BLANCO, fuerza=230):
    for dx in range(-int(r), int(r) + 1):
        for dy in range(-int(r), int(r) + 1):
            d = math.hypot(dx, dy)
            if d <= r: fx(c, centro[0] + dx, centro[1] + dy, col, int(fuerza * (1 - d / r) ** 1.6))

def luz_sobre(c, centro, r, col=(214, 240, 255), fuerza=110):
    for (x, y) in list(c.px):
        d = math.hypot(x - centro[0], y - centro[1])
        if d < r: fx(c, x, y, col, int(fuerza * (1 - d / r)))

def humo(c, centro, r, semilla=1, cols=((200, 196, 190), (150, 146, 140), (104, 100, 96)), fuerza=200):
    """una bocanada: varias bolas que se solapan, más tenues por fuera"""
    rnd = random.Random(semilla)
    for k in range(4):
        cx, cy = centro[0] + rnd.uniform(-r * 0.6, r * 0.6), centro[1] + rnd.uniform(-r * 0.5, r * 0.5); rr = r * rnd.uniform(0.45, 0.8)
        for dx in range(-int(rr) - 1, int(rr) + 2):
            for dy in range(-int(rr) - 1, int(rr) + 2):
                d = math.hypot(dx, dy) / max(0.5, rr)
                if d <= 1: fx(c, cx + dx, cy + dy, cols[0] if d < 0.4 and dy < 0 else (cols[1] if d < 0.75 else cols[2]), int(fuerza * (1 - d ** 2)))

def llamas(c, base, ang, largo=12, semilla=1, cols=FUEGO):
    """un chorro de fuego que se abre y se rompe en lenguas"""
    rnd = random.Random(semilla); ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for t in range(int(largo)):
        w = 1 + t * 0.35
        j = -w
        while j <= w:
            d = abs(j) / w; x, y = base[0] + ux * t + vx * j, base[1] + uy * t + vy * j + rnd.uniform(-0.6, 0.6)
            col = cols[0] if d < 0.3 and t < largo * 0.6 else (cols[1] if d < 0.7 else cols[2])
            fx(c, x, y, col, int(255 * (1 - (t / largo) ** 2 * 0.7) * (1 - d * 0.35)))
            j += 0.5

def proyectil(c, x, y, ang, largo=7, cols=((206, 170, 120), (230, 236, 240)), estela=8):
    """una flecha o un virote en vuelo: el asta, la punta clara y las líneas de velocidad detrás"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for k in range(largo): fx(c, x - ux * (largo - k), y - uy * (largo - k), cols[0])
    fx(c, x, y, cols[1]); fx(c, x - ux + vx, y - uy + vy, cols[1]); fx(c, x - ux - vx, y - uy - vy, cols[1])
    velocidad(c, (x - ux * largo, y - uy * largo), ang, estela, 2)

# --------------------------------------------------------------------------------------------- proyectiles con forma propia
# Cada tipo de proyectil tiene su dibujo: no es el mismo palito con estela para todos. Son objetos sólidos, así que llevan
# un perfil oscuro fino (semitransparente) para leerse sobre el tablero; la estela va aparte, sin perfil.
CONTORNO = (30, 24, 22)
def _tramo(pix, a, b, col):
    n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2) + 1
    for i in range(n + 1):
        t = i / n; pix[(int(round(a[0] + (b[0] - a[0]) * t)), int(round(a[1] + (b[1] - a[1]) * t)))] = col
def solido(c, pix, perfil=200):
    """pinta un objeto en vuelo (pix = {(x, y): color}) con su perfil oscuro alrededor"""
    for (x, y), col in pix.items(): fx(c, x, y, col, 255)
    borde = set()
    for (x, y) in pix:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in pix: borde.add(q)
    for (x, y) in borde: fx(c, x, y, CONTORNO, perfil)
def _ejes(ang):
    ux, uy = math.cos(ang), math.sin(ang); return ux, uy, -uy, ux
MADERA, MADERA_O, ACERO, ACERO_C = (176, 128, 74), (118, 82, 46), (196, 204, 214), (240, 244, 248)
HUESO, HUESO_O, HUESO_C = (214, 204, 172), (150, 138, 108), (244, 240, 226)

def flecha(c, x, y, ang=0.0, largo=9, pluma=(236, 232, 220), madera=MADERA, estela=8):
    """flecha de arco largo: punta de hierro en hoja con sus dos aletas, asta fina y las plumas abiertas atrás"""
    ux, uy, vx, vy = _ejes(ang); pix = {}
    cola = (x - ux * largo, y - uy * largo)
    _tramo(pix, (x - ux * 2, y - uy * 2), cola, madera)
    pix[(round(x), round(y))] = ACERO_C; pix[(round(x - ux), round(y - uy))] = ACERO
    for s_ in (1, -1): pix[(round(x - ux * 2 + vx * s_), round(y - uy * 2 + vy * s_))] = ACERO
    for k in (0, 1, 2):                                       # las plumas: dos filas, abiertas hacia atrás
        for s_ in (1, -1): pix[(round(cola[0] + ux * k - ux * 0.5 + vx * s_ * (1 if k else 1.2)), round(cola[1] + uy * k + vy * s_ * (1 if k else 1.2)))] = pluma
    solido(c, pix)
    if estela: velocidad(c, (cola[0] - ux, cola[1] - uy), ang, estela, 2)

def flecha_corta(c, x, y, ang=0.0, estela=6):
    """flecha de arco corto de estepa: más corta, punta de hueso y plumas oscuras"""
    ux, uy, vx, vy = _ejes(ang); pix = {}
    cola = (x - ux * 6, y - uy * 6)
    _tramo(pix, (x - ux, y - uy), cola, MADERA)
    pix[(round(x), round(y))] = HUESO_C; pix[(round(x - ux), round(y - uy))] = HUESO
    for s_ in (1, -1): pix[(round(cola[0] + vx * s_), round(cola[1] + vy * s_))] = (92, 70, 54); pix[(round(cola[0] + ux + vx * s_), round(cola[1] + uy + vy * s_))] = (92, 70, 54)
    solido(c, pix)
    if estela: velocidad(c, (cola[0] - ux, cola[1] - uy), ang, estela, 2)

def virote(c, x, y, ang=0.0, pesado=False, estela=7):
    """virote de ballesta: corto y grueso, de cabeza cuadrada de acero y aletas cortas; el pesado, de asta doble"""
    ux, uy, vx, vy = _ejes(ang); pix = {}
    L = 7 if pesado else 5
    cola = (x - ux * L, y - uy * L)
    _tramo(pix, (x - ux * 2, y - uy * 2), cola, MADERA_O)
    if pesado: _tramo(pix, (x - ux * 2 + vx, y - uy * 2 + vy), (cola[0] + vx, cola[1] + vy), MADERA)
    for (a, b) in ((0, 0), (-1, 0), (0, 1), (-1, 1)) if pesado else ((0, 0), (-1, 0)):
        pix[(round(x + ux * a + vx * b), round(y + uy * a + vy * b))] = ACERO_C if a == 0 else ACERO
    pix[(round(x - ux * 2 - vx), round(y - uy * 2 - vy))] = ACERO
    if pesado: pix[(round(x - ux * 2 + vx * 2), round(y - uy * 2 + vy * 2))] = ACERO
    for s_ in ((1, -1) if not pesado else (-1, 2)):           # las aletas, cortas y rectas
        pix[(round(cola[0] + vx * s_), round(cola[1] + vy * s_))] = (210, 200, 186)
    solido(c, pix)
    if estela: velocidad(c, (cola[0] - ux, cola[1] - uy), ang, estela + (2 if pesado else 0), 3 if pesado else 2)

def jabalina(c, x, y, ang=0.0, largo=13, hueso=False, estela=9):
    """jabalina en vuelo, más larga que una flecha y sin plumas: de madera con punta de hierro en hoja de laurel, o
    toda de hueso con la punta dentada y el nudo del hueso atrás"""
    ux, uy, vx, vy = _ejes(ang); pix = {}
    cola = (x - ux * largo, y - uy * largo)
    _tramo(pix, (x - ux * 3, y - uy * 3), cola, HUESO if hueso else MADERA)
    if hueso:
        for k in range(4): pix[(round(x - ux * k), round(y - uy * k))] = HUESO_C if k == 0 else HUESO
        for k, s_ in ((1, 1), (2, -1), (3, 1)): pix[(round(x - ux * k + vx * s_), round(y - uy * k + vy * s_))] = HUESO_O       # los dientes
        for (a, b) in ((0, 1), (1, 1), (1, 0)): pix[(round(cola[0] - ux * a + vx * b), round(cola[1] - uy * a + vy * b))] = HUESO_O   # el nudo
    else:
        for k in range(4): pix[(round(x - ux * k), round(y - uy * k))] = ACERO_C if k < 2 else ACERO
        for s_ in (1, -1): pix[(round(x - ux * 2 + vx * s_), round(y - uy * 2 + vy * s_))] = ACERO
        pix[(round(x - ux * 4), round(y - uy * 4))] = (90, 64, 40)                     # la atadura
    solido(c, pix)
    if estela: velocidad(c, (cola[0] - ux, cola[1] - uy), ang, estela, 2)

def esquirlas(c, x, y, ang=0.0, estela=5):
    """tres esquirlas de hueso que vuelan abiertas, afiladas por delante, cada una con su estela corta"""
    ux, uy, vx, vy = _ejes(ang); pix = {}
    for (d, l, g) in ((0, 0, 0.0), (-3, -2, -0.2), (-4, 3, 0.25)):
        px_, py_ = x + ux * d + vx * l, y + uy * d + vy * l
        a = ang + g; ex, ey = math.cos(a), math.sin(a)
        pix[(round(px_), round(py_))] = HUESO_C; pix[(round(px_ - ex), round(py_ - ey))] = HUESO; pix[(round(px_ - ex * 2), round(py_ - ey * 2))] = HUESO_O
        if estela:
            for k in range(3, 3 + estela): fx(c, px_ - ex * k, py_ - ey * k, HUESO_C, max(40, 170 - k * 25))
    solido(c, pix, 170)

def frasco(c, x, y, giro=0, liquido=((200, 250, 150), (120, 200, 90), (70, 130, 60)), estela=None):
    """un frasco de cristal que vuela dando vueltas: la panza redonda con el líquido, el cuello, el corcho y el brillo;
    giro (0-3) lo voltea; estela = los puntos del arco que ya recorrió"""
    ang = [-math.pi / 2, 0.0, math.pi / 2, math.pi][giro % 4] + 0.4
    ux, uy, vx, vy = _ejes(ang); pix = {}
    for (a, b) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        pix[(round(x + a), round(y + b))] = liquido[1] if b >= 0 else liquido[0]
    pix[(round(x - 1), round(y - 1))] = (236, 248, 250)                                   # el brillo del cristal
    cu = (x + ux * 2, y + uy * 2); pix[(round(cu[0]), round(cu[1]))] = (190, 214, 220)    # el cuello
    pix[(round(x + ux * 3), round(y + uy * 3))] = (150, 104, 60)                          # el corcho
    if estela:
        for k, (ex, ey) in enumerate(estela): fx(c, ex, ey, liquido[0], 90 + k * 25)
    solido(c, pix)

def bala(c, x, y, ang=0.0, largo=9):
    """la bala de plomo: una bolita oscura con la cara de delante al rojo y una raya de luz recta detrás"""
    ux, uy, vx, vy = _ejes(ang)
    for k in range(1, largo): fx(c, x - ux * k, y - uy * k, (255, 236, 190) if k < 3 else (255, 210, 140), max(40, 230 - k * 22))
    solido(c, {(round(x), round(y)): (255, 214, 150), (round(x - ux), round(y - uy)): (96, 96, 104), (round(x - ux + vx), round(y - uy + vy)): (70, 70, 78), (round(x + vx), round(y + vy)): (120, 120, 128)}, 180)

def monedas(c, puntos, semilla=0):
    """monedas de oro que vuelan girando: unas se ven de cara (redondas, con el brillo), otras de canto (una raya)"""
    rnd = random.Random(semilla); pix = {}
    for k, (x, y) in enumerate(puntos):
        x, y = round(x), round(y)
        if (k + semilla) % 2 == 0:
            for (a, b) in ((0, 0), (1, 0), (0, 1), (1, 1)): pix[(x + a, y + b)] = ORO[1]
            pix[(x, y)] = ORO[0]
        else:
            pix[(x, y)] = ORO[1]; pix[(x, y + 1)] = ORO[2]; pix[(x, y - 1)] = ORO[0]
        if rnd.random() < 0.5: fx(c, x + 2, y - 1, BLANCO, 200)
    solido(c, pix, 170)

LUZ = ((255, 252, 232), (255, 232, 160), (226, 180, 90))
def haz(c, p0, largo, ang=0.0, cols=LUZ, grosor=1, chispas_=True):
    """un haz de luz recto: el núcleo blanco, el halo a los lados que se apaga hacia la punta y unas chispas alrededor"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for t in range(int(largo)):
        x, y = p0[0] + ux * t, p0[1] + uy * t; f = 1 - (t / largo) * 0.35
        for j in range(-grosor - 1, grosor + 2):
            d = abs(j)
            if d < grosor: fx(c, x + vx * j, y + vy * j, cols[0], int(255 * f))
            elif d == grosor: fx(c, x + vx * j, y + vy * j, cols[1], int(220 * f))
            else: fx(c, x + vx * j, y + vy * j, cols[2], int(110 * f))
    if chispas_:
        rnd = random.Random(int(largo * 7))
        for k in range(int(largo / 3)):
            t = rnd.uniform(0, largo); j = rnd.choice((-1, 1)) * rnd.uniform(grosor + 1.5, grosor + 3.5)
            fx(c, p0[0] + ux * t + vx * j, p0[1] + uy * t + vy * j, cols[0], 200)

# los ataques salen hacia delante (a la derecha): todos los lienzos del tablero llevan un margen a la derecha para que
# las estelas, los destellos y los proyectiles no se corten; la figura no se mueve
MARGEN_DERECHO = 20
_init0 = tropas_px.Lienzo.__init__
def _init(self, w, h, *a, **k):
    _init0(self, w + MARGEN_DERECHO, h, *a, **k)
if not getattr(tropas_px.Lienzo, "_con_margen", False):
    tropas_px.Lienzo.__init__ = _init; tropas_px.Lienzo._con_margen = True

# ningún píxel se pierde por los bordes: se dibuja sin recortar y la imagen final lleva margen también a la izquierda,
# arriba y abajo (el origen del dibujo queda en (MARGEN_IZQ, MARGEN_ARR) de la imagen). Lo que aun así quede fuera,
# o pegado al borde sin sitio para su perfil, se cuenta y se avisa al terminar.
MARGEN_IZQ, MARGEN_ARR, MARGEN_ABA = 10, 12, 4
CORTADOS = []
def _pon_libre(self, x, y, c, p):
    x, y = int(round(x)), int(round(y))
    if -60 <= x < self.w + 60 and -60 <= y < self.h + 60: self.px[(x, y)] = (self.col(c), self.pieza(p))
def _poli_libre(self, puntos, c, p, sombra=None):
    from PIL import Image, ImageDraw
    xs = [q[0] for q in puntos]; ys = [q[1] for q in puntos]
    x0, y0 = int(math.floor(min(xs))) - 1, int(math.floor(min(ys))) - 1
    W, H = int(math.ceil(max(xs))) + 2 - x0, int(math.ceil(max(ys))) + 2 - y0
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon([(x - x0, y - y0) for x, y in puntos], fill=1); m = mk.load()
    for y in range(H):
        for x in range(W):
            if m[x, y]: self.pon(x + x0, y + y0, sombra(x + x0, y + y0) if sombra else c, p)
def _img_margen(self, *a, **k):
    L, T = MARGEN_IZQ, MARGEN_ARR
    px, raiz, ef, w, h = self.px, self.raiz, getattr(self, "efectos", None), self.w, self.h
    self.w, self.h = w + L, h + T + MARGEN_ABA
    self.px = {(x + L, y + T): v for (x, y), v in px.items()}
    self.raiz = {q: (v[0] + L, v[1] + T) for q, v in raiz.items()}
    if ef: self.efectos = [(x + L, y + T, col, al) for (x, y, col, al) in ef]
    fuera = [q for q in self.px if not (1 <= q[0] < self.w - 1 and 1 <= q[1] < self.h - 1)]
    fuera += [(x, y) for (x, y, _, al) in (getattr(self, "efectos", None) or []) if al > 60 and not (0 <= x < self.w and 0 <= y < self.h)]
    if fuera: CORTADOS.append((self.w, self.h, len(fuera)))
    try:
        return _img(self, *a, **k)
    finally:
        self.px, self.raiz, self.w, self.h = px, raiz, w, h
if not getattr(tropas_px.Lienzo, "_sin_recorte", False):
    tropas_px.Lienzo.pon, tropas_px.Lienzo.poli, tropas_px.Lienzo.imagen = _pon_libre, _poli_libre, _img_margen
    tropas_px.Lienzo._sin_recorte = True
atexit.register(lambda: CORTADOS and print("PÍXELES CORTADOS en", len(CORTADOS), "fotogramas:", sum(n for _, _, n in CORTADOS)))
