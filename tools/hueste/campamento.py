"""El campamento de La Hueste de los Dados (el menú principal), en pixel art a la resolución real del juego (480 × 270).
  python tools/hueste/campamento.py             vista previa ampliada en tools/hueste/hojas/campamento.png
  python tools/hueste/campamento.py --exportar  atlas para el juego: assets/hueste/campamento.png + campamento.json

Todo sale de aquí: la composición (dónde va cada pieza), el dibujo de cada pieza y la luz. La luz se hornea en cada pieza
según su sitio: la hoguera es la fuente principal y la fragua, los faroles y la tienda de mando dan luces menores. Lo que queda
lejos de las luces se enfría hacia la noche. El juego solo anima encima (llamas, humo, banderas, gente) y añade el brillo.

Planos: cielo (con la luna), montes, bosque, suelo con caminos, piezas (ordenadas por su base) y primer plano oscuro."""
import os, sys, json, math, random
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from PIL import Image, ImageDraw
import comun
from comun import T, lienzo, elipse, poli, miembro

RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
W, H = 480, 270
MARGEN = 12                          # los planos del fondo son algo más anchos: se mueven con el ratón
WW = W + 2 * MARGEN
K = (20, 15, 20)

# ---------------------------------------------------------------- materiales propios del campamento
T.update({
    "lona": ((206, 192, 156), (166, 150, 116), (118, 104, 80)),
    "lona_vieja": ((170, 156, 126), (132, 118, 94), (94, 82, 66)),
    "lona_parda": ((142, 118, 86), (108, 88, 64), (74, 60, 44)),
    "rojo_mando": ((168, 58, 50), (126, 40, 38), (84, 26, 28)),
    "tabla": ((150, 108, 66), (112, 78, 46), (76, 52, 32)),
    "tabla_vieja": ((122, 98, 72), (92, 72, 52), (62, 48, 36)),
    "piedra_forja": ((128, 120, 112), (96, 90, 84), (64, 60, 58)),
    "fieltro": ((70, 96, 74), (52, 72, 56), (36, 50, 40)),
    "papel": ((232, 220, 186), (204, 188, 148), (164, 146, 108)),
    "papel_viejo": ((214, 194, 146), (184, 162, 116), (140, 120, 84)),
    "saco": ((182, 160, 118), (146, 126, 90), (106, 90, 64)),
    "pino": ((44, 62, 56), (32, 46, 42), (22, 32, 30)),
    "hierba": ((74, 92, 60), (56, 72, 46), (40, 52, 34)),
    "tierra": ((112, 90, 66), (90, 72, 52), (68, 54, 40)),
})

# ---------------------------------------------------------------- composición
HORIZONTE = 66                       # donde acaba el cielo
FUEGO = (236, 186)                   # centro de la hoguera (base de las llamas)
# cada luz: (x, y, alcance, fuerza 0..1, tono)
LUCES = [
    (FUEGO[0], FUEGO[1] - 4, 150, 1.0, "fuego"),
    (61, 156, 62, 0.75, "fuego"),          # el hogar de la fragua
    (309, 112, 44, 0.55, "farol"),         # la tienda de mando por dentro
    (127, 204, 30, 0.45, "farol"),         # el farol de la mesa
    (436, 182, 28, 0.4, "farol"),          # la vela del tablón
    (209, 128, 26, 0.35, "farol"),         # el farol del camino
]


def luz_en(x, y):
    """nivel de luz (0..4) y tono dominante en un punto del mundo. Se mide en elipse (el suelo se ve en perspectiva)."""
    mejor, tono = 0.0, "fuego"
    for (lx, ly, r, f, t) in LUCES:
        d = math.hypot((x - lx), (y - ly) * 1.9) / r
        v = f * max(0.0, 1.0 - d) ** 0.85
        if v > mejor: mejor, tono = v, t
    return mejor, tono


def noche(c):
    r, g, b = c
    return (int(r * 0.34 + 10), int(g * 0.37 + 10), int(b * 0.5 + 20))


def calido(c, tono):
    r, g, b = c
    if tono == "farol":
        return (min(255, int(r * 1.02 + 16)), min(255, int(g * 0.95 + 10)), int(b * 0.72))
    return (min(255, int(r * 1.08 + 24)), min(255, int(g * 0.84 + 6)), int(b * 0.62))


def mezcla(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def iluminar(im, ox, oy, cara=0.0, tope=4):
    """hornea la luz en una pieza ya dibujada. (ox, oy): dónde cae su esquina en el mundo. cara: cuánto más luz recibe
    el lado que mira a la hoguera (0 = nada). La luz va por escalones (0..tope) para no ensuciar el pixel art."""
    px = im.load()
    w, h = im.size
    cx = ox + w / 2
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0: continue
            if (r, g, b) == K: continue
            wx, wy = ox + x, oy + y
            v, tono = luz_en(wx, wy)
            if cara:
                hacia = 1 if FUEGO[0] > cx else -1
                lado = (x - w / 2) / (w / 2) * hacia            # -1 lejos de la hoguera, +1 hacia ella
                v *= 1 + cara * lado
            q = v * 5
            n = int(q) + (1 if (q - int(q)) > (0.75 if (wx + wy) % 2 else 0.25) else 0)
            n = max(0, min(tope, n))
            base = noche((r, g, b))
            col = mezcla(base, calido((r, g, b), tono), n / 4) if n else base
            px[x, y] = col + (a,)
    return im


def ruido(semilla):
    return random.Random(semilla)


# ---------------------------------------------------------------- cielo, montes y bosque
def cielo():
    im = Image.new("RGBA", (WW, HORIZONTE + 40), (0, 0, 0, 0))
    g = ImageDraw.Draw(im)
    bandas = [(0, (16, 15, 26)), (14, (19, 18, 31)), (28, (23, 21, 36)), (42, (28, 25, 41)), (54, (34, 30, 46))]
    for i, (y0, c) in enumerate(bandas):
        y1 = bandas[i + 1][0] if i + 1 < len(bandas) else im.height
        g.rectangle((0, y0, WW, y1), fill=c + (255,))
    # la banda de las bandas: bordes dentados para que no sean franjas rectas
    r = ruido(3)
    for i, (y0, c) in enumerate(bandas[1:]):
        for x in range(0, WW, 2):
            if r.random() < 0.5: g.point((x, y0[0] if isinstance(y0, tuple) else y0 - 1), fill=c + (255,))
    for _ in range(120):
        x, y = r.randrange(WW), r.randrange(52)
        v = r.random()
        g.point((x, y), fill=((200, 200, 220) if v < 0.12 else (120, 120, 150) if v < 0.5 else (76, 76, 100)) + (255,))
    # luna menguante
    for y in range(-6, 7):
        for x in range(-6, 7):
            if x * x + y * y <= 36 and not ((x + 3) ** 2 + (y - 1) ** 2 <= 30):
                g.point((388 + MARGEN + x, 20 + y), fill=((236, 228, 206) if x > 2 else (200, 192, 170)) + (255,))
    return im


def montes():
    im = Image.new("RGBA", (WW, 60), (0, 0, 0, 0))
    g = ImageDraw.Draw(im)
    r = ruido(11)
    # dos cordilleras: la lejana con nieve, la cercana más oscura
    def cordillera(base, alto, paso, col, nieve=None, sem=0):
        rr = ruido(sem)
        pts = [(0, 60)]
        y = base
        x = 0
        picos = []
        while x <= WW:
            y = max(base - alto, min(base, y + rr.randint(-paso, paso)))
            pts.append((x, y)); picos.append((x, y))
            x += rr.randint(6, 14)
        pts += [(WW, 60)]
        g.polygon(pts, fill=col + (255,))
        if nieve:
            for (px_, py_) in picos:
                if py_ < base - alto * 0.6:
                    g.polygon([(px_ - 3, py_ + 3), (px_, py_), (px_ + 3, py_ + 3)], fill=nieve + (255,))
    cordillera(34, 26, 7, (38, 36, 52), sem=21)
    cordillera(46, 18, 6, (30, 29, 42), sem=22)
    return im


def bosque():
    """la linde del bosque: abetos que cierran el claro por detrás"""
    im = Image.new("RGBA", (WW, 56), (0, 0, 0, 0))
    g = ImageDraw.Draw(im)
    r = ruido(31)
    def abeto(x, base, alto, c1, c2):
        for k in range(alto):
            y = base - k
            half = max(1, int((alto - k) * 0.34)) + (1 if k % 4 == 1 else 0)
            g.line((x - half, y, x + half, y), fill=c1 + (255,))
            g.line((x + 1, y, x + half, y), fill=c2 + (255,))
        g.point((x, base - alto), fill=c1 + (255,))
    # dos filas: la de atrás más fría y baja
    for x in range(-4, WW + 8, 7):
        abeto(x + r.randint(-2, 2), 44, r.randint(18, 28), (30, 38, 44), (24, 30, 36))
    for x in range(-2, WW + 8, 9):
        if 150 + MARGEN < x < 330 + MARGEN and r.random() < 0.55: continue      # un hueco detrás de la tienda de mando
        abeto(x + r.randint(-3, 3), 55, r.randint(22, 36), (28, 40, 38), (20, 30, 30))
    return im


# ---------------------------------------------------------------- el suelo
CAMINOS = [
    # (desde, hasta, ancho): de la hoguera a cada sitio, y la entrada por abajo
    ((FUEGO[0], FUEGO[1] + 4), (236, 270), 18),
    ((FUEGO[0] - 10, FUEGO[1]), (112, 168), 12),
    ((FUEGO[0] + 18, FUEGO[1] - 6), (312, 124), 12),
    ((FUEGO[0] - 14, FUEGO[1] + 8), (168, 222), 11),
    ((FUEGO[0] + 20, FUEGO[1] + 2), (392, 176), 11),
    ((150, 110), (60, 116), 9),
]


def dist_seg(p, a, b):
    ax, ay = a; bx, by = b; px_, py_ = p
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px_ - ax) * dx + (py_ - ay) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(px_ - (ax + dx * t), py_ - (ay + dy * t))


