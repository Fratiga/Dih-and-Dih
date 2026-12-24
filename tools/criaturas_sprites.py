"""Dibuja el sprite de cada criatura de los corrales a partir de la ilustración de su carta: assets/criaturas/<id de la carta>.png.

Cada sprite mira a la derecha y apoya las patas en la base. Las normales salen a 48 x 48 px y las excepcionales (las de las secciones
especiales de cada corral) a 64 x 64, con el mismo diseño y más resolución. Formas y colores sacados de las ilustraciones de las cartas
(cartas_definiciones.imagen): el Lopus es un lobo gris oscuro de ojos rojos, la Guillotina una gata gris enorme, el Sapo Beluto un sapo
oliva con cuernos, el Cubo gelatinoso un cubo verde translúcido, etc.

Cómo está hecho: cada parte del cuerpo es una forma (elipse, polígono, línea) con su color; se sombrea sola (borde de abajo más oscuro,
borde de arriba más claro), se pintan los detalles (ojos, colmillos) y al final se pone el contorno oscuro.
Uso: python tools/criaturas_sprites.py            (todas)
     python tools/criaturas_sprites.py lobo rata  (solo esas)
     python tools/criaturas_sprites.py --hoja     (además, una hoja de contacto ampliada en el scratchpad del sistema)
"""
import math, os, sys
from PIL import Image, ImageDraw

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SALIDA = os.path.join(RAIZ, "assets", "criaturas")
CONTORNO = (24, 18, 30, 255)