class Ruido:
    """ruido de valor suave (dos octavas), para manchas orgánicas"""
    def __init__(self, semilla, celda):
        self.r = ruido(semilla); self.c = celda; self.t = {}
    def _v(self, i, j):
        if (i, j) not in self.t: self.t[(i, j)] = self.r.random()
        return self.t[(i, j)]
    def __call__(self, x, y):
        def una(c):
            gx, gy = x / c, y / c
            i, j = int(math.floor(gx)), int(math.floor(gy))
            fx, fy = gx - i, gy - j
            fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
            a = self._v(i, j) + (self._v(i + 1, j) - self._v(i, j)) * fx
            b = self._v(i, j + 1) + (self._v(i + 1, j + 1) - self._v(i, j + 1)) * fx
            return a + (b - a) * fy
        return una(self.c) * 0.65 + una(self.c / 3) * 0.35


SUELO_Y = 78                          # donde empieza el suelo (el bosque lo tapa por arriba)


def suelo():
    """hierba, el claro pisado alrededor de la hoguera y los caminos de tierra; con la luz ya puesta"""
    y0 = SUELO_Y
    im = Image.new("RGBA", (W, H - y0), (0, 0, 0, 255))
    px = im.load()
    r = ruido(41)
    n1, n2 = Ruido(5, 22), Ruido(6, 9)
    for y in range(H - y0):
        wy = y + y0
        for x in range(W):
            v = n1(x, wy * 1.8)
            fino = n2(x, wy * 1.6)
            dc = math.hypot((x - FUEGO[0]) / 96, (wy - FUEGO[1] - 4) / 36) + (fino - 0.5) * 0.3
            camino = min(dist_seg((x, wy), a, b) - w / 2 + (fino - 0.5) * 6 for (a, b, w) in CAMINOS)
            if dc < 1.0 or camino < 0:
                t = T["tierra"]
                k = 0 if fino > 0.66 else 1 if fino > 0.36 else 2
                c = t[k]
            elif camino < 2 or dc < 1.08:
                c = mezcla(T["tierra"][2], T["hierba"][2], 0.55)
            else:
                t = T["hierba"]
                k = 0 if v > 0.64 else 1 if v > 0.4 else 2
                c = t[k]
            # al fondo la hierba se funde con la noche
            if wy < 110: c = mezcla(c, (24, 32, 30), (110 - wy) / 40)
            px[x, y] = c + (255,)
    # briznas de hierba: más grandes y más claras cuanto más cerca
    for _ in range(1500):
        x, wy = r.randrange(W), r.randrange(y0 + 6, H)
        y = wy - y0
        dc = math.hypot((x - FUEGO[0]) / 96, (wy - FUEGO[1] - 4) / 36)
        if dc < 1.1 or min(dist_seg((x, wy), a, b) - w / 2 for (a, b, w) in CAMINOS) < 1: continue
        alto = 1 + (wy > 150) + (wy > 215)
        col = T["hierba"][0] if r.random() < 0.6 else mezcla(T["hierba"][0], (150, 150, 100), 0.3)
        for k in range(alto):
            if 0 <= y - k < im.height: px[x, y - k] = col + (255,)
    # guijarros (en el claro y en los caminos se ven más)
    for _ in range(140):
        x, wy = r.randrange(W), r.randrange(y0 + 20, H - 1)
        dc = math.hypot((x - FUEGO[0]) / 96, (wy - FUEGO[1] - 4) / 36)
        enc = dc < 1 or min(dist_seg((x, wy), a, b) - w / 2 for (a, b, w) in CAMINOS) < 0
        if not enc and r.random() < 0.7: continue
        if math.hypot((x - FUEGO[0]) / 26, (wy - FUEGO[1]) / 9) < 1: continue
        y = wy - y0
        px[x, y] = (150, 140, 126, 255); px[min(W - 1, x + 1), y] = (106, 100, 92, 255)
        if y + 1 < im.height: px[x, y + 1] = (60, 56, 54, 255); px[min(W - 1, x + 1), y + 1] = (60, 56, 54, 255)
    iluminar(im, 0, y0, tope=4)
    return im, y0


# ---------------------------------------------------------------- ayudas de dibujo
def lz(w, h):
    return lienzo(w, h, "ambar")


def rect(c, x0, y0, x1, y1, t, p, plano=True):
    poli(c, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], t, p)


def plano_(c, pts, col, p):
    """un polígono de un solo color (sin tonos)"""
    c.poli(pts, col, p)


def tablas(c, x0, y0, x1, y1, t, p, paso=3, vertical=False):
    """tablones: base media, juntas oscuras y el canto de arriba claro"""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            k = (x - x0) if vertical else (y - y0)
            col = t[2] if k % paso == paso - 1 else t[0] if k % paso == 0 and not vertical else t[1]
            if vertical and k % paso == 0: col = t[0]
            # vetas
            if not vertical and (x * 7 + y * 3) % 17 == 0: col = t[2]
            c.pon(x, y, col, p)


def pinta(im, puntos, col):
    """píxeles sueltos encima de la pieza ya contorneada (cuerdas, brillos): sin contorno"""
    px = im.load()
    for (x, y) in puntos:
        if 0 <= x < im.width and 0 <= y < im.height: px[x, y] = col + (255,)


def linea_px(a, b):
    n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
    return [(int(round(a[0] + (b[0] - a[0]) * i / n)), int(round(a[1] + (b[1] - a[1]) * i / n))) for i in range(n + 1)]


def osc(t, f=0.78):
    return tuple(tuple(int(v * f) for v in col) for col in t)