def hexa(h, a=255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mezcla(c, d):
    """Aclara (d > 0) u oscurece (d < 0) un color"""
    return tuple(max(0, min(255, round(v + d))) for v in c[:3]) + (c[3],)


class Sprite:
    def __init__(self, n):
        self.n, self.k = n, n / 48.0
        self.img = Image.new("RGBA", (n, n), (0, 0, 0, 0))

    def _m(self):
        return Image.new("L", (self.n, self.n), 0)

    def _p(self, pts):
        return [(round(x * self.k), round(y * self.k)) for x, y in pts]

    def forma(self, d, f):
        tipo = f[0]
        if tipo == "e":                              # ("e", cx, cy, rx, ry)
            _, cx, cy, rx, ry = f
            d.ellipse([round((cx - rx) * self.k), round((cy - ry) * self.k), round((cx + rx) * self.k), round((cy + ry) * self.k)], fill=255)
        elif tipo == "p":                            # ("p", [(x, y), ...])
            d.polygon(self._p(f[1]), fill=255)
        elif tipo == "r":                            # ("r", x0, y0, x1, y1)
            _, x0, y0, x1, y1 = f
            d.rectangle([round(x0 * self.k), round(y0 * self.k), round(x1 * self.k) - 1, round(y1 * self.k) - 1], fill=255)
        elif tipo == "l":                            # ("l", [(x, y), ...], grosor)
            d.line(self._p(f[1]), fill=255, width=max(1, round(f[2] * self.k)), joint="curve")

    def parte(self, color, *formas, sombra=-38, luz=26, plano=False, alfa=255):
        """Una parte del cuerpo con su sombreado propio"""
        m = self._m()
        d = ImageDraw.Draw(m)
        for f in formas:
            self.forma(d, f)
        base = hexa(color, alfa) if isinstance(color, str) else color
        px, mk, n = self.img.load(), m.load(), self.n
        g = max(1, round(1.6 * self.k))
        for y in range(n):
            for x in range(n):
                if not mk[x, y]:
                    continue
                c = base
                if not plano:
                    abajo = y + g >= n or not mk[x, min(n - 1, y + g)]
                    arriba = y - 1 < 0 or not mk[x, y - 1]
                    derecha = x + g >= n or not mk[min(n - 1, x + g), y]
                    if abajo or derecha:
                        c = mezcla(base, sombra)
                    elif arriba:
                        c = mezcla(base, luz)
                px[x, y] = c

    def punto(self, x, y, color, w=1, h=1):
        px = self.img.load()
        x0, y0 = round(x * self.k), round(y * self.k)
        for yy in range(y0, y0 + max(1, round(h * self.k))):
            for xx in range(x0, x0 + max(1, round(w * self.k))):
                if 0 <= xx < self.n and 0 <= yy < self.n:
                    px[xx, yy] = hexa(color) if isinstance(color, str) else color

    def ojo(self, x, y, iris="#d83a2a", brillo=True):
        self.punto(x, y, iris, 2, 2)
        if brillo:
            self.punto(x, y, "#ffffff")

    def contorno(self):
        src = self.img.copy().load()
        px, n = self.img.load(), self.n
        for y in range(n):
            for x in range(n):
                if src[x, y][3] > 40:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < n and 0 <= ny < n and src[nx, ny][3] > 40:
                        px[x, y] = CONTORNO
                        break

    def guardar(self, nombre):
        self.contorno()
        self.img.save(os.path.join(SALIDA, nombre + ".png"))


# ---------------------------------------------------------------- piezas que se repiten
def patas(s, xs, arriba, abajo, w, color, pezuna=None):
    for x in xs:
        s.parte(color, ("r", x, arriba, x + w, abajo))
        if pezuna:
            s.parte(pezuna, ("r", x, abajo - 2, x + w, abajo), plano=True)


def ala(s, color, raiz, punta, ancho, plumas=None):
    """Ala extendida desde raiz hacia punta (hacia arriba y atrás)"""
    (rx, ry), (px_, py) = raiz, punta
    s.parte(color, ("p", [(rx, ry), (px_, py), (px_ - ancho * 0.3, py + ancho * 0.6), (rx - ancho * 0.9, ry + ancho * 0.5)]))
    if plumas:
        for i in range(4):
            t = 0.25 + i * 0.2
            x, y = rx + (px_ - rx) * t, ry + (py - ry) * t
            s.parte(plumas, ("p", [(x, y), (x - 3, y + 6), (x - 6, y + 5)]), plano=True)


def ala_plumas(s, color, plumas, raiz, punta, largo=9):
    """Ala de ave abierta: borde de ataque del hombro a la punta y plumas largas colgando del borde de salida"""
    (rx, ry), (px_, py) = raiz, punta
    base = (rx - 3, ry + 4)
    pts = [(rx, ry), (px_, py)]
    n = 5
    for i in range(n + 1):
        t = i / n
        bx, by = px_ + (base[0] - px_) * t, py + (base[1] - py) * t
        cuelga = largo * (1.0 - 0.55 * t)
        pts += [(bx - 1.2, by + cuelga), (bx + 1.5, by + cuelga * 0.55)]
    pts.append(base)
    s.parte(color, ("p", pts))
    for i in range(1, n):
        t = i / n
        bx, by = px_ + (base[0] - px_) * t, py + (base[1] - py) * t
        s.parte(plumas, ("l", [(bx + 0.5, by + 1), (bx - 0.8, by + largo * (1.0 - 0.55 * t) - 1)], 1), plano=True)


def ala_dragon(s, hueso, membrana, hombro, punta, caida=12, dedos=3):
    """Ala de dragón: hueso del hombro a la punta, dedos que bajan y la membrana colgando, festoneada entre dedo y dedo"""
    (hx, hy), (px_, py) = hombro, punta
    codo = (hx + (px_ - hx) * 0.45, hy + (py - hy) * 0.45 - 2)
    fin = (hx - 2, hy + 5)
    puntas = []
    for i in range(dedos + 1):
        t = i / dedos
        x, y = px_ + (fin[0] - px_) * t, py + (fin[1] - py) * t
        puntas.append((x - 1, y + caida * (0.35 + 0.65 * math.sin(math.pi * (0.2 + 0.6 * t)))))
    pts = [hombro, codo, (px_, py)]
    for i in range(len(puntas)):
        if i:
            a, b = puntas[i - 1], puntas[i]
            pts.append(((a[0] + b[0]) / 2 + 0.5, (a[1] + b[1]) / 2 - caida * 0.18))
        pts.append(puntas[i])
    pts.append(fin)
    s.parte(membrana, ("p", pts))
    s.parte(hueso, ("l", [hombro, codo, (px_, py)], 1.6))
    for b in puntas[1:-1]:
        s.parte(hueso, ("l", [codo, b], 1), plano=True)


def cabeza_dragon(s, x, y, color, largo=9, cuernos="#2a1a14", ojo="#f2c14e", boca=None):
    """Cabeza de dragón mirando a la derecha: cráneo, hocico largo, mandíbula, cuernos hacia atrás"""
    s.parte(color, ("e", x, y, 4.5, 4), ("p", [(x + 2, y - 3), (x + largo, y - 1), (x + largo, y + 1.5), (x + 2, y + 2)]))
    s.parte(color, ("p", [(x, y + 2), (x + largo - 1, y + 2.5), (x + largo - 2, y + 4), (x + 1, y + 4.5)]))
    if boca:
        s.parte(boca, ("p", [(x + 3, y + 2), (x + largo - 1, y + 2.2), (x + largo - 2, y + 3), (x + 3, y + 3)]), plano=True)
    s.parte(cuernos, ("p", [(x - 1, y - 3), (x - 6, y - 7), (x + 1, y - 2)]), ("p", [(x + 1, y - 4), (x - 3, y - 9), (x + 3, y - 3)]))
    s.punto(x + largo - 1.5, y - 1, "#1c1414")
    s.ojo(x + 1, y - 2, ojo)


def ala_murcielago(s, color, membrana, raiz, punta, caida):
    (rx, ry), (px_, py) = raiz, punta
    s.parte(membrana, ("p", [(rx, ry), (px_, py), (px_ - 4, py + caida * 0.5), (rx - 8, ry + caida), (rx - 4, ry + caida * 0.6)]))
    s.parte(color, ("l", [(rx, ry), (px_, py)], 1.6))
    s.parte(color, ("l", [(px_, py), (px_ - 4, py + caida * 0.5)], 1), plano=True)


# ================================================================ BOSQUE
def lobo(s):        # Lopus: lobo enorme gris oscuro, desgreñado, ojos rojos
    pelo = "#4a4a52"
    s.parte("#3c3c44", ("p", [(6, 26), (2, 36), (6, 38), (11, 30)]))                       # cola
    patas(s, [11, 17], 32, 46, 3.4, "#3a3a42", "#26262c")
    s.parte(pelo, ("e", 21, 29, 13, 8), ("p", [(10, 25), (14, 20), (20, 22), (28, 19), (32, 24)]))
    patas(s, [27, 32], 32, 46, 3.6, pelo, "#26262c")
    s.parte("#55555e", ("p", [(28, 20), (34, 16), (38, 22), (36, 32), (29, 31)]))              # pecho desgreñado
    s.parte(pelo, ("e", 37, 22, 6, 5), ("p", [(40, 20), (46, 23), (45, 27), (39, 27)]))         # cabeza y hocico
    s.parte("#3a3a42", ("p", [(33, 18), (34, 11), (37, 17)]), ("p", [(37, 17), (39, 11), (40, 18)]))
    s.ojo(38, 21)
    s.punto(43, 26, "#1c1414", 3, 1); s.punto(44, 27, "#e9dcc0", 1, 1)


def colmillo_gris(s):   # peludo verde azulado, como un jabalí redondo con colmillos que casi tocan el suelo
    pelo = "#3f8a78"
    patas(s, [12, 18], 36, 46, 3.5, "#2f6a5c")
    s.parte(pelo, ("e", 22, 30, 15, 11))
    patas(s, [27, 32], 36, 46, 3.5, pelo)
    s.parte(pelo, ("e", 36, 28, 8, 7))
    s.parte("#e9dcc0", ("l", [(40, 32), (43, 37), (43, 42)], 2), plano=True)
    s.parte("#e9dcc0", ("l", [(36, 33), (37, 38), (36, 43)], 2), plano=True)
    s.ojo(37, 25, "#e04a2a"); s.ojo(41, 25, "#e04a2a")
    s.punto(38, 31, "#1c1414", 5, 1)
    for x, y in ((14, 22), (20, 20), (26, 21)):
        s.punto(x, y, "#5aa894", 2, 1)


def perro_sabio(s):     # perrito rosado con gafas, leyendo un libro
    s.parte("#d8b4a4", ("e", 23, 37, 10, 8))
    s.parte("#d8b4a4", ("e", 25, 23, 10, 8.5))
    s.parte("#c89888", ("p", [(16, 19), (13, 7), (21, 16)]), ("p", [(31, 16), (37, 6), (35, 19)]))
    s.parte("#f2b8c0", ("p", [(16, 16), (15, 10), (19, 15)]), plano=True)
    s.parte("#e8cabc", ("e", 27, 27, 5, 3.5))
    s.punto(26, 26, "#3a2a2a", 3, 2)
    s.parte("#2a2030", ("e", 21, 22, 3.5, 3), plano=True); s.parte("#2a2030", ("e", 30, 22, 3.5, 3), plano=True)
    s.punto(20, 21, "#bfe0f0", 3, 2); s.punto(29, 21, "#bfe0f0", 3, 2); s.punto(24, 22, "#2a2030", 3, 1)
    s.parte("#a8434f", ("p", [(14, 38), (34, 34), (36, 44), (16, 46)]))                       # el libro
    s.parte("#f2ead2", ("p", [(16, 38), (33, 35), (34, 42), (17, 44)]), plano=True)
    s.punto(25, 36, "#a8434f", 1, 7)
    for i in range(3):
        s.punto(19, 39 + i * 2, "#8a7a5a", 4, 1); s.punto(27, 38 + i * 2, "#8a7a5a", 4, 1)


def fulguepardo(s):     # patas largas y finas, melena de púas rojo oscuro, cara azulada
    for x in (13, 17, 28, 33):
        s.parte("#24202a", ("l", [(x, 26), (x - 1, 37), (x + 1, 46)], 1.4))
    s.parte("#2a2440", ("e", 22, 23, 11, 8))
    s.parte("#7a2a2a", ("p", [(14, 18), (12, 10), (18, 15), (20, 7), (24, 14), (28, 8), (30, 15), (35, 12), (34, 22), (28, 28), (18, 28)]))
    s.parte("#3a6aa8", ("e", 36, 23, 5.5, 5))
    s.parte("#7a2a2a", ("l", [(11, 24), (5, 22), (2, 16)], 2))
    s.ojo(37, 21, "#f2c14e"); s.punto(38, 26, "#f2ead2", 4, 1)


def guillotina(s):      # gata gris mórbidamente obesa, sentada
    gris = "#8a8a92"
    s.parte(gris, ("p", [(6, 40), (2, 34), (4, 30)]))
    s.parte(gris, ("e", 24, 32, 19, 14))
    s.parte("#b4b4bc", ("e", 25, 35, 11, 9), plano=True)
    s.parte(gris, ("e", 25, 15, 11, 8.5))
    s.parte(gris, ("p", [(15, 12), (14, 3), (21, 9)]), ("p", [(29, 9), (35, 3), (35, 12)]))
    s.parte("#f2b8c0", ("p", [(16, 9), (16, 5), (19, 8)]), plano=True)
    s.parte("#f2ead2", ("e", 21, 14, 3, 2.6), plano=True); s.parte("#f2ead2", ("e", 29, 14, 3, 2.6), plano=True)
    s.punto(21, 14, "#1c1414", 2, 1); s.punto(29, 14, "#1c1414", 2, 1)
    s.parte("#e87a9a", ("e", 26, 21, 2, 2.5), plano=True)
    s.punto(23, 19, "#1c1414", 6, 1)
    s.parte(gris, ("e", 13, 44, 5, 2.5)); s.parte(gris, ("e", 35, 44, 5, 2.5))


def kirin(s):           # ciervo dorado y crema con melena que fluye y astas
    patas(s, [13, 17, 27, 31], 30, 46, 2, "#d8c89a", "#8a6a2a")
    s.parte("#e9dcb0", ("e", 22, 28, 12, 6))
    s.parte("#e9dcb0", ("p", [(30, 26), (34, 16), (38, 14), (36, 26)]))
    s.parte("#e9dcb0", ("e", 38, 14, 4, 3), ("p", [(40, 13), (45, 15), (41, 17)]))
    s.parte("#d4a24a", ("l", [(36, 11), (34, 4), (32, 2)], 1.2), plano=True)
    s.parte("#d4a24a", ("l", [(34, 6), (37, 3)], 1), plano=True)
    s.parte("#d4a24a", ("l", [(39, 11), (40, 4)], 1.2), plano=True)
    s.parte("#e8c060", ("p", [(33, 13), (30, 22), (24, 21), (14, 24), (8, 20), (3, 26), (10, 25), (22, 24)]))     # melena y cola
    s.ojo(39, 13, "#4a8ad8")


def unicornio(s):       # blanco, melena dorada, cuerno
    patas(s, [12, 16, 27, 31], 30, 46, 2.6, "#e8e4ea", "#a89a7a")
    s.parte("#f4f0f4", ("e", 21, 28, 12, 7))
    s.parte("#f4f0f4", ("p", [(29, 26), (33, 15), (38, 13), (37, 27)]))
    s.parte("#f4f0f4", ("e", 38, 14, 4.5, 3.5), ("p", [(40, 13), (46, 16), (42, 19)]))
    s.parte("#f2c14e", ("p", [(37, 10), (42, 2), (39, 11)]), plano=True)
    s.parte("#f0c878", ("p", [(34, 10), (29, 22), (31, 27), (36, 13)]), ("p", [(9, 25), (3, 34), (6, 38), (10, 30)]))
    s.ojo(39, 13, "#4a6ad8")


def manticora(s):       # león rojo con alas de dragón moradas, cola de escorpión y cuernos
    ala_dragon(s, "#3a1a4a", "#5a2a7a", (18, 22), (6, 6), 10)                               # ala de atrás
    patas(s, [12, 17], 32, 46, 3.4, "#9a2a2a", "#4a1414")
    s.parte("#b83a2e", ("e", 22, 29, 12, 7.5))
    patas(s, [27, 32], 32, 46, 3.6, "#b83a2e", "#4a1414")
    s.parte("#d86a2a", ("e", 35, 22, 8, 8))                                                  # melena
    s.parte("#c84a3a", ("e", 37, 23, 5, 4.5), ("p", [(40, 22), (45, 25), (41, 27)]))
    s.parte("#e9dcc0", ("p", [(34, 16), (31, 9), (36, 15)]), plano=True); s.parte("#e9dcc0", ("p", [(39, 16), (40, 9), (41, 16)]), plano=True)
    ala_dragon(s, "#3a1a4a", "#7a4a9a", (22, 22), (14, 3), 9)                               # ala de delante
    s.parte("#8a2a2a", ("l", [(10, 28), (4, 22), (4, 12), (9, 8)], 2.4))                    # cola de escorpión
    s.parte("#2a2030", ("p", [(9, 8), (13, 6), (10, 11)]), plano=True)
    s.ojo(38, 22, "#f2c14e")


def behemoth(s):        # bestia bípeda de piedra gris clara, cuerno en el hocico, brazos grandes
    piedra = "#b4aca0"
    s.parte("#9a9286", ("p", [(10, 34), (2, 40), (4, 44), (13, 40)]))                         # cola
    s.parte("#9a9286", ("r", 14, 34, 21, 46), ("r", 25, 34, 32, 46))
    s.parte(piedra, ("e", 23, 27, 13, 12))
    s.parte("#ccc4b8", ("e", 26, 30, 7, 7), plano=True)
    s.parte(piedra, ("e", 34, 14, 8, 7), ("p", [(38, 12), (46, 15), (44, 21), (37, 20)]))
    s.parte("#e9dcc0", ("p", [(42, 13), (44, 5), (45, 14)]))
    s.parte(piedra, ("e", 35, 27, 5, 7), ("p", [(36, 32), (42, 36), (38, 38)]))              # brazo
    for x, y in ((16, 20), (22, 18), (14, 28), (28, 22)):
        s.punto(x, y, "#8a8276", 3, 2)
    s.ojo(37, 12, "#f2c14e"); s.punto(41, 19, "#3a2a2a", 4, 1)


def kelpie(s):          # caballo de agua verde oscuro con crin de algas
    patas(s, [12, 16, 27, 31], 30, 46, 2.6, "#2f5a5a", "#1c3a3a")
    s.parte("#3f7a72", ("e", 21, 28, 12, 7))
    s.parte("#3f7a72", ("p", [(29, 26), (33, 15), (38, 13), (37, 27)]))
    s.parte("#3f7a72", ("e", 38, 14, 4.5, 3.5), ("p", [(40, 13), (46, 16), (42, 19)]))
    s.parte("#6aa84a", ("p", [(34, 10), (28, 24), (31, 26), (36, 13)]), ("p", [(9, 25), (3, 38), (7, 34), (11, 30)]))
    for x, y in ((24, 34), (18, 35), (30, 34)):
        s.punto(x, y, "#a8e0e0", 1, 2)
    s.ojo(39, 13, "#a8f0e0")


# ================================================================ AVIARIO
def cuervo(s):          # cuervo negro azulado con un ojo en el pico
    s.parte("#1e2436", ("p", [(8, 30), (2, 40), (10, 36)]))
    s.parte("#262c44", ("e", 20, 30, 11, 9))
    s.parte("#323a5a", ("p", [(14, 26), (28, 26), (26, 36), (10, 36)]))                     # ala
    s.parte("#262c44", ("e", 30, 20, 7, 6.5))
    s.parte("#3a3a42", ("p", [(35, 18), (45, 21), (36, 24)]))
    s.parte("#f2ead2", ("e", 44, 22, 3.5, 3.5), plano=True); s.punto(44, 21, "#6a4a2a", 2, 2); s.punto(44, 25, "#a8434f", 1, 3)
    s.parte("#c9a14a", ("r", 17, 38, 19, 46), ("r", 23, 38, 25, 46), plano=True)
    s.ojo(31, 18, "#e8e0f0")


def halcon(s):          # halcón verde oscuro con vetas claras
    s.parte("#1f4a44", ("p", [(10, 32), (3, 44), (12, 40)]))
    s.parte("#2a5a52", ("e", 21, 30, 10, 9))
    s.parte("#e9e4d8", ("e", 24, 33, 5, 6), plano=True)
    s.parte("#1a3a36", ("p", [(14, 24), (28, 25), (24, 38), (8, 36)]))
    for i in range(3):
        s.punto(14 + i * 4, 28 + i * 2, "#e9e4d8", 3, 1)
    s.parte("#2a5a52", ("e", 30, 20, 6, 6))
    s.parte("#d4a24a", ("p", [(35, 19), (40, 21), (36, 23)]))
    s.parte("#d4a24a", ("r", 18, 38, 20, 46), ("r", 23, 38, 25, 46), plano=True)
    s.ojo(31, 18, "#f2c14e")


def aeromanta(s):       # manta voladora: espalda azul negra, panza blanca, cara encapuchada con colmillos y cola de espinas
    s.parte("#20283a", ("p", [(4, 24), (16, 14), (34, 18), (46, 24), (34, 30), (16, 30)]))
    s.parte("#e8ecf0", ("p", [(10, 26), (34, 25), (40, 27), (24, 31)]), plano=True)
    s.parte("#2a3044", ("e", 38, 22, 5, 4))
    s.parte("#e8ecf0", ("p", [(39, 25), (40, 29), (41, 25)]), plano=True)
    s.parte("#20283a", ("l", [(6, 26), (2, 32), (6, 38), (3, 44)], 1.4))
    for y in (32, 36, 40):
        s.punto(4, y, "#8a90a0", 2, 1)
    s.ojo(39, 21, "#d83a2a")


def pegaso(s):          # caballo blanco con alas blancas y crin azulada
    ala_plumas(s, "#f4f4fa", "#d8dce8", (22, 22), (10, 2), 8)
    patas(s, [12, 16, 27, 31], 30, 46, 2.6, "#e8e8f0", "#a8a0b8")
    s.parte("#f8f8fc", ("e", 21, 28, 12, 7))
    s.parte("#f8f8fc", ("p", [(29, 26), (33, 15), (38, 13), (37, 27)]))
    s.parte("#f8f8fc", ("e", 38, 14, 4.5, 3.5), ("p", [(40, 13), (46, 16), (42, 19)]))
    s.parte("#a8c8f0", ("p", [(34, 10), (28, 24), (31, 27), (36, 13)]), ("p", [(9, 25), (3, 36), (7, 36), (11, 30)]))
    ala_plumas(s, "#ffffff", "#e0e4f0", (25, 23), (16, 4), 8)
    s.ojo(39, 13, "#2a3a6a")


def hipogrifo(s):       # cabeza de águila gris oscura, cuerpo de caballo oscuro, alas plegadas
    patas(s, [12, 16], 30, 46, 2.8, "#3a3a40", "#1e1e24")
    s.parte("#4a4a52", ("e", 21, 28, 12, 7))
    patas(s, [27, 31], 30, 46, 2.8, "#5a5a62", "#2a2a30")
    s.parte("#2e2e36", ("p", [(14, 22), (30, 20), (32, 30), (12, 32)]))
    for i in range(4):
        s.punto(14 + i * 4, 30, "#4a4a56", 3, 2)
    s.parte("#5a5a62", ("e", 35, 17, 6, 6))
    s.parte("#c9a14a", ("p", [(39, 15), (46, 18), (40, 22)]))
    s.parte("#3a3a40", ("l", [(9, 26), (4, 34), (6, 38)], 2))
    s.ojo(36, 15, "#f2c14e")


def grifo(s):           # águila blanca y parda delante, león leonado detrás, alas grandes
    ala_plumas(s, "#c8a878", "#a88858", (20, 20), (6, 2), 10)
    patas(s, [11, 16], 30, 46, 3.2, "#b8905a", "#6a4a2a")
    s.parte("#c89a62", ("e", 20, 29, 12, 7.5))
    s.parte("#c89a62", ("l", [(9, 26), (4, 32), (3, 38)], 1.8)); s.parte("#8a6a3a", ("e", 3, 39, 2, 2), plano=True)
    patas(s, [27, 31], 30, 46, 3, "#e9e4d8", "#c9a14a")
    s.parte("#f0ece4", ("e", 32, 24, 7, 9))
    s.parte("#f0ece4", ("e", 36, 15, 6, 5.5))
    s.parte("#e8b84a", ("p", [(40, 13), (47, 16), (41, 20)]))
    ala_plumas(s, "#e0d4bc", "#c8b898", (24, 21), (14, 1), 9)
    s.ojo(37, 14, "#d8a020")


def guiverno(s):        # guiverno rojo: dos patas, grandes alas de murciélago, cola larga, cuernos
    rojo = "#b8382a"
    ala_dragon(s, "#5a1a14", "#7a2420", (22, 20), (5, 3), 14)
    s.parte(rojo, ("l", [(12, 30), (5, 34), (2, 42), (8, 44)], 2.6))
    s.parte(rojo, ("e", 21, 28, 10, 8))
    s.parte("#e8a060", ("e", 24, 31, 5, 5), plano=True)
    s.parte("#8a2a22", ("r", 17, 34, 21, 46), ("r", 24, 34, 28, 46))
    s.parte(rojo, ("l", [(27, 24), (31, 17), (34, 14)], 4))
    cabeza_dragon(s, 36, 13, rojo, 9, "#3a1a14")
    ala_dragon(s, "#5a1a14", "#a83a2a", (25, 21), (14, 1), 12)


def zraith(s):          # el águila de la tormenta: negra azulada, alas abiertas con chispas
    oscuro = "#1e2a44"
    ala_plumas(s, "#243252", "#3a4a72", (22, 22), (2, 4), 11)
    s.parte(oscuro, ("p", [(12, 32), (4, 44), (16, 40)]))
    s.parte(oscuro, ("e", 23, 30, 11, 10))
    s.parte("#2e3c62", ("e", 33, 19, 7, 6.5))
    s.parte("#e8b84a", ("p", [(38, 17), (47, 20), (39, 23)]))
    ala_plumas(s, "#2a3a62", "#4a5a8a", (26, 22), (14, 0), 10)
    s.parte("#c9a14a", ("r", 20, 39, 22, 46), ("r", 26, 39, 28, 46), plano=True)
    s.parte("#f2f0a0", ("l", [(8, 10), (11, 15), (8, 18), (12, 24)], 1), plano=True)
    s.parte("#f2f0a0", ("l", [(30, 4), (28, 8), (31, 10)], 1), plano=True)
    s.ojo(34, 17, "#f2f0a0")


def fenix(s):           # pájaro de fuego naranja y rojo, cola de llamas
    s.parte("#d8461a", ("p", [(14, 30), (2, 44), (8, 38), (4, 46), (14, 38), (12, 46), (20, 36)]))
    ala_plumas(s, "#e86a1a", "#f2c14e", (22, 22), (4, 2), 11)
    s.parte("#f28a2a", ("e", 23, 29, 9, 9))
    s.parte("#ffd27a", ("e", 25, 31, 5, 5), plano=True)
    s.parte("#f28a2a", ("e", 32, 18, 6, 5.5))
    s.parte("#f2c14e", ("p", [(36, 17), (43, 19), (37, 21)]))
    s.parte("#f2c14e", ("p", [(30, 13), (27, 6), (32, 12), (34, 5), (34, 13)]), plano=True)
    ala_plumas(s, "#f28a2a", "#ffd27a", (25, 22), (14, 1), 9)
    s.parte("#c9a14a", ("r", 21, 37, 23, 46), ("r", 26, 37, 28, 46), plano=True)
    s.ojo(33, 17, "#fff6a0")


# ================================================================ CUBIL
def cocatriz(s):        # gallo amarillo anaranjado con cresta roja y cola de serpiente verde
    s.parte("#3f7a3a", ("l", [(12, 30), (5, 34), (3, 42), (9, 45)], 2.4))
    s.parte("#e8a83a", ("e", 21, 29, 10, 9))
    s.parte("#c87a2a", ("p", [(14, 26), (26, 26), (23, 36), (10, 34)]))
    s.parte("#e8a83a", ("e", 31, 19, 6, 6))
    s.parte("#d83a2a", ("p", [(28, 14), (30, 9), (32, 13), (34, 9), (35, 15)]), plano=True)
    s.parte("#f2c14e", ("p", [(36, 18), (42, 20), (36, 22)]))
    s.parte("#d83a2a", ("e", 36, 24, 1.6, 2.4), plano=True)
    s.parte("#c9a14a", ("r", 18, 37, 20, 46), ("r", 23, 37, 25, 46), plano=True)
    s.ojo(32, 17, "#1c1414", brillo=False)


def basilisco(s):       # serpiente azul con manchas y gola morada, cabeza alzada con la boca abierta
    azul = "#3a4ab8"
    s.parte(azul, ("l", [(4, 42), (12, 46), (22, 42), (28, 44), (34, 40)], 5))
    s.parte(azul, ("l", [(32, 40), (30, 32), (34, 24), (32, 16)], 5))
    s.parte("#6a7ae0", ("l", [(31, 38), (29, 32), (33, 24)], 1.6), plano=True)
    s.parte("#7a4ac8", ("p", [(27, 12), (24, 4), (30, 10), (32, 4), (34, 11)]))
    s.parte(azul, ("e", 35, 14, 6, 4.5), ("p", [(38, 12), (46, 12), (40, 15)]))
    s.parte("#d84a6a", ("p", [(39, 15), (46, 16), (40, 18)]), plano=True)
    s.parte(azul, ("p", [(37, 17), (45, 19), (38, 20)]))
    for x, y in ((8, 43), (16, 44), (24, 42), (31, 33), (32, 26)):
        s.punto(x, y, "#1e2470", 2, 1)
    s.ojo(36, 12, "#f2c14e")


def dragarto(s):        # lagarto dorado lleno de púas, mandíbulas enormes
    oro = "#d8a83a"
    s.parte(oro, ("l", [(10, 36), (4, 38), (2, 44)], 3))
    patas(s, [12, 26], 38, 46, 3.4, "#a8782a")
    s.parte(oro, ("e", 21, 34, 12, 6.5))
    for x in (12, 17, 22, 27):
        s.parte("#7a5a1a", ("p", [(x, 30), (x + 2, 22), (x + 4, 30)]))
    s.parte(oro, ("p", [(30, 28), (46, 25), (45, 30), (34, 34)]))
    s.parte(oro, ("p", [(31, 35), (46, 34), (44, 39), (32, 39)]))
    s.parte("#d84a4a", ("p", [(34, 32), (44, 31), (44, 35), (34, 35)]), plano=True)
    for x in (36, 39, 42):
        s.punto(x, 30, "#f2ead2", 1, 2); s.punto(x + 1, 34, "#f2ead2", 1, 2)
    patas(s, [17, 31], 38, 46, 3.4, oro)
    s.ojo(33, 27, "#3ad8a8")


def protodraco(s):      # dragoncito rojo con cresta oscura y alas pequeñas
    rojo = "#c8402e"
    ala_dragon(s, "#5a1a14", "#7a2a22", (21, 26), (12, 12), 8, 2)
    s.parte(rojo, ("l", [(12, 34), (5, 36), (2, 42)], 2.6))
    s.parte(rojo, ("e", 21, 32, 10, 7))
    s.parte("#e89a6a", ("e", 23, 35, 5, 4), plano=True)
    patas(s, [16, 25], 36, 46, 3.2, "#9a2e22")
    s.parte(rojo, ("l", [(27, 30), (31, 25)], 3.4))
    cabeza_dragon(s, 33, 23, rojo, 8, "#2a3a4a")
    s.parte("#2a3a4a", ("p", [(16, 26), (18, 22), (20, 26), (22, 22), (24, 26)]), plano=True)
    ala_dragon(s, "#5a1a14", "#3a8a9a", (24, 27), (18, 13), 7, 2)


def draco(s):           # dragón sin alas, pesado y blindado, escamas negras con grietas rojas
    negro = "#3a3236"
    s.parte(negro, ("l", [(10, 32), (4, 38), (2, 44)], 4))
    patas(s, [11, 17], 32, 46, 4.4, "#2a2428")
    s.parte(negro, ("e", 22, 29, 14, 9))
    for x in (12, 18, 24, 30):
        s.parte("#55484e", ("p", [(x, 22), (x + 3, 15), (x + 6, 22)]))
    patas(s, [27, 33], 32, 46, 4.6, negro)
    s.parte(negro, ("l", [(31, 26), (35, 24)], 5))
    cabeza_dragon(s, 37, 23, negro, 10, "#55484e", "#ff6a2a", "#e04a2a")
    for x, y in ((14, 30), (20, 27), (26, 31), (31, 28)):
        s.punto(x, y, "#e04a2a", 3, 1)


def dragon_magma(s):    # dragón pardo oscuro con el pecho y la boca encendidos
    pardo = "#5a3a2a"
    ala_dragon(s, "#2a1810", "#4a3020", (20, 20), (5, 3), 12)
    s.parte(pardo, ("l", [(10, 32), (4, 38), (2, 44)], 3.6))
    patas(s, [11, 17], 32, 46, 4, "#4a2e20")
    s.parte(pardo, ("e", 22, 29, 13, 8.5))
    s.parte("#f28a2a", ("e", 28, 31, 5, 5), plano=True)
    s.parte("#ffd27a", ("e", 29, 31, 2.5, 2.5), plano=True)
    patas(s, [27, 32], 32, 46, 4.2, pardo)
    s.parte(pardo, ("l", [(31, 26), (35, 21)], 5))
    cabeza_dragon(s, 37, 19, pardo, 10, "#2a1810", "#ffd27a", "#ffb04a")
    ala_dragon(s, "#2a1810", "#6a4630", (24, 21), (14, 2), 10)


def dragon_dorado(s):   # dragón dorado de cuello largo y alas doradas
    oro = "#d8a840"
    ala_dragon(s, "#8a6a2a", "#b88a34", (20, 22), (4, 3), 13)
    s.parte(oro, ("l", [(10, 34), (4, 40), (2, 46)], 3))
    patas(s, [12, 17], 34, 46, 3.4, "#b8882a")
    s.parte(oro, ("e", 21, 31, 11, 7.5))
    s.parte("#f2d488", ("e", 24, 34, 6, 4), plano=True)
    patas(s, [25, 30], 34, 46, 3.6, oro)
    s.parte(oro, ("l", [(28, 27), (32, 19), (34, 13)], 4))
    for y in (25, 20, 15):
        s.punto(31 if y > 20 else 32, y, "#f2d488", 2, 1)
    cabeza_dragon(s, 36, 11, oro, 9, "#8a6a2a", "#3a2a1a")
    ala_dragon(s, "#8a6a2a", "#e0b850", (24, 22), (14, 1), 11)


def dragon_ancestral(s):    # dragón enorme gris oscuro con alas inmensas y ojos claros
    gris = "#4a484e"
    ala_dragon(s, "#1e1c22", "#2e2c32", (20, 20), (1, 1), 16, 4)
    s.parte(gris, ("l", [(10, 32), (4, 38), (2, 46)], 4))
    patas(s, [11, 17], 32, 46, 4.4, "#3a383e")
    s.parte(gris, ("e", 22, 29, 13, 9))
    patas(s, [27, 32], 32, 46, 4.4, gris)
    s.parte(gris, ("l", [(30, 24), (34, 17)], 4.6))
    cabeza_dragon(s, 37, 14, gris, 10, "#1e1c22", "#e8f0ff")
    ala_dragon(s, "#1e1c22", "#55535a", (24, 21), (12, 0), 13, 4)


# ================================================================ CÁMARA DE HIELO
def gelifante(s):       # mamut con caparazón de placas gris verdoso y trompa azulada
    patas(s, [10, 16, 27, 33], 32, 46, 5, "#6a7a6a", "#3a4a3a")
    s.parte("#8a9a8a", ("e", 22, 25, 15, 11))
    for x, y in ((12, 18), (20, 15), (28, 16), (16, 26), (25, 24)):
        s.parte("#a8b4a0", ("e", x, y, 4.5, 3.5))
    s.parte("#c84a6a", ("p", [(8, 14), (12, 8), (16, 14)]), plano=True)
    s.parte("#7a8a7a", ("e", 37, 24, 7, 7))
    s.parte("#4a6aa8", ("l", [(41, 28), (43, 36), (41, 43), (44, 45)], 3))
    s.parte("#f2ead2", ("l", [(38, 30), (40, 36), (44, 38)], 2), plano=True)
    s.ojo(39, 22, "#1c1414", brillo=False)


# ================================================================ MADRIGUERA
def kobold(s):          # bípedo rojizo con cara de toro, cuernos y correas de cuero
    rojo = "#9a4a3a"
    s.parte("#7a3a2a", ("r", 17, 34, 22, 46), ("r", 26, 34, 31, 46))
    s.parte("#4a3020", ("r", 16, 33, 32, 38), plano=True)
    s.parte(rojo, ("e", 24, 26, 10, 9))
    s.parte("#5a3a22", ("l", [(17, 19), (31, 33)], 2), plano=True)
    s.parte(rojo, ("e", 26, 13, 7, 6.5), ("p", [(29, 12), (36, 15), (31, 18)]))
    s.parte("#e9dcc0", ("p", [(21, 9), (15, 3), (19, 9)]), ("p", [(29, 8), (33, 2), (32, 9)]))
    s.parte(rojo, ("e", 35, 27, 3.5, 7))
    s.parte("#7a3a2a", ("e", 13, 27, 3.5, 7))
    s.ojo(28, 12, "#f2c14e"); s.punto(33, 16, "#3a2a2a", 2, 1)


def rata(s):            # rata blanca y esponjosa, orejas rosas
    s.parte("#e8a8b0", ("l", [(10, 40), (4, 42), (2, 38)], 1.4))
    s.parte("#f0ece4", ("e", 22, 36, 12, 9))
    s.parte("#f0ece4", ("e", 31, 28, 7, 6.5))
    s.parte("#e9dcc8", ("e", 22, 40, 7, 4), plano=True)
    s.parte("#f2b8c0", ("e", 28, 21, 3.5, 3.5)); s.parte("#f2b8c0", ("e", 34, 21, 3.2, 3.2))
    s.punto(37, 29, "#e87a9a", 2, 2)
    s.punto(33, 32, "#f2ead2", 1, 2); s.punto(34, 32, "#f2ead2", 1, 2)
    s.ojo(33, 26, "#2a1a1a", brillo=False)
    s.parte("#e8c8c0", ("e", 30, 44, 3, 1.5), plano=True); s.parte("#e8c8c0", ("e", 18, 44, 3, 1.5), plano=True)


# ================================================================ CIÉNAGA
def sapo(s):            # sapo oliva enorme con verrugas, cuernos curvos y panza amarilla
    oliva = "#8a9a3a"
    s.parte(oliva, ("e", 22, 34, 16, 11))
    s.parte("#d8c86a", ("e", 26, 38, 9, 6), plano=True)
    s.parte(oliva, ("e", 34, 24, 9, 7))
    s.parte("#e9dcc0", ("p", [(29, 19), (25, 13), (27, 9), (28, 14), (32, 18)]))
    s.parte("#e9dcc0", ("p", [(37, 18), (41, 13), (40, 9), (42, 14), (40, 19)]))
    s.parte(oliva, ("e", 14, 42, 7, 3.5)); s.parte(oliva, ("e", 34, 44, 6, 2.5))
    for x, y in ((12, 28), (18, 26), (24, 30), (16, 34), (30, 20), (38, 22)):
        s.punto(x, y, "#5a6a22", 2, 2)
    s.punto(33, 29, "#3a3a1a", 9, 1)
    s.ojo(35, 21, "#f2c14e")


def cubo(s):            # cubo verde translúcido con huesos dentro
    s.parte("#5ac88a", ("p", [(8, 18), (34, 14), (42, 20), (42, 44), (16, 46), (8, 40)]), alfa=200)
    s.parte("#8ae0aa", ("p", [(8, 18), (34, 14), (42, 20), (16, 24)]), plano=True, alfa=210)
    s.parte("#3aa86a", ("p", [(16, 24), (42, 20), (42, 44), (16, 46)]), plano=True, alfa=200)
    s.parte("#e9dcc0", ("l", [(20, 34), (30, 38)], 1.6), plano=True)
    s.punto(20, 33, "#e9dcc0", 2, 2); s.punto(30, 37, "#e9dcc0", 2, 2)
    s.parte("#e9dcc0", ("e", 32, 28, 3, 2.5), plano=True); s.punto(31, 28, "#3aa86a", 1, 1); s.punto(33, 28, "#3aa86a", 1, 1)
    s.punto(12, 22, "#d8f8e0", 4, 1)


def hidra(s):           # cuerpo pardo rojizo con tres cuellos y crestas naranjas
    cuerpo = "#8a3a2a"
    s.parte(cuerpo, ("l", [(10, 38), (4, 42), (2, 46)], 3))
    patas(s, [12, 26], 38, 46, 4, "#6a2a1e")
    s.parte(cuerpo, ("e", 20, 35, 12, 8))
    for (x0, y0), (x1, y1), (hx, hy) in (((16, 30), (12, 16), (12, 12)), ((22, 30), (26, 12), (28, 8)), ((26, 32), (36, 20), (39, 17))):
        s.parte(cuerpo, ("l", [(x0, y0), ((x0 + x1) / 2 + 2, (y0 + y1) / 2), (x1, y1)], 3.4))
        cabeza_dragon(s, hx, hy, cuerpo, 7, "#f28a2a", "#f2c14e", "#e86a7a")
    patas(s, [17, 30], 38, 46, 4, cuerpo)


def kraken(s):          # cabeza de calamar azul morado que asoma, con tentáculos y la boca roja
    azul = "#3a3a6a"
    for x0, x1, y1 in ((10, 2, 34), (16, 10, 26), (32, 40, 26), (36, 46, 34), (22, 18, 46), (28, 34, 46)):
        s.parte("#4a3a72", ("l", [(x0, 40), ((x0 + x1) / 2, 44), (x1, y1)], 3.2))
    s.parte(azul, ("e", 24, 26, 12, 14))
    s.parte("#4a4a82", ("e", 22, 20, 7, 8), plano=True)
    s.parte("#8a1a2a", ("e", 24, 36, 6, 3.5), plano=True)
    for x in (20, 23, 26, 29):
        s.punto(x, 35, "#e9dcc0", 1, 2)
    s.ojo(18, 28, "#f2c14e"); s.ojo(29, 28, "#f2c14e")


def leviatan(s):        # serpiente marina azul verdosa con aletas y púas
    azul = "#2a6a7a"
    s.parte(azul, ("l", [(2, 42), (10, 36), (18, 42), (26, 36), (32, 30), (34, 20)], 5))
    for x, y in ((8, 34), (16, 36), (24, 32), (30, 26)):
        s.parte("#1a4a5a", ("p", [(x, y), (x + 2, y - 6), (x + 4, y)]))
    s.parte("#4aa8a8", ("p", [(30, 22), (24, 16), (32, 18)]), plano=True)
    s.parte(azul, ("e", 37, 16, 7, 5), ("p", [(41, 14), (47, 16), (42, 19)]))
    s.parte(azul, ("p", [(39, 19), (47, 21), (40, 22)]))
    s.parte("#a8e0e0", ("p", [(34, 11), (31, 5), (36, 10)]), plano=True)
    for x in (42, 44):
        s.punto(x, 19, "#e9dcc0", 1, 1)
    s.ojo(38, 14, "#f2f0a0")


ESPECIES = {
    # normales (48 x 48)
    "lobo": (lobo, 48), "colmillo-gris": (colmillo_gris, 48), "perro-sabio": (perro_sabio, 48), "felino-veloz-mistico": (fulguepardo, 48),
    "kirin": (kirin, 48), "unicornio": (unicornio, 48), "kelpie": (kelpie, 48),
    "cuervo-del-augurio": (cuervo, 48), "halcon-linire": (halcon, 48), "manta-del-cielo": (aeromanta, 48), "pegaso": (pegaso, 48), "hipogrifo": (hipogrifo, 48),
    "cocatriz": (cocatriz, 48), "basilisco": (basilisco, 48), "dragarto": (dragarto, 48), "protodraco": (protodraco, 48),
    "kobold": (kobold, 48), "rata": (rata, 48), "sapo-beluto": (sapo, 48), "cubo-gelatinoso": (cubo, 48),
    # excepcionales (64 x 64)
    "guillotina": (guillotina, 64), "manticora": (manticora, 64), "behemoth": (behemoth, 64),
    "grifo": (grifo, 64), "guiverno": (guiverno, 64), "zraith": (zraith, 64), "fenix": (fenix, 64),
    "draco": (draco, 64), "dragon-de-magma": (dragon_magma, 64), "dragon-dorado": (dragon_dorado, 64), "dragon-ancestral": (dragon_ancestral, 64),
    "mamut-gelido": (gelifante, 64), "hidra": (hidra, 64), "kraken": (kraken, 64), "leviatan": (leviatan, 64),
}


def hoja(ids, ruta):
    """Hoja de contacto ampliada x4 para revisar los sprites"""
    col = 7
    filas = (len(ids) + col - 1) // col
    t = 64 * 4 + 8
    h = Image.new("RGBA", (col * t, filas * t), (40, 34, 48, 255))
    for i, id_ in enumerate(ids):
        im = Image.open(os.path.join(SALIDA, id_ + ".png"))
        im = im.resize((im.width * 4, im.height * 4), Image.NEAREST)
        x, y = (i % col) * t + 4, (i // col) * t + 4
        h.paste(im, (x + (t - 8 - im.width) // 2, y + (t - 8 - im.height)), im)
    h.save(ruta)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ids = args or list(ESPECIES)
    os.makedirs(SALIDA, exist_ok=True)
    for id_ in ids:
        f, n = ESPECIES[id_]
        s = Sprite(n)
        f(s)
        s.guardar(id_)
    print(f"{len(ids)} sprites en {SALIDA}")
    if "--hoja" in sys.argv:
        ruta = os.path.join(os.environ.get("TEMP", "."), "criaturas_hoja.png")
        hoja(ids, ruta)
        print("hoja:", ruta)