# ---------------------------------------------------------------- la tienda de mando
def mando():
    """pabellón rectangular: techo a rayas rojas y crudas, faldón dentado, el estandarte del dado sobre la entrada
    abierta y la luz de dentro (una mesa con el mapa)"""
    c = lz(116, 100)
    B = 99
    lona, rojo = T["lona"], T["rojo_mando"]
    # pared lateral (en escorzo)
    poli(c, [(94, 52), (104, 47), (104, 92), (94, B)], osc(lona, 0.7), "pared_l")
    # pared delantera con sus costuras
    rect(c, 14, 52, 94, B, lona, "pared")
    for x in range(14, 95):
        for y in range(52, B + 1):
            if (x - 14) % 16 == 0: c.pon(x, y, lona[2], "pared")
            if y >= B - 1: c.pon(x, y, lona[2], "pared")
    # la entrada: oscura por dentro con la luz de una vela, y las dos hojas recogidas
    for y in range(64, B + 1):
        for x in range(44, 67):
            d = abs(x - 55) / 11 + max(0, 74 - y) / 14
            col = (250, 206, 120) if d < 0.35 else (214, 140, 72) if d < 0.62 else (132, 72, 44) if d < 0.9 else (64, 36, 30)
            c.pon(x, y, col, "dentro")
    # mesa con el mapa dentro
    for x in range(48, 63): c.pon(x, 84, (92, 60, 40), "mueble"); c.pon(x, 85, (60, 40, 28), "mueble")
    for x in range(50, 61): c.pon(x, 83, (232, 214, 170), "mueble")
    c.pon(53, 83, (168, 58, 50), "mueble"); c.pon(56, 83, (168, 58, 50), "mueble"); c.pon(58, 83, (168, 58, 50), "mueble")
    for y in range(86, B): c.pon(49, y, (60, 40, 28), "mueble"); c.pon(61, y, (60, 40, 28), "mueble")
    poli(c, [(42, 62), (51, 63), (43, 82)], lona, "hoja_i")
    poli(c, [(69, 62), (60, 63), (68, 82)], osc(lona, 0.9), "hoja_d")
    # faldón dentado bajo el techo, rojo y crudo alternos
    for i, x0 in enumerate(range(10, 98, 6)):
        t = rojo if i % 2 == 0 else lona
        poli(c, [(x0, 50), (x0 + 6, 50), (x0 + 6, 54), (x0 + 3, 57), (x0, 54)], t, "faldon")
    # el techo: rayas que suben hacia la corona
    base_i, base_d, alto_i, alto_d, ytop = 8, 100, 36, 72, 24
    n = 8
    lona = T["lona_vieja"]
    vino = ((122, 44, 46), (92, 32, 36), (62, 22, 26))
    for i in range(n):
        a0 = base_i + (base_d - base_i) * i / n; a1 = base_i + (base_d - base_i) * (i + 1) / n
        b0 = alto_i + (alto_d - alto_i) * i / n; b1 = alto_i + (alto_d - alto_i) * (i + 1) / n
        t = rojo if i % 2 == 0 else vino
        poli(c, [(a0, 51), (a1, 51), (b1, ytop), (b0, ytop)], t, "techo")
    poli(c, [(100, 51), (108, 46), (78, 22), (72, ytop)], osc(rojo, 0.7), "techo_l")
    # la corona y el mástil
    poli(c, [(36, ytop), (72, ytop), (60, 12), (48, 12)], rojo, "corona")
    for x in range(36, 73): c.pon(x, ytop, lona[1], "corona")
    rect(c, 53, 2, 55, 12, T["madera"], "mastil")
    elipse(c, 54, 2, 2, 2, T["oro"], "remate")
    # el estandarte del dado, colgado del faldón sobre la entrada
    poli(c, [(48, 54), (62, 54), (62, 66), (55, 70), (48, 66)], rojo, "escudo")
    rect(c, 51, 57, 59, 64, T["tela_blanca"], "escudo_d")
    for (x, y) in [(52, 58), (55, 60), (58, 63)]: c.pon(x, y, (40, 30, 30), "escudo_d")
    # escalón de tablas delante de la puerta
    tablas(c, 40, B - 2, 70, B, T["tabla"], "escalon", paso=2)
    im = c.imagen()
    # vientos: cuerdas hasta las estacas (sin contorno)
    cuerda = (122, 108, 84)
    pinta(im, linea_px((9, 51), (1, B)), cuerda)
    pinta(im, linea_px((106, 47), (115, B - 3)), cuerda)
    pinta(im, [(0, B), (1, B), (114, B - 3), (115, B - 3)], (70, 52, 36))
    return im


# ---------------------------------------------------------------- la fragua
def fragua():
    """cobertizo de tablas a un agua: chimenea de piedra que atraviesa el tejado, hogar encendido, fuelle, yunque
    sobre un tocón y las herramientas colgadas de la pared del fondo"""
    c = lz(104, 84)
    B = 83
    tv, tb, pf = T["tabla_vieja"], T["tabla"], T["piedra_forja"]
    # pared del fondo, en sombra
    tablas(c, 8, 24, 94, B - 8, osc(tv, 0.75), "fondo", paso=5, vertical=True)
    # herramientas colgadas: tenazas, martillos, una sierra
    hi = T["hierro"]
    for i, x in enumerate([58, 64, 70, 78, 86]):
        c.pon(x, 30, (92, 64, 40), "_clavo")
        if i % 2 == 0:
            for y in range(31, 42): c.pon(x, y, hi[1], "herr")
            rect(c, x - 2, 40, x + 2, 43, hi, "herr")
        else:
            c.linea((x, 31), (x - 2, 44), hi[1], "herr"); c.linea((x, 31), (x + 2, 44), hi[2], "herr")
    # el suelo del cobertizo
    for y in range(B - 8, B + 1):
        for x in range(6, 98): c.pon(x, y, (70, 56, 44) if (x + y) % 5 else (56, 44, 36), "piso")
    # el hogar de piedra
    for y in range(50, B - 1):
        for x in range(12, 46):
            fila = (y - 50) // 5
            junta = (y - 50) % 5 == 4 or (x + fila * 4) % 9 == 0
            col = pf[2] if junta else pf[0] if (x + y) % 7 == 0 else pf[1]
            c.pon(x, y, col, "hogar")
    # la boca del fuego
    for y in range(58, 70):
        for x in range(20, 38):
            d = abs(x - 29) / 9 + abs(y - 67) / 9
            col = (255, 236, 170) if d < 0.4 else (250, 190, 96) if d < 0.7 else (210, 100, 50) if d < 0.95 else (70, 30, 24)
            c.pon(x, y, col, "boca")
    for x in range(18, 40): c.pon(x, 57, pf[2], "hogar")
    # el fuelle
    poli(c, [(46, 62), (58, 58), (58, 70), (46, 68)], T["cuero"], "fuelle")
    for x in range(48, 58, 3):
        for y in range(60, 69): c.pon(x, y, T["cuero"][2], "fuelle")
    c.linea((58, 64), (64, 60), (92, 64, 40), "fuelle")
    # el tejado a un agua (más alto a la izquierda) y sus postes
    rect(c, 6, 28, 9, B, tb, "poste_i")
    rect(c, 92, 20, 95, B, tb, "poste_d")
    poli(c, [(0, 20), (100, 10), (104, 18), (2, 30)], tb, "tejado")
    for k in range(0, 104, 6):
        c.linea((k, 20 - k * 0.1 + 1), (k + 2, 30 - k * 0.12), tb[2], "tejado")
    # la chimenea, que sale por encima
    for y in range(0, 52):
        for x in range(24, 38):
            fila = y // 4
            junta = y % 4 == 3 or (x + fila * 3) % 7 == 0
            col = pf[2] if junta else pf[0] if x < 27 else pf[1]
            c.pon(x, y, col, "chimenea")
    rect(c, 22, 0, 39, 2, pf, "chimenea_t")
    # el yunque sobre su tocón
    md = T["madera"]
    poli(c, [(64, 74), (78, 74), (79, B - 1), (63, B - 1)], md, "tocon")
    for x in range(64, 78): c.pon(x, 74, (176, 138, 96), "tocon")
    poli(c, [(60, 66), (82, 66), (80, 69), (76, 70), (76, 74), (66, 74), (66, 70), (62, 69)], T["acero"], "yunque")
    poli(c, [(54, 66), (60, 66), (60, 68)], T["acero"], "yunque")
    # una barra al rojo sobre el yunque
    for x in range(66, 75): c.pon(x, 65, (250, 170, 80), "_barra")
    return c.imagen()


# ---------------------------------------------------------------- la mesa de los dados
DADOS_MESA = [((24, 16), (226, 220, 204)), ((30, 19), (168, 58, 50)), ((36, 15), (120, 150, 196)), ((40, 20), (226, 220, 204)),
              ((27, 21), (214, 176, 96)), ((44, 16), (110, 160, 120))]


def mesa():
    """mesa de tablones vista algo desde arriba: tapete verde con dados, cubilete, farol encendido, libro de cuentas
    y dos taburetes"""
    c = lz(72, 44)
    B = 43
    tb = T["tabla"]
    # patas y travesaño
    for x0 in (10, 58):
        rect(c, x0, 26, x0 + 2, B - 2, osc(tb, 0.8), "pata")
    rect(c, 12, 34, 58, 35, osc(tb, 0.7), "trav")
    # el tablero: cara de arriba y canto
    tablas(c, 6, 10, 64, 24, tb, "tablero", paso=4)
    rect(c, 6, 25, 64, 27, osc(tb, 0.75), "canto")
    # el tapete
    fe = T["fieltro"]
    for y in range(12, 23):
        for x in range(18, 50):
            c.pon(x, y, fe[0] if y == 12 else fe[2] if y == 22 or x == 49 else fe[1], "tapete")
    # los dados
    for (x, y), col in DADOS_MESA:
        for dy in range(3):
            for dx in range(3): c.pon(x + dx, y + dy, col, "dado")
        c.pon(x + 1, y + 1, (30, 26, 30), "dado")
        c.pon(x + 2, y + 2, tuple(int(v * 0.7) for v in col), "dado")
    # cubilete volcado
    poli(c, [(52, 12), (58, 12), (59, 20), (51, 20)], T["cuero"], "cubilete")
    for x in range(52, 58): c.pon(x, 12, (60, 40, 26), "cubilete")
    # libro de cuentas abierto
    rect(c, 52, 20, 62, 24, T["papel"], "libro")
    for x in range(53, 62, 2): c.pon(x, 22, (120, 110, 90), "libro")
    c.pon(57, 20, (150, 130, 100), "libro"); c.pon(57, 21, (150, 130, 100), "libro")
    # el farol en la esquina
    hi = T["hierro"]
    rect(c, 8, 2, 14, 4, hi, "farol")
    rect(c, 8, 5, 14, 13, ((255, 230, 150), (250, 196, 96), (214, 140, 70)), "farol_luz")
    for y in range(5, 14): c.pon(8, y, hi[1], "farol"); c.pon(14, y, hi[2], "farol")
    c.pon(11, 0, hi[1], "farol"); c.pon(11, 1, hi[1], "farol")
    # taburetes
    for x0 in (0, 62):
        rect(c, x0, 36, x0 + 9, 38, tb, "taburete")
        for y in range(39, B + 1): c.pon(x0 + 1, y, tb[2], "taburete"); c.pon(x0 + 8, y, tb[2], "taburete")
    return c.imagen()


# ---------------------------------------------------------------- la crónica
def cronica():
    """tablón de expediciones con tejadillo, avisos clavados y un mapa con la ruta; al lado, el atril con el libro
    abierto y una vela"""
    c = lz(80, 76)
    B = 75
    tv, tb = T["tabla_vieja"], T["tabla"]
    # postes
    rect(c, 6, 16, 9, B, tb, "poste_i")
    rect(c, 47, 16, 50, B, osc(tb, 0.85), "poste_d")
    # el tablón
    tablas(c, 3, 18, 54, 52, tv, "tablon", paso=5)
    # tejadillo de tejas de madera
    poli(c, [(0, 18), (28, 2), (57, 18), (53, 20), (28, 7), (4, 20)], tb, "tejadillo")
    for k, y in enumerate(range(8, 19, 3)):
        for x in range(28 - (y - 2) * 2 + 2, 28 + (y - 2) * 2 - 1):
            if 0 <= x < 57 and (x + k * 2) % 4 == 0: c.pon(x, y, tb[2], "tejadillo")
    # avisos clavados
    pa, pv = T["papel"], T["papel_viejo"]
    for (x0, y0, w, h, t) in [(6, 22, 10, 12, pa), (18, 21, 12, 9, pv), (32, 22, 9, 13, pa), (43, 23, 9, 8, pv),
                              (7, 37, 9, 11, pv), (42, 34, 10, 14, pa)]:
        rect(c, x0, y0, x0 + w, y0 + h, t, f"aviso{x0}{y0}")
        for yy in range(y0 + 3, y0 + h - 1, 2):
            for xx in range(x0 + 2, x0 + w - 1):
                if (xx + yy) % 5: c.pon(xx, yy, (130, 116, 92), f"aviso{x0}{y0}")
        c.pon(x0 + w // 2, y0 + 1, (168, 58, 50), f"aviso{x0}{y0}")
    # el mapa con la ruta en rojo y una cruz
    rect(c, 18, 32, 40, 49, pv, "mapa")
    for (x, y) in [(20, 46), (22, 44), (24, 43), (26, 41), (28, 41), (30, 39), (32, 37), (34, 36)]: c.pon(x, y, (168, 58, 50), "mapa")
    for d in (-1, 0, 1): c.pon(36 + d, 35 + d, (110, 30, 30), "mapa"); c.pon(36 + d, 35 - d, (110, 30, 30), "mapa")
    for (x, y) in [(22, 35), (23, 35), (24, 36), (30, 45), (31, 45), (32, 46), (33, 46)]: c.pon(x, y, (120, 140, 100), "mapa")
    # el atril con el libro abierto y la vela
    md = T["madera"]
    rect(c, 64, 56, 66, B, md, "atril_p")
    rect(c, 60, B - 1, 70, B, md, "atril_pie")
    poli(c, [(55, 54), (74, 49), (76, 53), (57, 58)], md, "atril")
    poli(c, [(56, 52), (65, 49), (66, 53), (57, 56)], pa, "libro_i")
    poli(c, [(65, 49), (74, 46), (75, 50), (66, 53)], osc(pa, 0.9), "libro_d")
    for (x, y) in [(58, 53), (60, 52), (62, 51), (59, 54), (61, 53), (67, 50), (69, 49), (71, 48), (68, 51), (70, 50)]: c.pon(x, y, (120, 106, 84), "libro_i")
    rect(c, 73, 41, 74, 47, T["tela_blanca"], "vela")
    return c.imagen()


# ---------------------------------------------------------------- piezas secundarias
def carreta():
    """carro de lona con aros, mirando a la izquierda, con sacos asomando por detrás"""
    c = lz(84, 54)
    B = 53
    lv, tb, md = T["lona_vieja"], T["tabla"], T["madera"]
    # la lanza en el suelo
    c.linea((0, B - 2), (14, 36), md[1], "lanza"); c.linea((0, B - 1), (14, 37), md[2], "lanza")
    # la caja del carro
    tablas(c, 10, 30, 74, 40, tb, "caja", paso=3)
    # la lona con sus aros
    pts = [(12, 30)] + [(12 + 60 * i / 20, 30 - 26 * math.sin(math.pi * i / 20) ** 0.6) for i in range(21)] + [(72, 30)]
    poli(c, pts, lv, "lona")
    for x in range(18, 70, 10):
        for y in range(4, 31):
            if (x, y) in c.px and c.px[(x, y)][1] == "lona": c.pon(x, y, lv[2], "lona")
    # sacos por detrás
    elipse(c, 76, 32, 5, 5, T["saco"], "saco")
    elipse(c, 72, 26, 4, 4, T["saco"], "saco2")
    # ruedas
    for cx in (22, 62):
        for a in range(48):
            ang = a * math.pi / 24
            c.pon(cx + 10 * math.cos(ang), 42 + 10 * math.sin(ang), md[1], f"rueda{cx}")
            c.pon(cx + 9 * math.cos(ang), 42 + 9 * math.sin(ang), md[2], f"rueda{cx}")
        for a in range(6):
            ang = a * math.pi / 3
            c.linea((cx, 42), (cx + 8 * math.cos(ang), 42 + 8 * math.sin(ang)), md[1], f"rueda{cx}")
        c.pon(cx, 42, (60, 60, 66), f"rueda{cx}")
    return c.imagen()


def tienda_baja():
    """tienda de cumbrera, baja y larga, de lona parda: la puerta mira a la hoguera"""
    c = lz(70, 36)
    B = 35
    lp = T["lona_parda"]
    poli(c, [(18, 4), (62, 8), (70, B), (30, B)], osc(lp, 0.72), "lado")
    poli(c, [(2, B), (18, 4), (34, B)], lp, "frente")
    poli(c, [(14, B), (18, 18), (22, B)], ((40, 30, 28),) * 3, "puerta")
    c.linea((18, 4), (18, 0), (100, 70, 42), "palo")
    return c.imagen()


def refugio():
    """refugio de lona sobre dos palos, con un petate y un fardo debajo"""
    c = lz(60, 34)
    B = 33
    md, lv = T["madera"], T["lona"]
    rect(c, 6, 8, 7, B, md, "palo_i"); rect(c, 48, 4, 49, B, md, "palo_d")
    poli(c, [(2, 10), (52, 4), (58, 20), (8, 26)], lv, "toldo")
    elipse(c, 26, B - 3, 13, 3.5, T["manta"], "petate")
    elipse(c, 46, B - 4, 5, 4.5, T["saco"], "fardo")
    return c.imagen()


def armero():
    """armero: un travesaño con lanzas apoyadas y dos escudos redondos al pie"""
    c = lz(40, 46)
    B = 45
    md = T["madera"]
    rect(c, 3, 14, 5, B, md, "poste_i"); rect(c, 33, 14, 35, B, md, "poste_d")
    rect(c, 2, 16, 36, 17, md, "trav")
    for i, x in enumerate(range(8, 32, 5)):
        c.linea((x, 2), (x + 2, B), md[0] if i % 2 else md[1], f"lanza{i}")
        c.pon(x, 1, (200, 206, 214), f"lanza{i}"); c.pon(x, 0, (200, 206, 214), f"lanza{i}")
    elipse(c, 11, B - 7, 7, 7, T["rojo_mando"], "escudo1")
    elipse(c, 11, B - 7, 2, 2, T["oro"], "umbo1")
    elipse(c, 26, B - 6, 6.5, 6.5, T["madera"], "escudo2")
    elipse(c, 26, B - 6, 2, 2, T["hierro"], "umbo2")
    return c.imagen()


def provisiones():
    """cajas apiladas, sacos y un barril"""
    c = lz(52, 34)
    B = 33
    tb = T["tabla"]
    tablas(c, 2, 14, 20, B, tb, "caja1", paso=4)
    tablas(c, 6, 2, 20, 13, osc(tb, 0.92), "caja2", paso=4)
    c.linea((2, 14), (20, B), tb[2], "caja1")
    elipse(c, 27, B - 6, 6, 6.5, T["saco"], "saco1")
    elipse(c, 33, B - 13, 5, 5, T["saco"], "saco2")
    poli(c, [(38, 12), (50, 12), (51, B), (37, B)], T["madera"], "barril")
    for y in (15, 23, 30):
        for x in range(37, 52): c.pon(x, y, (80, 80, 88), "barril")
    return c.imagen()


def barriles():
    """el barril de templar con agua y un cubo junto a la fragua; montón de mineral y carbón"""
    c = lz(44, 26)
    B = 25
    poli(c, [(2, 6), (16, 6), (17, B), (1, B)], T["madera"], "barril")
    for x in range(3, 16): c.pon(x, 6, (70, 110, 120), "barril"); c.pon(x, 7, (52, 84, 96), "barril")
    for y in (10, 18):
        for x in range(1, 18): c.pon(x, y, (80, 80, 88), "barril")
    poli(c, [(18, B), (24, 14), (32, 12), (42, B)], ((70, 66, 66), (50, 48, 50), (34, 32, 36)), "carbon")
    for (x, y) in [(25, 18), (30, 15), (35, 20), (28, 22)]: c.pon(x, y, (150, 110, 80), "carbon")
    return c.imagen()


def lena():
    """leña apilada para la hoguera"""
    c = lz(30, 14)
    md = T["madera"]
    for i, (y, x0) in enumerate([(10, 1), (10, 10), (10, 19), (6, 5), (6, 14), (2, 9)]):
        rect(c, x0, y, x0 + 9, y + 3, md, f"leno{i}")
        c.pon(x0, y + 1, (176, 138, 96), f"leno{i}"); c.pon(x0, y + 2, (150, 112, 76), f"leno{i}")
    return c.imagen()


def tronco():
    """tronco para sentarse junto a la hoguera"""
    c = lz(26, 9)
    md = T["madera"]
    rect(c, 2, 2, 23, 7, md, "tronco")
    elipse(c, 2.5, 4.5, 2, 2.5, ((176, 138, 96), (150, 112, 76), (110, 80, 54)), "corte")
    return c.imagen()


def farol_poste():
    c = lz(14, 36)
    md, hi = T["madera"], T["hierro"]
    rect(c, 2, 4, 3, 35, md, "poste")
    rect(c, 2, 4, 10, 5, md, "brazo")
    rect(c, 7, 8, 11, 15, ((255, 230, 150), (250, 196, 96), (214, 140, 70)), "luz")
    rect(c, 7, 7, 11, 7, hi, "tapa")
    return c.imagen()


def poste_estandarte(alto=58):
    c = lz(16, alto + 2)
    md = T["madera"]
    rect(c, 1, 2, 2, alto + 1, md, "mastil")
    rect(c, 1, 4, 14, 5, md, "trav")
    elipse(c, 1.5, 1.5, 1.5, 1.5, T["oro"], "remate")
    return c.imagen()


def roca(w, h, sem):
    c = lz(w, h)
    r = ruido(sem)
    pts = []
    for i in range(14):
        a = math.pi + math.pi * i / 13
        rr = 1 - r.random() * 0.18
        pts.append((w / 2 + (w / 2 - 1) * rr * math.cos(a), h - 1 + (h - 2) * rr * math.sin(a)))
    poli(c, pts, T["piedra"], "roca")
    return c.imagen()


def matorral(w, h, sem, t=None):
    c = lz(w, h)
    r = ruido(sem)
    t = t or T["hierba"]
    for i in range(int(w * 1.4)):
        x = r.uniform(2, w - 3); y = r.uniform(h * 0.35, h - 2)
        rr = r.uniform(2, 4)
        elipse(c, x, y, rr, rr * 0.8, t, f"hoja{i % 3}")
    return c.imagen()


def primer_plano_i():
    """esquina de abajo a la izquierda: peña oscura con hierba alta (encuadra y da profundidad)"""
    c = lz(120, 50)
    r = ruido(71)
    pts = [(0, 50), (0, 18), (14, 10), (34, 8), (52, 16), (66, 30), (74, 50)]
    poli(c, pts, osc(T["piedra"], 0.8), "pena")
    for i in range(60):
        x = r.uniform(0, 118); base = 50
        if x < 70 and r.random() < 0.6: base = 50 - r.uniform(0, 8)
        alto = r.uniform(8, 22) * (1 - x / 160)
        inc = r.uniform(-3, 3)
        c.linea((x, base), (x + inc, base - alto), T["hierba"][1 if i % 3 else 0], f"brizna{i % 4}")
    return c.imagen()


def primer_plano_d():
    """esquina de abajo a la derecha: tocón y matas"""
    c = lz(130, 56)
    r = ruido(73)
    md = T["madera"]
    poli(c, [(70, 56), (72, 30), (86, 28), (90, 56)], md, "tocon")
    for x in range(72, 87): c.pon(x, 29, (150, 112, 76), "tocon")
    for i in range(18):
        x = r.uniform(40, 128); y = r.uniform(30, 52)
        elipse(c, x, y, r.uniform(4, 8), r.uniform(3, 6), T["hierba"], f"mata{i % 3}")
    for i in range(50):
        x = r.uniform(10, 129); alto = r.uniform(6, 20)
        c.linea((x, 56), (x + r.uniform(-3, 3), 56 - alto), T["hierba"][1 if i % 3 else 0], f"brizna{i % 4}")
    return c.imagen()


def hoguera_base():
    """corona de piedras y troncos cruzados (las llamas van aparte, animadas)"""
    c = lz(40, 14)
    md = T["madera"]
    c.linea((6, 11), (32, 4), md[1], "leno1"); c.linea((6, 12), (32, 5), md[2], "leno1")
    c.linea((8, 4), (34, 11), md[1], "leno2"); c.linea((8, 5), (34, 12), md[2], "leno2")
    for i in range(12):
        a = math.pi * 2 * i / 12
        elipse(c, 20 + 17 * math.cos(a), 8 + 5 * math.sin(a), 2.5, 2, T["piedra"], f"piedra{i}")
    for (x, y) in [(15, 8), (20, 7), (25, 8), (18, 9), (23, 9)]: c.pon(x, y, (250, 160, 80), "_brasa")
    return c.imagen()


def llamas(i, n=6):
    """un fotograma de las llamas de la hoguera"""
    w, h = 30, 40
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    r = ruido(100 + i)
    lenguas = [(15 + r.uniform(-2, 2), 2 + r.uniform(0, 6), 1.0), (9 + r.uniform(-1, 1), 12 + r.uniform(0, 6), 0.6),
               (21 + r.uniform(-1, 1), 10 + r.uniform(0, 6), 0.65)]
    for y in range(h):
        for x in range(w):
            v = 0
            for (lx, top, f) in lenguas:
                if y < top: continue
                t = (y - top) / (h - top)
                ancho = 2 + 9 * f * math.sin(min(1, t * 1.2) * math.pi * 0.62)
                ondula = math.sin(y * 0.45 + i * 1.3 + lx) * 1.2 * (1 - t)
                d = abs(x - lx - ondula) / ancho
                v = max(v, (1 - d) * (0.55 + t * 0.6))
            if v <= 0.05: continue
            col = (255, 244, 200) if v > 0.82 else (250, 214, 120) if v > 0.6 else (236, 150, 70) if v > 0.35 else (196, 92, 48)
            px[x, y] = col + (255,)
    return im


def banderola(i, n=4, w=14, h=22):
    """un fotograma de la banderola roja con el dado, ondeando (cuelga del travesaño)"""
    im = Image.new("RGBA", (w + 2, h + 4), (0, 0, 0, 0))
    px = im.load()
    rojo = T["rojo_mando"]
    for y in range(h):
        for x in range(w):
            fase = math.sin(x * 0.55 - i * math.pi / 2 + y * 0.12) * (x / w) * 2.2
            yy = int(round(y + fase))
            col = rojo[0] if math.sin(x * 0.55 - i * math.pi / 2 + y * 0.12 + 0.8) > 0.4 else rojo[2] if math.sin(x * 0.55 - i * math.pi / 2 + y * 0.12 + 0.8) < -0.5 else rojo[1]
            if y >= h - 5 and abs(x - w / 2) < (y - (h - 5)) * 1.3: continue     # cola de golondrina
            if 0 <= yy + 1 < h + 4: px[x + 1, yy + 1] = col + (255,)
    # el dado en el centro
    for y in range(6, 12):
        for x in range(4, 10):
            yy = int(round(y + math.sin(x * 0.55 - i * math.pi / 2 + y * 0.12) * (x / w) * 2.2))
            px[x + 1, yy + 1] = (226, 220, 204, 255)
    for (x, y) in [(5, 7), (8, 10)]:
        yy = int(round(y + math.sin(x * 0.55 - i * math.pi / 2 + y * 0.12) * (x / w) * 2.2))
        px[x + 1, yy + 1] = (40, 30, 30, 255)
    # contorno
    out = im.copy(); po = out.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][3]: continue
            if any(0 <= x + dx < im.width and 0 <= y + dy < im.height and px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                po[x, y] = K + (255,)
    return out


# ---------------------------------------------------------------- la gente del campamento
comun.PAL.update({"D": (206, 164, 124), "F": (160, 118, 88), "N": (66, 48, 38), "U": (126, 100, 74), "X": (88, 68, 52),
                  "Y": (112, 78, 48), "I": (150, 156, 166), "G2": (92, 112, 80)})


def figura_rejilla(filas, w=None, h=None):
    w = w or max(len(f) for f in filas); h = h or len(filas)
    c = lz(w + 2, h + 2)
    c.rejilla(1, 1, filas, "cuerpo")
    return c


def alarga(filas, k):
    """sentados: k filas más de espinilla (la penúltima fila se repite) para que los pies lleguen al suelo desde el asiento"""
    return filas[:-1] + [filas[-2]] * k + filas[-1:]


def respira(filas, hasta):
    """el mismo dibujo con el tronco un píxel más bajo (para la respiración)"""
    vacia = "." * len(filas[0])
    return [vacia] + filas[:hasta - 1] + filas[hasta:]


CHARLA = [
    "......NNN.......",
    ".....NNNNN......",
    "....NNNNDDD.....",
    "....NNNDDfD.....",
    "....NNDDDDDD....",
    ".....NDDDDD.....",
    "......FDDF......",
    ".....rRRRRR.....",
    "....rRRRRRRR....",
    "....rRRRRRRRR...",
    "....rRRRRRRDD...",
    "....rRRRRR......",
    "....rLLLLL......",
    "....yBBBBBBBBB..",
    "....yyBBBBBBBBB.",
    "............BB..",
    "............BB..",
    "............yy..",
    "............yy..",
    "...........eeee.",
]
CHARLA_B = CHARLA[:7] + [
    ".....rRRRR.DD...",
    "....rRRRRRRRD...",
    "....rRRRRRRR....",
    "....rRRRRRR.....",
] + CHARLA[11:]
CALIENTA = [
    ".......XUUU.....",
    "......XUUUUU....",
    ".....XUUUUUUU...",
    ".....fffUUUUU...",
    "....DffDUUUUU...",
    ".....fffUUUUUX..",
    "......UUUUUUUX..",
    ".....UUUUUUUUXX.",
    "..DDUUUUUUUUUXX.",
    "..FDXXUUUUUUUXX.",
    ".....XUUUUUUUXX.",
    ".....XUUUUUUUX..",
    "..BBBBBBBBUUUX..",
    ".BBBBBBBBBB.....",
    ".BB.............",
    ".BB.............",
    ".yy.............",
    ".yy.............",
    "eeee............",
]
JUGADOR = [
    "......AA........",
    "....AAAAAA......",
    "..aaaaaaaaaa....",
    ".....NNDDD......",
    ".....NDDfD......",
    ".....NDDDDD.....",
    "......FDDF......",
    ".....vVVVVV.....",
    "....vVVVVVVV....",
    "....vVVVVVVVVDD.",
    "....vVVVVVVV....",
    "....vVVVVVV.....",
    "....vLLLLLL.....",
    "....yBBBBBBBBB..",
    "....yyBBBBBBBBB.",
    "............BB..",
    "............BB..",
    "............yy..",
    "............yy..",
    "...........eeee.",
]
JUGADOR_B = JUGADOR[:7] + [
    ".....vVVVV..LL..",
    "....vVVVVVVDLL..",
    "....vVVVVVVVD...",
] + JUGADOR[10:]
PERRO = [
    "................ll.l",
    "................lHHl",
    "...............lHHHHH",
    "..lllllllllllllHHHfHk",
    ".lHHHHHHHHHHHHHHHHHH.",
    "lHHHHHHHHHHHHHHHHHl..",
    "lHHHHHHHHHHHHHHHl....",
    ".llllllllllHHHHHHHH..",
]


def perro(filas):
    c = lz(24, 10)
    pal = {"H": (150, 138, 120), "l": (104, 94, 82), "k": (40, 34, 34)}
    for j, f_ in enumerate(filas):
        for i, ch in enumerate(f_):
            if ch in pal: c.pon(i + 1, j + 1, pal[ch], "cuerpo")
            elif ch == "f": c.pon(i + 1, j + 1, (30, 26, 28), "cuerpo")
    return c.imagen()


def petate():
    """petate enrollado, un fardo y un yelmo: alguien duerme aquí"""
    c = lz(40, 16)
    B = 15
    elipse(c, 15, B - 4, 13, 3.6, T["manta"], "manta")
    for x in (6, 15, 24): c.pon(x, B - 6, (60, 70, 96), "manta"); c.pon(x, B - 5, (60, 70, 96), "manta")
    elipse(c, 32, B - 6, 5, 5.5, T["saco"], "fardo")
    for x in range(28, 37): c.pon(x, B - 7, (110, 76, 46), "fardo")
    elipse(c, 6, B - 9, 3.5, 3, T["acero"], "yelmo")
    return c.imagen()


def herrero(fase):
    """herrero con mandil de cuero, de pie, mirando a la izquierda. fase: arriba, medio o golpe"""
    c = lz(26, 31)
    B = 30
    cuerpo = [
        ".......NNN.......",
        "......NNNNN......",
        ".....DDDDNN......",
        "....DfDDDNN......",
        "...DDDDDDN.......",
        ".....DDDD........",
        ".....DDDDD.......",
        "....DDYYYDD......",
        "...DDYYYYYDD.....",
        "...DDYYYYYYD.....",
        "...DDYYYYYYD.....",
        "....DYYYYYYD.....",
        ".....YYYYYY......",
        ".....YYYYYY......",
        ".....YYYYYY......",
        ".....BBBBBB......",
        ".....BBBBBB......",
        ".....BB..BB......",
        ".....BB..BB......",
        ".....BB..BB......",
        ".....yy..yy......",
        "....eee..eee.....",
    ]
    c.rejilla(6, B - len(cuerpo) + 1, cuerpo, "cuerpo")
    ox, oy = 6, B - len(cuerpo) + 1
    hombro = (ox + 9, oy + 8)
    piel = ((206, 164, 124), (160, 118, 88), (120, 88, 66))
    hi = T["hierro"]; md = T["madera"]
    if fase == "arriba":
        miembro(c, [hombro, (ox + 12, oy + 3), (ox + 9, oy - 1)], [3, 3], piel, "brazo")
        c.linea((ox + 9, oy - 1), (ox + 14, oy - 3), md[1], "mango")
        rect(c, ox + 13, oy - 6, ox + 16, oy - 2, hi, "maza")
    elif fase == "medio":
        miembro(c, [hombro, (ox + 12, oy + 7), (ox + 8, oy + 5)], [3, 3], piel, "brazo")
        c.linea((ox + 8, oy + 5), (ox + 4, oy + 1), md[1], "mango")
        rect(c, ox + 1, oy - 1, ox + 5, oy + 2, hi, "maza")
    else:
        miembro(c, [hombro, (ox + 5, oy + 11), (ox + 1, oy + 12)], [3, 3], piel, "brazo")
        c.linea((ox + 1, oy + 12), (ox - 3, oy + 11), md[1], "mango")
        rect(c, ox - 6, oy + 9, ox - 3, oy + 14, hi, "maza")
    # la otra mano sujeta las tenazas sobre el yunque
    c.linea((ox + 3, oy + 10), (ox - 4, oy + 13), hi[1], "tenazas")
    return c.imagen()


def guardia(b=False):
    """guardia de la tienda de mando: yelmo, sobreveste roja con el dado y lanza en alto"""
    c = lz(22, 34)
    B = 33
    cuerpo = [
        "....SSSS.....",
        "...SSSSSS....",
        "...SkkkkS....",
        "...SDDfDS....",
        "....DDDD.....",
        "....SSSS.....",
        "...RRRRRR....",
        "..RRRRRRRR...",
        "..RRPPPRRR...",
        "..RRPkPRRR...",
        "..RRPPPRRR...",
        "..RRRRRRRR...",
        "...RRRRRR....",
        "...LLLLLL....",
        "...RRRRRR....",
        "...RR..RR....",
        "...BB..BB....",
        "...BB..BB....",
        "...BB..BB....",
        "...BB..BB....",
        "...ee..ee....",
        "..eee..eee...",
    ]
    if b: cuerpo = respira(cuerpo, 13)
    c.rejilla(4, B - len(cuerpo) + 1, cuerpo, "cuerpo")
    md = T["madera"]
    c.linea((16, 2), (16, B), md[1], "lanza")
    c.pon(16, 0, (200, 206, 214), "punta"); c.pon(16, 1, (200, 206, 214), "punta"); c.pon(15, 2, (160, 166, 174), "punta"); c.pon(17, 2, (160, 166, 174), "punta")
    miembro(c, [(12, B - 24), (15, B - 20)], [3], T["rojo_mando"], "brazo")
    return c.imagen()


# ---------------------------------------------------------------- la composición
# cada pieza: (nombre, x del centro de la base, y de la base, luz por el lado de la hoguera, voltear)
COMPOSICION = [
    ("carreta", 444, 118, 0.6, True),
    ("provisiones", 404, 126, 0.6, False),
    ("tienda_baja", 176, 114, 0.6, False),
    ("armero", 382, 140, 0.6, False),
    ("mando", 312, 126, 0.25, False),
    ("guardia", 288, 127, 0.4, False),
    ("estandarte_i", 264, 142, 0.0, False),
    ("estandarte_d", 342, 144, 0.0, False),
    ("farol_poste", 202, 152, 0.0, False),
    ("roca_a", 452, 150, 0.6, False),
    ("roca_b", 176, 128, 0.6, False),
    ("matorral_a", 470, 128, 0.4, False),
    ("matorral_b", 136, 104, 0.4, False),
    ("matorral_c", 12, 132, 0.4, False),
    ("fragua", 84, 174, 0.35, False),
    ("herrero", 124, 174, 0.3, False),
    ("barriles", 18, 182, 0.6, False),
    ("cronica", 402, 198, 0.4, False),
    ("tronco_i", 206, 192, 0.6, False),
    ("charla", 206, 192, 0.6, False),
    ("tronco_d", 272, 194, 0.6, False),
    ("calienta", 272, 194, 0.6, False),
    ("hoguera", FUEGO[0], FUEGO[1] + 5, 0.0, False),
    ("lena", 296, 202, 0.6, False),
    ("perro", 252, 212, 0.6, False),
    ("petate", 330, 232, 0.6, False),
    ("mesa", 152, 238, 0.4, False),
    ("jugador", 124, 238, 0.5, False),
    ("primer_i", 58, 270, 0.6, False),
    ("primer_d", 418, 270, 0.6, False),
]
LUGARES = {"mesa": "mesa", "fragua": "fragua", "mando": "mando", "cronica": "cronica"}
ANIMADAS = {   # nombre: (fotogramas, ms por fotograma)
    "herrero": (["herrero_arriba", "herrero_arriba", "herrero_arriba", "herrero_golpe", "herrero_medio"], 180),
    "charla": (["charla", "charla", "charla_b", "charla", "charla_b", "charla_b"], 420),
    "calienta": (["calienta", "calienta_b"], 900),
    "jugador": (["jugador", "jugador", "jugador_b", "jugador_b", "jugador"], 380),
    "guardia": (["guardia", "guardia_b"], 1100),
    "perro": (["perro", "perro_b"], 1000),
}


def dibujos():
    """todas las imágenes, sin luz"""
    d = {
        "mando": mando(), "fragua": fragua(), "mesa": mesa(), "cronica": cronica(),
        "carreta": carreta(), "tienda_baja": tienda_baja(), "refugio": refugio(), "armero": armero(),
        "provisiones": provisiones(), "barriles": barriles(), "lena": lena(), "tronco_i": tronco(), "tronco_d": tronco(),
        "farol_poste": farol_poste(), "estandarte_i": poste_estandarte(58), "estandarte_d": poste_estandarte(54),
        "roca_a": roca(30, 16, 1), "roca_b": roca(16, 8, 2),
        "matorral_a": matorral(26, 16, 3), "matorral_b": matorral(22, 12, 4), "matorral_c": matorral(26, 16, 5),
        "primer_i": primer_plano_i(), "primer_d": primer_plano_d(), "hoguera": hoguera_base(),
        "herrero_arriba": herrero("arriba"), "herrero_medio": herrero("medio"), "herrero_golpe": herrero("golpe"),
        "charla": figura_rejilla(alarga(CHARLA, 1)).imagen(), "charla_b": figura_rejilla(alarga(CHARLA_B, 1)).imagen(),
        "calienta": figura_rejilla(alarga(CALIENTA, 1)).imagen(), "calienta_b": figura_rejilla(respira(alarga(CALIENTA, 1), 12)).imagen(),
        "jugador": figura_rejilla(alarga(JUGADOR, 2)).imagen(), "jugador_b": figura_rejilla(alarga(JUGADOR_B, 2)).imagen(),
        "guardia": guardia(), "guardia_b": guardia(True),
        "perro": perro(PERRO), "perro_b": perro(respira(PERRO, 4)), "petate": petate(),
    }
    d["herrero"] = d["herrero_arriba"]
    return d


SENTADOS = {"charla", "calienta", "jugador"}


def montar():
    """coloca y enciende cada pieza; devuelve las capas en orden de dibujo y la lista para el juego"""
    d = dibujos()
    capas, lista = [], []
    for (n, x, y, cara, voltear) in sorted(COMPOSICION, key=lambda e: (e[2], e[0] in SENTADOS)):
        im = d[n]
        if voltear: im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        ox, oy = int(round(x - im.width / 2)), y - im.height + 1
        marcos = ANIMADAS.get(n, ([n], 0))[0]
        luz = {}
        for m in dict.fromkeys(marcos):
            luz[m] = iluminar(d[m].copy(), ox, oy, cara)
        if n.startswith("primer"):
            for m in luz:
                px = luz[m].load()
                for yy in range(luz[m].height):
                    for xx in range(luz[m].width):
                        q = px[xx, yy]
                        if q[3] and q[:3] != K: px[xx, yy] = (int(q[0] * 0.55), int(q[1] * 0.55), int(q[2] * 0.62), q[3])
        capas.append((luz[marcos[0]], (ox, oy)))
        lista.append({"n": n, "x": ox, "y": oy, "z": y + (1 if n in SENTADOS else 0), "marcos": marcos, "imgs": luz})
    return capas, lista


# ---------------------------------------------------------------- vista previa
def vista_previa(capas, archivo="campamento.png", E=3):
    lienzo_ = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    for im, (x, y) in capas: lienzo_.alpha_composite(im, (int(x), int(y)))
    os.makedirs(os.path.join(AQUI, "hojas"), exist_ok=True)
    lienzo_.save(os.path.join(AQUI, "hojas", "campamento_1x.png"))
    lienzo_.resize((W * E, H * E), Image.Resampling.NEAREST).save(os.path.join(AQUI, "hojas", archivo))
    print("vista previa", archivo)


def gallardete(i, w=12, h=6):
    """el gallardete del mástil de la tienda de mando (horizontal, ondea)"""
    im = Image.new("RGBA", (w + 2, h + 4), (0, 0, 0, 0))
    px = im.load()
    rojo = T["rojo_mando"]
    for x in range(w):
        alto = h * (1 - x / (w + 2))
        fase = math.sin(x * 0.7 - i * math.pi / 2) * (x / w) * 1.6
        for y in range(int(alto)):
            yy = int(round(y + (h - alto) / 2 + fase))
            if 0 <= yy + 2 < h + 4: px[x + 1, yy + 2] = (rojo[0] if y == 0 else rojo[1]) + (255,)
    out = im.copy(); po = out.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][3]: continue
            if any(0 <= x + dx < im.width and 0 <= y + dy < im.height and px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                po[x, y] = K + (255,)
    return out


DIGITOS = {"1": [".#.", "##.", ".#.", ".#.", "###"], "2": ["##.", "..#", ".#.", "#..", "###"],
           "3": ["##.", "..#", ".#.", "..#", "##."], "4": ["#.#", "#.#", "###", "..#", "..#"]}


def placa(d):
    """estaca con una tablilla y el número tallado: la tecla del sitio, como ayuda discreta"""
    c = lz(11, 16)
    md = T["tabla"]
    rect(c, 5, 8, 5, 15, T["madera"], "estaca")
    rect(c, 1, 1, 9, 8, md, "tabla")
    im = c.imagen()
    pinta(im, [(3 + x, 2 + y) for y, f_ in enumerate(DIGITOS[d]) for x, ch in enumerate(f_) if ch == "#"], (40, 28, 22))
    return im


# dónde se apoyan las placas con el número y dónde sale el letrero de cada sitio
PLACAS = {"mesa": ("1", 196, 252), "fragua": ("2", 146, 184), "mando": ("3", 332, 134), "cronica": ("4", 366, 210)}
LETRERO = {"mesa": (152, 190), "fragua": (84, 86), "mando": (312, 24), "cronica": (402, 118)}
PLANO = {"cielo": 0.12, "montes": 0.25, "bosque": 0.45, "suelo": 1.0, "primer": 1.7}


def resaltar(im):
    """la versión señalada de una pieza: contorno claro y un punto más de luz"""
    out = im.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            q = px[x, y]
            if not q[3]: continue
            if q[:3] == K: px[x, y] = (236, 222, 180, 255)
            else: px[x, y] = (min(255, q[0] + 14), min(255, q[1] + 12), min(255, q[2] + 8), q[3])
    return out


def exportar():
    s_, y0 = suelo()
    _, lista = montar()
    imgs = {"cielo": cielo(), "montes": montes(), "bosque": bosque(), "suelo": s_}
    capas = [{"k": "cielo", "x": -MARGEN, "y": 0, "plano": PLANO["cielo"]}, {"k": "montes", "x": -MARGEN, "y": HORIZONTE - 50, "plano": PLANO["montes"]},
             {"k": "suelo", "x": 0, "y": y0, "plano": 1.0}, {"k": "bosque", "x": -MARGEN, "y": SUELO_Y - 48, "plano": PLANO["bosque"]}]
    piezas, banderas = [], []
    for p in lista:
        anim = ANIMADAS.get(p["n"])
        claves = []
        for m, im in p["imgs"].items():
            k = m if anim else p["n"]
            imgs[k] = im; claves.append(k)
        e = {"n": p["n"], "x": p["x"], "y": p["y"], "z": p["z"], "plano": PLANO["primer"] if p["n"].startswith("primer") else 1.0,
             "marcos": [m if anim else p["n"] for m in p["marcos"]], "ms": anim[1] if anim else 0}
        if p["n"] in LUGARES:
            imgs[p["n"] + "_luz"] = resaltar(p["imgs"][p["n"]]); e["lugar"] = p["n"]
        piezas.append(e)
        if p["n"].startswith("estandarte"):
            bx, by = p["x"] + 2, p["y"] + 6
            ks = []
            for i in range(4):
                k = f'{p["n"]}_b{i}'; imgs[k] = iluminar(banderola(i), bx, by); ks.append(k)
            banderas.append({"marcos": ks, "x": bx, "y": by, "z": p["z"] + 1, "ms": 190})
        if p["n"] == "mando":
            bx, by = p["x"] + 55, p["y"] - 2
            ks = []
            for i in range(4):
                k = f"gallardete_{i}"; imgs[k] = iluminar(gallardete(i), bx, by); ks.append(k)
            banderas.append({"marcos": ks, "x": bx, "y": by, "z": p["z"] + 1, "ms": 170})
    for i in range(6): imgs[f"llama{i}"] = llamas(i)
    placas = []
    for lugar, (d, x, y) in PLACAS.items():
        im = iluminar(placa(d), x - 5, y - 15)
        imgs[f"placa_{lugar}"] = im
        placas.append({"lugar": lugar, "k": f"placa_{lugar}", "x": x - 5, "y": y - 15, "z": y})
    # empaquetar en estanterías
    ancho = 1024
    x = yy = fila = 0
    cajas = {}
    for k in sorted(imgs, key=lambda k: -imgs[k].height):
        im = imgs[k]
        if x + im.width + 1 > ancho: x = 0; yy += fila + 1; fila = 0
        cajas[k] = [x, yy, im.width, im.height]
        x += im.width + 1; fila = max(fila, im.height)
    atlas = Image.new("RGBA", (ancho, yy + fila), (0, 0, 0, 0))
    for k, (ax, ay, w, h) in cajas.items(): atlas.alpha_composite(imgs[k], (ax, ay))
    dest = os.path.join(RAIZ, "assets", "hueste")
    atlas.save(os.path.join(dest, "campamento.png"), optimize=True)
    pieza = lambda n: next(p for p in lista if p["n"] == n)
    fr = pieza("fragua"); he = pieza("herrero")
    datos = {
        "cajas": cajas, "capas": capas, "piezas": piezas, "banderas": banderas, "placas": placas,
        "fuego": {"x": FUEGO[0], "y": FUEGO[1]}, "chimenea": {"x": fr["x"] + 31, "y": fr["y"] + 1}, "hogar": {"x": fr["x"] + 29, "y": fr["y"] + 64},
        "yunque": {"x": fr["x"] + 70, "y": fr["y"] + 65},
        "luces": [{"x": l[0], "y": l[1], "r": l[2], "f": l[3], "t": l[4]} for l in LUCES],
        "letreros": {k: {"x": v[0], "y": v[1]} for k, v in LETRERO.items()},
        "dados_mesa": [{"x": pieza("mesa")["x"] + p[0] + 1, "y": pieza("mesa")["y"] + p[1] + 1} for p, _ in DADOS_MESA],
    }
    with open(os.path.join(dest, "campamento.json"), "w", encoding="utf-8") as f_:
        json.dump(datos, f_, separators=(",", ":"))
    print("atlas", atlas.size, len(cajas), "imágenes")


if __name__ == "__main__" and "--exportar" in sys.argv:
    exportar()
elif __name__ == "__main__":
    s, y0 = suelo()
    piezas, _ = montar()
    fuego = [(llamas(0), (FUEGO[0] - 15, FUEGO[1] - 38))]
    for p in _:
        if p["n"].startswith("estandarte"):
            fuego.append((iluminar(banderola(0), p["x"] + 2, p["y"] + 6), (p["x"] + 2, p["y"] + 6)))
    capas = [(cielo(), (-MARGEN, 0)), (montes(), (-MARGEN, HORIZONTE - 50)), (s, (0, y0)), (bosque(), (-MARGEN, SUELO_Y - 48))] + piezas + fuego
    vista_previa(capas)
