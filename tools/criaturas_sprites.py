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
        elif tipo == "t":                            # ("t", [(x, y), ...], [ancho en cada punto]): tubo que se estrecha, en curva suave
            pts, an = suave(f[1], f[2])
            k = self.k
            for (x0, y0), (x1, y1), w0, w1 in zip(pts, pts[1:], an, an[1:]):
                dx, dy = x1 - x0, y1 - y0
                L = math.hypot(dx, dy) or 1
                nx, ny = -dy / L, dx / L
                q = [(x0 + nx * w0 / 2, y0 + ny * w0 / 2), (x1 + nx * w1 / 2, y1 + ny * w1 / 2), (x1 - nx * w1 / 2, y1 - ny * w1 / 2), (x0 - nx * w0 / 2, y0 - ny * w0 / 2)]
                d.polygon([(round(x * k), round(y * k)) for x, y in q], fill=255)
            for (x, y), w in zip(pts, an):
                r = w / 2
                if r * k >= 0.8:
                    d.ellipse([round((x - r) * k), round((y - r) * k), round((x + r) * k), round((y + r) * k)], fill=255)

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


# ---------------------------------------------------------------- anatomía
def suave(pts, anchos, pasos=5):
    """Curva de Catmull-Rom por los puntos (sin esquinas) y el ancho interpolado"""
    if len(pts) < 3:
        return list(pts), list(anchos)
    P = [pts[0]] + list(pts) + [pts[-1]]
    out, an = [], []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for j in range(pasos):
            t = j / pasos
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3) for c in (0, 1)))
            an.append(anchos[i - 1] + (anchos[i] - anchos[i - 1]) * t)
    out.append(pts[-1]); an.append(anchos[-1])
    return out, an


def osc(h, d):
    """El mismo color, más claro (d > 0) o más oscuro (d < 0), como #rrggbb"""
    c = mezcla(hexa(h), d)
    return "#%02x%02x%02x" % c[:3]


SUELO = 46


def pie(s, color, x, g, tipo, col_pie=None):
    """El extremo de la pata, apoyado en el suelo"""
    if tipo == "pezuna":
        s.parte(col_pie or osc(color, -45), ("p", [(x - g * 0.4, SUELO - 2), (x + g * 0.42, SUELO - 2), (x + g * 0.6, SUELO), (x - g * 0.42, SUELO)]), plano=True)
    elif tipo in ("zarpa", "garra"):
        s.parte(color, ("e", x + g * 0.35, SUELO - 1.1, g * 0.85, 1.15))
        s.punto(x + g * 0.2, SUELO - 1, osc(color, -40))
        if tipo == "garra":
            s.punto(x + g * 1.2, SUELO - 1, col_pie or "#e9dcc0"); s.punto(x + g * 0.4, SUELO - 0.5, col_pie or "#e9dcc0")
    elif tipo == "ave":
        c = col_pie or color
        s.parte(c, ("l", [(x - 1.6, SUELO - 0.6), (x + 2.4, SUELO - 0.6)], 1), plano=True)
        s.punto(x + 2.4, SUELO - 0.5, osc(c, -30))


def f_del(x, y, g):
    """La forma de una pata delantera (para meterla en la misma parte que el tronco) y dónde apoya"""
    L = SUELO - 1.2 - y
    return ("t", [(x, y), (x - 0.5, y + L * 0.45), (x + 0.2, y + L * 0.8), (x + 0.4, SUELO - 1.2)], [g * 1.8, g * 1.1, g * 0.78, g * 0.82]), x + 0.4


def f_tras(x, y, g):
    L = SUELO - 1.2 - y
    return ("t", [(x, y), (x + L * 0.14, y + L * 0.38), (x - L * 0.12, y + L * 0.72), (x - L * 0.04, SUELO - 1.2)], [g * 2.1, g * 1.35, g * 0.72, g * 0.8]), x - L * 0.04


def pata_del(s, color, x, y, g, tipo="zarpa", col_pie=None):
    """Pata delantera de cuadrúpedo: hombro ancho, codo hacia atrás, muñeca recta y el pie"""
    f, px = f_del(x, y, g)
    s.parte(color, f)
    pie(s, color, px, g, tipo, col_pie)


def pata_tras(s, color, x, y, g, tipo="zarpa", col_pie=None):
    """Pata trasera: muslo ancho, rodilla hacia delante, corvejón hacia atrás y el pie"""
    f, px = f_tras(x, y, g)
    s.parte(color, f)
    pie(s, color, px, g, tipo, col_pie)


def cuadrupedo(s, color, torso, patas, extra=(), tipo="zarpa", col_pie=None):
    """Tronco y patas cercanas en una sola pieza (sin costuras), y luego los pies. patas: [("del"|"tras", x, y, g)]"""
    formas, pies = list(torso), []
    for clase, x, y, g in patas:
        f, px = {"del": f_del, "tras": f_tras, "rdel": f_rdel, "rtras": f_rtras}[clase](x, y, g)
        formas.append(f); pies.append((px, g, "garra" if clase[0] == "r" else tipo))
    s.parte(color, *formas, *extra)
    for px, g, t in pies:
        pie(s, color, px, g, t, col_pie)


def f_rdel(x, y, g):
    """Pata delantera de reptil o dragón: codo abierto hacia atrás, gruesa, con garras"""
    L = SUELO - 1.2 - y
    return ("t", [(x, y), (x - L * 0.18, y + L * 0.5), (x + 0.3, y + L * 0.8), (x + 0.7, SUELO - 1.2)], [g * 1.9, g * 1.2, g * 0.85, g * 0.9]), x + 0.7


def f_rtras(x, y, g):
    L = SUELO - 1.2 - y
    return ("t", [(x, y), (x + L * 0.22, y + L * 0.42), (x - L * 0.1, y + L * 0.74), (x + 0.2, SUELO - 1.2)], [g * 2.4, g * 1.45, g * 0.85, g * 0.9]), x + 0.2


def pata_reptil(s, color, x, y, g, trasera=False, col_garra="#e9dcc0"):
    """Pata de reptil o dragón: más abierta y gruesa, con garras"""
    L = SUELO - 1.2 - y
    if trasera:
        pts, an = [(x, y), (x + L * 0.22, y + L * 0.42), (x - L * 0.1, y + L * 0.74), (x + 0.2, SUELO - 1.2)], [g * 2.4, g * 1.45, g * 0.85, g * 0.9]
    else:
        pts, an = [(x, y), (x - L * 0.18, y + L * 0.5), (x + 0.3, y + L * 0.8), (x + 0.7, SUELO - 1.2)], [g * 1.9, g * 1.2, g * 0.85, g * 0.9]
    s.parte(color, ("t", pts, an))
    pie(s, color, pts[-1][0], g, "garra", col_garra)


def dedos(s, color, x):
    """Dedos de ave apoyados: uno atrás, dos delante y la uña"""
    s.punto(x - 1, SUELO - 1, color)
    for dx in (1, 2):
        s.punto(x + dx, SUELO - 1, color)
    s.punto(x + 3, SUELO - 1, osc(color, -45))


def pata_ave(s, color, x, y, largo=None):
    """Pata de ave: tarso fino y dedos (tres delante, uno atrás)"""
    s.parte(color, ("t", [(x, y), (x + 0.9, SUELO - 1.6)], [1.5, 1.1]), plano=True)
    for dx in (1.6, 2.6):
        s.punto(x + dx, SUELO - 1, color)
    s.punto(x + 3.2, SUELO - 1, osc(color, -45))
    s.punto(x - 0.2, SUELO - 1, color)


def cabeza_caballo(s, color, x, y, largo=9.0, ojo="#2a2030", oreja=True):
    """Cabeza de caballo inclinada hacia abajo y adelante: (x, y) es la nuca. Frente recta, quijada redonda y hocico que se estrecha"""
    a = largo
    if oreja:
        s.parte(color, ("p", [(x - 0.8, y - 0.6), (x + 0.2, y - 5), (x + 1.6, y - 0.8)]))
        s.punto(x + 0.3, y - 3, osc(color, -40))
    s.parte(color, ("e", x + 1.2, y + 2.2, 3.1, 3), ("t", [(x + 0.4, y), (x + a * 0.55, y + a * 0.36), (x + a, y + a * 0.7)], [3.8, 3.4, 2.8]))
    s.punto(x + a - 0.6, y + a * 0.7 - 0.9, osc(color, -60))
    s.punto(x + a * 0.62, y + a * 0.7 + 0.8, osc(color, -35), 2, 1)
    s.punto(x + 1.6, y + 0.6, ojo, 2, 1)


def cabeza_lobo(s, color, x, y, ojo="#e03a2a", oreja=None):
    """Cabeza de lobo de perfil: cráneo, hocico que se estrecha, mandíbula y orejas"""
    s.parte(oreja or osc(color, -10), ("p", [(x - 2.4, y - 1.5), (x - 1.6, y - 6.5), (x + 0.6, y - 2.4)]), ("p", [(x - 0.2, y - 2.4), (x + 1.2, y - 6.8), (x + 2.4, y - 2)]))
    s.parte(color, ("e", x, y, 4, 3.6), ("t", [(x + 2, y + 0.4), (x + 8.6, y + 1.8)], [4.4, 2.6]))
    s.parte(osc(color, -14), ("t", [(x + 1.2, y + 3), (x + 7, y + 3.4)], [2.4, 1.4]))
    s.punto(x + 8.4, y + 1, "#1c1414", 1.6, 1.4)
    s.punto(x + 6.4, y + 3.4, "#e9dcc0")
    s.ojo(x + 1.4, y - 0.9, ojo)


def cabeza_aguila(s, color, pico, x, y, ojo="#d8a020"):
    """Cabeza de águila: cráneo redondo y pico ganchudo"""
    s.parte(color, ("e", x, y, 4.2, 3.8))
    s.parte(pico, ("p", [(x + 2.6, y - 1.6), (x + 6.2, y - 0.8), (x + 8, y + 0.8), (x + 7.4, y + 2.8), (x + 6.4, y + 1.4), (x + 2.8, y + 1.8)]))
    s.punto(x + 3.2, y + 0.2, osc(pico, -50), 3, 1)
    s.ojo(x + 1.2, y - 1.2, ojo)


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
    """Cabeza de dragón mirando a la derecha: cráneo con ceja, hocico largo que se estrecha, mandíbula y cuernos curvos hacia atrás"""
    s.parte(cuernos, ("t", [(x - 0.6, y - 2.4), (x - 3.6, y - 4.6), (x - 6.2, y - 4.4)], [2.2, 1.6, 0.8]), ("t", [(x + 1, y - 3), (x - 1.4, y - 6.6), (x - 3.4, y - 8.2)], [2.2, 1.5, 0.8]))
    s.parte(color, ("e", x, y, 4.2, 3.6), ("t", [(x + 2, y - 0.6), (x + largo, y + 0.6)], [4.4, 2.8]))
    s.parte(osc(color, -16), ("t", [(x + 0.6, y + 2.6), (x + largo - 1.4, y + 2.8)], [2.6, 1.6]))
    if boca:
        s.parte(boca, ("t", [(x + 2.6, y + 1.8), (x + largo - 1.6, y + 2)], [1.2, 0.9]), plano=True)
    s.punto(x + largo - 1, y - 0.2, "#1c1414")
    s.punto(x + 0.2, y - 2.6, osc(color, -30), 3, 1)
    s.ojo(x + 0.8, y - 1.6, ojo)


def ala_murcielago(s, color, membrana, raiz, punta, caida):
    (rx, ry), (px_, py) = raiz, punta
    s.parte(membrana, ("p", [(rx, ry), (px_, py), (px_ - 4, py + caida * 0.5), (rx - 8, ry + caida), (rx - 4, ry + caida * 0.6)]))
    s.parte(color, ("l", [(rx, ry), (px_, py)], 1.6))
    s.parte(color, ("l", [(px_, py), (px_ - 4, py + caida * 0.5)], 1), plano=True)


def cuerpo_caballo(s, piel, lejos, crin_atras, crin_cuello, cabeza=True, g=2.6, pezuna=None, ojo="#2a2030", largo_cabeza=9.0):
    """Caballo de perfil: cola, patas lejanas, tronco con las patas cercanas, cuello arqueado y cabeza; devuelve la nuca"""
    if crin_atras:
        s.parte(crin_atras, ("t", [(10.5, 24), (6.5, 27), (4.5, 33), (5.5, 39)], [3.6, 4.2, 3.4, 1.6]))
    pata_tras(s, lejos, 12.5, 27, g, "pezuna", pezuna); pata_del(s, lejos, 28, 30, g * 0.92, "pezuna", pezuna)
    cuadrupedo(s, piel, [("e", 29, 27.4, 6.4, 5.8), ("e", 21, 28.4, 8.6, 5.2), ("e", 14.5, 26.6, 6, 5.6)],
               [("tras", 15.5, 27, g), ("del", 31, 30, g * 0.92)], extra=[("t", [(30.5, 27), (33.4, 20), (35.4, 15.4)], [8.4, 5.6, 4])], tipo="pezuna", col_pie=pezuna)
    if crin_cuello:
        s.parte(crin_cuello, ("t", [(28.6, 23.5), (31.4, 17.4), (34.4, 12.2), (36.4, 11.6)], [2.4, 3, 2.6, 1.6]))
    if cabeza:
        cabeza_caballo(s, piel, 35.2, 13.4, largo_cabeza, ojo)
    return (35.2, 13.4)

def lobo(s):        # Lopus: lobo enorme gris oscuro, desgreñado, ojos rojos
    pelo = "#4a4a54"
    lejos = osc(pelo, -16)
    s.parte(osc(pelo, -6), ("t", [(13, 24), (8, 25), (4.5, 30), (4, 36)], [5.4, 4.8, 3.8, 2.2]))          # cola peluda
    pata_tras(s, lejos, 12.5, 27, 2.6); pata_del(s, lejos, 27.5, 30, 2.4)
    cuadrupedo(s, pelo, [("e", 29, 27, 7, 6.6), ("e", 21, 27.6, 8.5, 5.6), ("e", 14.5, 26, 6, 6)], [("tras", 15.5, 27, 2.8), ("del", 31, 30, 2.6)],
               extra=[("t", [(32.5, 24), (36.5, 19.5)], [8, 6.6])])
    s.parte(osc(pelo, 10), ("p", [(23, 22), (26, 19), (28, 21), (30, 16.5), (32, 19.5), (34, 16.5), (36, 21), (36.5, 27), (34, 32), (32, 30.5), (30, 32), (28, 29.5)]))
    for x, y in ((16, 21), (19, 21.5), (22, 21)):
        s.punto(x, y, osc(pelo, 18), 2, 1)
    cabeza_lobo(s, pelo, 38.5, 17.5)


def colmillo_gris(s):   # peludo verde azulado, redondo como un jabalí, con colmillos que casi tocan el suelo
    pelo = "#3f8a78"
    lejos = osc(pelo, -18)
    pata_tras(s, lejos, 12, 36, 2.8); pata_del(s, lejos, 28, 37, 2.8)
    cuadrupedo(s, pelo, [("e", 22, 30, 14.5, 10.5), ("e", 36.5, 29, 7, 6.4)], [("tras", 15, 36, 3), ("del", 31, 37, 3)])
    for x, y in ((12, 21), (17, 19.5), (23, 19), (29, 20)):
        s.parte(osc(pelo, 14), ("p", [(x - 2, y + 2), (x, y - 1.5), (x + 2, y + 2)]), plano=True)
    s.parte(osc(pelo, -12), ("e", 42.4, 31.6, 2.6, 2.3))
    s.punto(43.2, 31, "#1c2a26", 1, 1); s.punto(43.2, 32.4, "#1c2a26", 1, 1)
    s.parte("#ece2c8", ("t", [(36.4, 33.6), (35, 39), (37.4, 43.4), (42, 42.4), (45, 36), (46, 28)], [2.6, 2.4, 2.2, 1.8, 1.4, 0.8]))
    s.parte("#a83a3a", ("t", [(38.4, 33.4), (43.6, 33)], [2.2, 1.6]), plano=True)
    for x in (39.6, 41.6):
        s.punto(x, 32.8, "#f2ead2")
    for x, y in ((37.4, 26.4), (41, 27)):
        s.punto(x - 0.4, y - 0.8, osc(pelo, -30), 2, 1)
        s.ojo(x, y, "#e04a2a", brillo=False)
    for x in (16.4, 32.4):
        s.punto(x + 1.6, SUELO - 1, "#f2ead2"); s.punto(x + 2.6, SUELO - 1, "#f2ead2")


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


def fulguepardo(s):     # como el Zouwu: patas larguísimas negras y segmentadas con garras abiertas, cuerpo con escamas azuladas, melena rojiza enorme, cara azul de león chino y cola de humo rojizo
    piel, escama, melena, cara = "#22263a", "#4e5e80", "#7a3630", "#6a8ab8"
    s.parte("#5a2428", ("t", [(12, 15), (8, 11), (5, 6), (3, 2.4)], [3, 4.6, 4.4, 2]))                               # cola de humo
    s.parte("#8a3a36", ("t", [(9, 12), (6, 7), (4, 3.6)], [1.2, 1.4, 1]), plano=True)
    lejos = osc(piel, -12)
    s.parte(lejos, ("t", [(13, 17), (9.6, 26), (11.6, 36), (10, SUELO - 1.2)], [3.4, 2.4, 1.8, 1.6]),
            ("t", [(29, 20), (30.4, 30), (29.6, 39), (30.6, SUELO - 1.2)], [3, 2.2, 1.8, 1.6]))
    s.parte(piel, ("e", 20, 16.4, 10.6, 5), ("e", 28, 19, 6, 6),
            ("t", [(15, 17), (8.6, 24.6), (12.4, 34.6), (10.6, SUELO - 1.2)], [5.4, 3.4, 2.4, 2]),                    # trasera: muslo alto y corvejón atrás
            ("t", [(31, 21), (33.6, 31), (32.6, 39.6), (34, SUELO - 1.2)], [4, 2.8, 2.2, 2]))                         # delantera, larga
    for x, y in ((11.6, 27), (12, 31), (32.4, 29), (33.2, 33.6), (32.8, 38)):                                         # anillos de las patas
        s.punto(x, y, osc(piel, 22), 2, 1)
    for x0 in (10.6, 34, 10, 30.6):                                                                                    # garras abiertas
        s.punto(x0 - 2, SUELO - 1, "#3a3a44"); s.punto(x0 + 1.4, SUELO - 1, "#3a3a44"); s.punto(x0 + 2.6, SUELO - 1.4, "#8a8a94")
    for x, y in ((18, 13.6), (21.6, 13), (25, 14), (28.4, 15.6), (23.6, 17.6), (27, 19.6), (30.6, 18.6)):              # escamas como plumas
        s.parte(escama, ("p", [(x - 1.8, y - 1), (x + 1.6, y), (x - 0.6, y + 1.8)]), plano=True)
    s.parte(melena, ("p", [(28, 11), (30.4, 7), (32.6, 10), (35, 5.6), (37.6, 9), (40.4, 6.6), (41.6, 11), (44, 13), (42, 16.6),
                           (43.4, 26), (41.4, 25), (41.6, 31), (39, 28.4), (38.4, 35.4), (36, 30.4), (34, 36.6), (32.6, 30.6), (30, 34), (29.6, 28), (26.6, 25.4)]))
    for (x0, y0), (x1, y1), c in (((31, 12), (30.4, 24), "#a8524a"), ((34.6, 9), (33.6, 21), "#a8524a"), ((33, 26), (33.6, 34), "#5a2420"),
                                  ((37, 27), (37.6, 33), "#a8524a"), ((30.6, 26), (30.6, 31.6), "#5a2420"), ((40.4, 24), (40.6, 29.4), "#5a2420"), ((28.4, 14), (28, 22), "#5a2420")):
        s.parte(c, ("l", [(x0, y0), (x1, y1)], 1), plano=True)
    for x, y in ((31.6, 18), (35.6, 25), (29.4, 24)):
        s.punto(x, y, "#4a6aa0", 2, 1)
    s.parte(cara, ("e", 38.6, 18.6, 5, 4.6), ("t", [(41.4, 19.6), (45.6, 21)], [4.4, 3.2]))                            # cara azul de león chino, grande
    s.parte(osc(cara, -26), ("t", [(36, 14.6), (40.6, 14)], [1.6, 1.2]), plano=True)                                    # ceño
    s.parte("#2a1a2a", ("t", [(39.4, 22.6), (45, 23)], [2.2, 1.6]), plano=True)
    for x in (40.2, 42, 43.8):
        s.punto(x, 22.2, "#f2ead2"); s.punto(x + 0.6, 23.6, "#f2ead2")
    s.parte("#d8b04a", ("t", [(36.4, 14), (34.6, 9.6), (36.6, 7)], [1, 0.9, 0.7]), ("t", [(39.4, 13.6), (40, 9.4), (42.4, 7.6)], [1, 0.9, 0.7]), plano=True)   # antenas
    s.parte("#d8b04a", ("t", [(44.6, 21.6), (46.6, 24.4), (46, 28), (44, 30)], [0.9, 0.9, 0.8, 0.6]), plano=True)             # bigote que cuelga
    s.punto(37, 16.6, "#f2c14e", 3, 2); s.punto(38, 16.6, "#1c1414", 1, 2)
    s.punto(45.4, 19.6, "#1c2030")

def guillotina(s):      # la gata gorda de Mewgenics: cuerpo de huevo gris azulado, panza clara, cejas gruñonas y bigote rizado
    piel, panza, negro = "#5e6e78", "#a2a2a4", "#1c1820"
    for x, lado in ((8.6, -1), (39.4, 1)):                                                         # pies que asoman abajo
        s.parte(piel, ("e", x, 43.6, 4.2, 2.6))
        for dx in (-2, 0, 2):
            s.punto(x + dx + lado * 1.4, 45.6, negro)
    s.parte(piel, ("e", 24, 29.6, 19.4, 16), ("e", 24, 15.6, 10.6, 8.4),
            ("p", [(14.6, 12), (15.6, 3.6), (20, 8.6)]), ("p", [(28, 8.6), (32.4, 3.6), (33.4, 12)]))   # cuerpo, cabeza y orejas
    s.parte(panza, ("e", 24, 35, 11, 10.2), plano=True)
    s.parte(panza, ("e", 24, 20, 7.4, 3.8), plano=True)                                            # el hocico claro
    s.parte(negro, ("t", [(14.2, 19.6), (17, 23), (21, 24.6), (24, 24.9), (27, 24.6), (31, 23), (33.8, 19.6)], [1, 1, 1, 1, 1, 1, 1]), plano=True)   # la barbilla
    s.parte(osc(piel, -14), ("p", [(16.4, 10.4), (16.6, 6), (19, 9)]), ("p", [(29, 9), (31.4, 6), (31.6, 10.4)]), plano=True)
    for x0, x1 in ((12.6, 12), (35.4, 36)):                                                        # brazos finos que cuelgan
        s.parte(negro, ("t", [(x0, 21), (x1 - (0.6 if x0 < 24 else -0.6), 28), (x1, 33)], [1, 1, 1]), plano=True)
        lado = 1 if x0 < 24 else -1
        for k in range(3):
            s.punto(x1 + lado * (0.4 + k * 1.1), 33.6 + (k % 2) * 0.6, negro)
    s.parte(negro, ("t", [(16, 12.6), (19.4, 13.4), (21.6, 14.6)], [1.4, 1.4, 1.2]), ("t", [(32, 12.6), (28.6, 13.4), (26.4, 14.6)], [1.4, 1.4, 1.2]), plano=True)
    for x in (19.6, 28.4):                                                                          # ojos negros con brillo
        s.punto(x - 1, 15.4, negro, 3, 2)
        s.punto(x, 15.4, "#ffffff")
    s.parte(negro, ("t", [(18.6, 19.4), (21, 18.4), (23, 19.6), (24, 18.6), (25, 19.6), (27, 18.4), (29.4, 19.4)], [1, 1, 1, 1, 1, 1, 1]), plano=True)
    s.punto(22.6, 21.2, negro, 3, 1)
    s.punto(23, 34.6, negro); s.punto(25, 34.6, negro); s.punto(24, 35.6, negro); s.punto(23, 36.6, negro); s.punto(25, 36.6, negro)


def kirin(s):           # ciervo dragón dorado y crema, de patas finas, melena que fluye y astas
    piel = "#ecdcb0"
    s.parte("#e8c060", ("t", [(10.5, 24), (6, 25), (3, 22), (2.5, 18)], [2.6, 3.6, 3, 1.6]))
    cuerpo_caballo(s, piel, osc(piel, -24), None, None, cabeza=False, g=2.1, pezuna="#8a6a2a")
    s.parte("#e8c060", ("p", [(28.6, 22), (30.8, 15), (33.4, 10.6), (34.8, 12.6), (33.6, 18), (32, 24), (30.4, 27.4)]))
    for x, y in ((18, 25), (22, 24.6), (26, 25)):
        s.punto(x, y, "#d8b060", 2, 1)
    cabeza_caballo(s, piel, 35.2, 13.4, 7.4, "#4a8ad8", oreja=False)
    s.parte("#c8963a", ("t", [(35, 11.4), (32.6, 7.6), (29.6, 6.4)], [1.3, 1, 0.8]), ("t", [(32.4, 8), (31.8, 4.4)], [0.9, 0.7]), plano=True)
    s.parte("#e0b050", ("t", [(36.4, 11.2), (37.2, 6.4), (35.6, 2.6)], [1.3, 1, 0.8]), ("t", [(37, 7.6), (39.8, 5.6)], [0.9, 0.7]), plano=True)
    s.parte(piel, ("p", [(33.4, 12.4), (31, 11), (33.8, 10.4)]))


def unicornio(s):       # caballo blanco con crin y cola doradas y un cuerno en espiral
    piel = "#f6f2f6"
    cuerpo_caballo(s, piel, osc(piel, -26), "#f0c878", "#f0c878", pezuna="#b8a070", ojo="#4a6ad8")
    s.parte("#f2ead8", ("t", [(37.4, 11.4), (41.4, 3)], [2.2, 0.7]))
    for t in (0.25, 0.5, 0.75):
        s.punto(37.4 + 4 * t, 11.4 - 8.4 * t, "#c8b898")


def manticora(s):       # león rojo con melena naranja, alas de dragón moradas, cuernos y cola de escorpión
    rojo = "#b83a2e"
    ala_dragon(s, "#3a1a4a", "#5a2a7a", (18, 22), (6, 5), 10)
    s.parte("#8a2a2a", ("t", [(11, 25), (6.5, 22), (4.5, 15.5), (6.6, 10), (10.6, 8)], [3, 2.8, 2.6, 2.4, 2]))
    for x, y in ((6, 20.5), (4.8, 15.5), (6.8, 11)):
        s.punto(x, y, "#5a1a1a", 2, 1)
    s.parte("#2a2030", ("p", [(10, 6.6), (14.4, 6.2), (11.6, 10)]))
    pata_tras(s, osc(rojo, -24), 12, 27, 2.8); pata_del(s, osc(rojo, -24), 28.5, 30, 2.6)
    cuadrupedo(s, rojo, [("e", 21, 27.6, 9, 5.6), ("e", 14.5, 26, 6, 6)], [("tras", 15, 27, 3), ("del", 31.5, 30, 2.8)])
    s.parte("#d86a2a", ("p", [(27, 22), (28.6, 16), (31, 18), (33, 14.4), (35, 17.4), (37.4, 15.6), (39, 20), (40.2, 25.6), (38.6, 30), (35, 31.6), (31, 31), (28, 28)]))
    s.parte("#c84a3a", ("e", 37.8, 22.6, 4, 3.8), ("t", [(39.4, 23.6), (43.4, 25)], [3.8, 2.8]))
    s.punto(43.2, 24.2, "#2a1414", 1, 1); s.punto(40.6, 26.2, "#6a1a1a", 2, 1)
    s.parte("#e9dcc0", ("t", [(35.6, 19), (34.2, 14.6), (31.6, 12.6)], [1.8, 1.3, 0.8]), ("t", [(38.6, 19), (39, 14.4), (41.4, 12.4)], [1.8, 1.3, 0.8]))
    s.ojo(38.4, 21.6, "#f2c14e")
    ala_dragon(s, "#3a1a4a", "#7a4a9a", (23, 22), (15, 3), 9)


def behemoth(s):        # kaiju de piedra: bípedo inclinado hacia delante, cola gruesa, cuerno de rinoceronte, boca y pecho encendidos
    P, L, D = "#b0a89c", "#c8c0b2", "#8a8276"
    lejos = osc(P, -30)
    s.parte(P, ("t", [(15, 31), (9, 37), (4, 42), (1.6, 45)], [8, 6, 3.6, 1.6]))                                     # cola
    s.parte(lejos, ("t", [(21, 30), (25.4, 36), (22, 41.4), (23.4, SUELO - 1.2)], [6.4, 4.6, 3.4, 3.6]), ("t", [(29, 21), (32.4, 25), (35, 27.4)], [3.4, 2.8, 2.4]))
    pie(s, lejos, 23.4, 3.6, "garra")
    s.parte(P, ("e", 22.6, 25, 8.4, 9.6), ("t", [(17, 30), (21.6, 36.4), (17.6, 41.4), (19.6, SUELO - 1.2)], [8, 5.6, 3.8, 4.2]),
            ("t", [(27, 19), (32, 16)], [8, 6.6]))
    pie(s, P, 19.6, 4.2, "garra")
    s.parte(L, ("e", 26, 28, 4.6, 6.6), plano=True)
    s.parte("#f2843a", ("l", [(25, 25), (27, 28), (25.6, 31)], 1), plano=True)                                         # grieta encendida del pecho
    for x, y in ((14, 21), (17, 17), (21, 15), (25, 14.6), (29, 13)):                                                   # placas de roca del lomo
        s.parte(L, ("p", [(x - 2.4, y + 1.6), (x - 0.6, y - 2.4), (x + 1.8, y + 1.2)]))
    for x, y in ((18, 24), (21, 29), (15, 28), (23, 20), (19, 34), (20, 39)):
        s.punto(x, y, D, 2, 1)
    s.parte(P, ("e", 35, 14.4, 5, 4.4), ("t", [(37, 13.4), (44.4, 13.6)], [5.4, 3.6]))                                  # cabeza y hocico
    s.parte(osc(P, -12), ("t", [(35.4, 18.6), (42.4, 20.8)], [3, 2]))                                                    # mandíbula abierta
    s.parte("#f2843a", ("p", [(36.6, 16.4), (44, 15.6), (42.6, 19.4), (36.6, 18.6)]), plano=True)
    s.parte("#ffd27a", ("p", [(37.6, 17), (41.6, 16.6), (40.6, 18.2)]), plano=True)
    for x in (39, 41, 43):
        s.punto(x, 15.6, "#f2ead2")
    s.parte("#e8dfcf", ("t", [(41.6, 12), (43.4, 7.4), (42.6, 3.6)], [2.8, 1.8, 0.6]), ("t", [(38.4, 11), (38.8, 8.6)], [1.6, 0.6]))
    s.punto(34.4, 12.6, "#f2843a", 2, 1)
    s.parte(P, ("t", [(29.6, 21.6), (33.6, 25.6), (37, 27)], [4, 3.2, 2.8]))                                             # brazo cercano, con garras hacia delante
    for dy in (-1, 0.4, 1.8):
        s.punto(38.2, 27 + dy, "#e8dfcf")


def kelpie(s):          # caballo de agua verde oscuro, crin y cola de algas que gotean
    piel = "#9ccaa8"
    cuerpo_caballo(s, piel, osc(piel, -30), "#4a7a4a", "#3a6a44", pezuna="#5a8a6a", ojo="#1c3a2a")
    for (x0, y0), (x1, y1) in (((30, 19), (27, 24)), ((32.5, 15.5), (29.5, 20.5)), ((7, 30), (6, 36))):
        s.parte("#6aa84a", ("t", [(x0, y0), (x1, y1)], [1.2, 0.8]), plano=True)
    for x, y in ((24, 34.5), (18, 34), (30, 35)):
        s.punto(x, y, "#a8e0e0", 1, 2)


# ================================================================ AVIARIO
def cuervo(s):          # cuervo negro azulado con un ojo en el pico
    pata_ave(s, "#c9a14a", 18.4, 37)
    s.parte("#1e2436", ("p", [(9, 30), (2, 40), (11, 36)]))
    s.parte("#262c44", ("e", 20, 30.6, 10.6, 8.6))
    s.parte("#323a5a", ("p", [(13, 26), (27, 26), (25, 36), (9, 36)]))
    for x in (14, 18, 22):
        s.punto(x, 33, "#202640", 3, 1)
    pata_ave(s, "#d8b05a", 22.6, 37.4)
    s.parte("#262c44", ("t", [(25, 27), (28.6, 22)], [7, 6]), ("e", 30, 20, 6.6, 6.2))
    s.parte("#3a3a42", ("p", [(35, 18), (45, 21), (36, 24)]))
    s.parte("#f2ead2", ("e", 44, 22, 3.4, 3.4), plano=True); s.punto(44, 21, "#6a4a2a", 2, 2); s.punto(44, 25, "#a8434f", 1, 3)
    s.ojo(31, 18, "#e8e0f0")


def halcon(s):          # halcón verde oscuro con vetas claras
    pata_ave(s, "#c99a3a", 19, 37)
    s.parte("#1f4a44", ("p", [(10, 32), (3, 44), (12, 40)]))
    s.parte("#2a5a52", ("e", 21, 30.6, 9.6, 8.6))
    s.parte("#e9e4d8", ("e", 24.4, 33, 4.6, 5.6), plano=True)
    for y in (31, 33.6, 36):
        s.punto(23.4, y, "#8a8a7a", 2, 1)
    s.parte("#1a3a36", ("p", [(14, 24), (28, 25), (24, 38), (8, 36)]))
    for k, y in enumerate((27.4, 30.6, 33.8)):
        s.parte("#d8d4bc", ("l", [(12.6 - k * 1.2, y + 1), (25.6 - k * 0.6, y - 0.4)], 1), plano=True)
    pata_ave(s, "#d8a84a", 23, 37.6)
    s.parte("#2a5a52", ("e", 30, 20.6, 6, 6), ("t", [(26, 26), (28.6, 22.4)], [6, 5]))
    s.parte("#d4a24a", ("p", [(34.6, 19), (40, 20.4), (38.6, 22.6), (35.2, 22.6)]))
    s.punto(37, 21, "#6a4a1a", 2, 1)
    s.ojo(31, 18.6, "#f2c14e")


def aeromanta(s):       # manta voladora: espalda azul negra, panza blanca, cara encapuchada con colmillos y cola de espinas
    s.parte("#20283a", ("p", [(4, 24), (16, 14), (34, 18), (46, 24), (34, 30), (16, 30)]))
    s.parte("#e8ecf0", ("p", [(10, 26), (34, 25), (40, 27), (24, 31)]), plano=True)
    s.parte("#2a3044", ("e", 38, 22, 5, 4))
    s.parte("#e8ecf0", ("p", [(39, 25), (40, 29), (41, 25)]), plano=True)
    s.parte("#20283a", ("l", [(6, 26), (2, 32), (6, 38), (3, 44)], 1.4))
    for y in (32, 36, 40):
        s.punto(4, y, "#8a90a0", 2, 1)
    s.ojo(39, 21, "#d83a2a")


def pegaso(s):          # caballo blanco con alas de plumas blancas y crin azulada
    piel = "#f6f6fb"
    ala_plumas(s, "#e4e8f2", "#c8d0e4", (22, 22), (9, 2), 8)
    cuerpo_caballo(s, piel, osc(piel, -26), "#a8c8f0", "#a8c8f0", pezuna="#a8a0b8", ojo="#2a3a6a")
    ala_plumas(s, "#ffffff", "#d4dcec", (25.5, 22.5), (16, 3.5), 8)


def hipogrifo(s):       # delante águila gris oscura (cabeza y garras), detrás caballo oscuro; alas plegadas
    piel, plumaje = "#4a4a54", "#5a5a64"
    s.parte(osc(piel, -6), ("t", [(10.5, 24), (6.5, 27), (5, 33), (6, 38)], [3, 3.6, 3, 1.4]))
    pata_tras(s, osc(piel, -18), 12.5, 27, 2.6, "pezuna", "#1e1e24")
    s.parte("#a8862e", ("t", [(28.4, 30), (28, 36), (28.6, SUELO - 1.4)], [3, 1.8, 1.4]))
    dedos(s, "#a8862e", 28.2)
    cuadrupedo(s, piel, [("e", 21, 28.4, 8.6, 5.2), ("e", 14.5, 26.6, 6, 5.6)], [("tras", 15.5, 27, 2.6)], tipo="pezuna", col_pie="#1e1e24")
    s.parte(plumaje, ("e", 29.5, 26.8, 6.6, 6.2), ("t", [(31.5, 25), (34, 19)], [7, 5.6]))
    s.parte("#c9a14a", ("t", [(31.8, 30.5), (31.4, 36), (32.2, SUELO - 1.4)], [3.4, 2, 1.6]))
    dedos(s, "#c9a14a", 31.6)
    s.parte(osc(plumaje, -16), ("p", [(17, 22), (24, 19.5), (31, 21), (30, 28), (24, 30), (16, 28.5), (12, 30)]))
    for i in range(4):
        s.punto(15 + i * 4, 27 + (i % 2), osc(plumaje, 8), 3, 1)
    cabeza_aguila(s, plumaje, "#d8b04a", 35.6, 16.4, "#f2c14e")


def grifo(s):           # delante águila blanca (cabeza, pecho y garras amarillas), detrás león leonado; alas grandes
    leon, pluma = "#c89a62", "#f2eee6"
    ala_plumas(s, "#c8a878", "#a88858", (20, 20), (6, 2), 10)
    s.parte(leon, ("t", [(9.5, 25), (5.5, 28), (3.6, 34), (3.6, 38)], [2.2, 1.8, 1.4, 1]))
    s.parte("#7a5a2e", ("e", 3.6, 39.6, 1.8, 2.2))
    pata_tras(s, osc(leon, -22), 11.5, 27, 2.6)
    s.parte("#b8902e", ("t", [(28, 32), (27.8, 37.6), (28.4, SUELO - 1.4)], [1.9, 1.3, 1.1]))
    dedos(s, "#b8902e", 27.8)
    cuadrupedo(s, leon, [("e", 21, 28, 8.5, 5.4), ("e", 14, 26.6, 6, 5.6)], [("tras", 14.5, 27, 2.8)])
    s.parte(pluma, ("e", 30, 26.4, 6.6, 6.6), ("t", [(31.5, 24), (34, 18)], [7.4, 6]), ("t", [(31, 30), (31.4, 34.5)], [4.6, 3.4]))
    for x, y in ((27, 30), (30, 31), (33, 30)):
        s.punto(x, y, "#d8d0c0", 2, 1)
    s.parte("#e8b84a", ("t", [(31.4, 34), (31.2, 39), (32, SUELO - 1.4)], [1.9, 1.3, 1.1]))
    dedos(s, "#e8b84a", 31.4)
    cabeza_aguila(s, pluma, "#e8b84a", 35.4, 15.4)
    ala_plumas(s, "#e4d8c0", "#c8b898", (24, 21), (14, 1), 9)


def guiverno(s):        # guiverno rojo: dos patas, grandes alas de murciélago, cola larga, cuernos
    rojo = "#b8382a"
    ala_dragon(s, "#5a1a14", "#7a2420", (22, 20), (5, 3), 14)
    s.parte(rojo, ("t", [(15, 31), (9, 33), (4.5, 37), (5, 42), (9, 43.6)], [4.6, 3.6, 2.8, 2, 1.2]))
    pata_reptil(s, osc(rojo, -24), 19.5, 31, 2.2, trasera=True)
    s.parte(rojo, ("e", 22.5, 28, 7.6, 7.2), ("t", [(26.5, 24.5), (30.6, 17.6), (34.6, 13.6)], [6.4, 4.4, 3.8]))
    s.parte("#e8a060", ("e", 25, 31, 4.6, 4.4), ("t", [(28.4, 25), (31.6, 19.4)], [2.6, 2]), plano=True)
    pata_reptil(s, rojo, 23, 31.5, 2.4, trasera=True)
    cabeza_dragon(s, 36.4, 12.6, rojo, 9, "#3a1a14")
    ala_dragon(s, "#5a1a14", "#a83a2a", (25, 21), (14, 1), 12)


def zraith(s):          # el águila de la tormenta: negra azulada, alas abiertas con rayos
    oscuro = "#1e2a44"
    ala_plumas(s, "#243252", "#3a4a72", (22, 22), (2, 4), 11)
    pata_ave(s, "#b8902e", 21, 38)
    s.parte(oscuro, ("p", [(12, 32), (4, 44), (16, 40)]))
    s.parte(oscuro, ("e", 23, 30, 10.6, 9.6))
    s.parte(osc(oscuro, 14), ("e", 26, 33, 5, 5.4), plano=True)
    pata_ave(s, "#c9a14a", 25.6, 38.6)
    s.parte("#2e3c62", ("t", [(28, 25), (31, 21)], [7.4, 6.4]), ("e", 33, 19, 6.6, 6.2))
    s.parte("#e8b84a", ("p", [(37.6, 17), (46, 19.4), (45, 22.4), (43.4, 21), (38.6, 22.6)]))
    s.parte("#3a4a72", ("p", [(28.4, 15.4), (26, 9.6), (29.6, 12.6), (29.6, 7.4), (32.4, 12), (33.6, 7.6), (35, 13), (32, 15)]))
    ala_plumas(s, "#2a3a62", "#4a5a8a", (26, 22), (14, 0), 10)
    s.parte("#f2f0a0", ("l", [(8, 10), (11, 15), (8, 18), (12, 24)], 1), plano=True)
    s.parte("#f2f0a0", ("l", [(30, 4), (28, 8), (31, 10)], 1), plano=True)
    s.ojo(34, 17, "#f2f0a0")


def fenix(s):           # pájaro de fuego naranja y rojo, cola de llamas
    s.parte("#d8461a", ("p", [(14, 30), (2, 44), (8, 38), (4, 46), (14, 38), (12, 46), (20, 36)]))
    ala_plumas(s, "#e86a1a", "#f2c14e", (22, 22), (4, 2), 11)
    pata_ave(s, "#b88a2a", 21, 36.6)
    s.parte("#f28a2a", ("e", 23, 29, 8.6, 8.6))
    s.parte("#ffd27a", ("e", 25, 31, 5, 5), plano=True)
    pata_ave(s, "#d8a83a", 25.6, 37)
    s.parte("#f28a2a", ("t", [(27, 24), (30, 19.4)], [6.4, 5.4]), ("e", 32, 18, 5.6, 5.2))
    s.parte("#f2c14e", ("p", [(36, 16.6), (43, 18.6), (37, 21)]))
    s.parte("#f2c14e", ("p", [(29.6, 13.6), (27, 6), (31.6, 11.4), (33.6, 4.6), (34, 13)]), plano=True)
    ala_plumas(s, "#f28a2a", "#ffd27a", (25, 22), (14, 1), 9)
    s.ojo(33, 16.6, "#fff6a0")


# ================================================================ CUBIL
def cocatriz(s):        # gallo amarillo anaranjado con cresta roja, barbas y cola de serpiente verde
    s.parte("#3f7a3a", ("t", [(13, 30), (8, 30), (4.4, 34), (4.6, 39), (8, 41)], [3.4, 2.8, 2.2, 1.6, 1]))
    s.punto(7.4, 40.4, "#f2c14e")
    pata_ave(s, "#b88a2a", 19.6, 36)
    s.parte("#e8a83a", ("e", 21, 29, 9.6, 8.6))
    s.parte("#c87a2a", ("p", [(14, 26), (25, 25), (23, 35), (11, 33)]))
    for y in (28, 30.6):
        s.parte("#a8601e", ("l", [(14, y), (22.4, y - 0.6)], 1), plano=True)
    pata_ave(s, "#d8a83a", 23.6, 36.4)
    s.parte("#e8a83a", ("t", [(27, 25), (30.4, 19.4)], [6.6, 5.4]), ("e", 31.6, 18.4, 5, 4.6))
    s.parte("#d83a2a", ("p", [(28.6, 14.4), (29.6, 9.6), (31.4, 13), (33, 9), (34.4, 12.6), (35.6, 10.6), (35.6, 15.4)]), plano=True)
    s.parte("#f2c14e", ("p", [(35.6, 17.4), (41.6, 19), (35.6, 21)]))
    s.parte("#d83a2a", ("e", 36, 23, 1.6, 2.4), plano=True)
    s.ojo(32.6, 17, "#1c1414", brillo=False)


def basilisco(s):       # serpiente azul con manchas y gola morada, cabeza alzada con la boca abierta
    azul = "#3a4ab8"
    s.parte(azul, ("t", [(3, 43), (9, 45), (17, 43.6), (24, 44.6), (31, 42.6), (33.6, 36), (31.6, 28.6), (33.4, 21), (33.6, 17)], [1.4, 3.4, 4.4, 4.6, 4.8, 4.6, 4.2, 3.8, 3.6]))
    s.parte("#6a7ae0", ("t", [(32.6, 40), (31.4, 34), (32.4, 25)], [1.6, 1.6, 1.4]), plano=True)
    for x, y in ((9, 44), (15, 43), (21, 44), (27, 44), (33, 37), (31.4, 30), (33, 23)):
        s.punto(x, y, "#1e2470", 2, 1)
    s.parte("#7a4ac8", ("p", [(28.4, 15), (25, 7.6), (30.6, 12.4), (32, 5.4), (34, 12.4), (36.6, 8.6), (36.4, 16.4)]))
    s.parte(azul, ("e", 35, 14.4, 5, 4.2), ("t", [(37.6, 12.6), (45.6, 12)], [3.4, 2]), ("t", [(37.2, 17), (44.6, 18.6)], [2.4, 1.6]))
    s.parte("#d84a6a", ("p", [(39, 14.6), (45, 13.6), (44.6, 17.4), (39, 16.4)]), plano=True)
    s.punto(43, 14, "#f2ead2"); s.punto(43, 17, "#f2ead2")
    s.ojo(35.4, 12.4, "#f2c14e")


def dragarto(s):        # lagarto dorado lleno de púas, cuerpo pegado al suelo y mandíbulas enormes
    oro = "#d8a83a"
    s.parte(oro, ("t", [(11, 37), (6, 39), (3, 42), (2, 45)], [3.4, 2.6, 1.8, 1]))
    for x, xt in ((13, 12), (27, 26)):
        s.parte(osc(oro, -26), ("t", [(x, 38), (x - 2.4, 41.6), (x - 1.6, SUELO - 1)], [2.6, 2, 1.8]))
    s.parte(oro, ("e", 21, 36.6, 11, 4.8))
    for x in (12, 16, 20, 24, 28):
        s.parte("#7a5a1a", ("p", [(x - 1.6, 33), (x + 0.4, 27.4), (x + 1.8, 33)]))
    s.parte(oro, ("t", [(15.4, 38), (17.6, 41.6), (16.6, SUELO - 1)], [3, 2.2, 2]), ("t", [(29, 38), (31, 41.6), (30.4, SUELO - 1)], [3, 2.2, 2]))
    for x in (16.6, 30.4):
        s.punto(x + 1, SUELO - 1, "#f2ead2"); s.punto(x + 2, SUELO - 1, "#f2ead2")
    s.parte(oro, ("e", 33, 33.6, 4.6, 3.8), ("p", [(33, 30.6), (46, 27.6), (46, 31), (35, 34)]), ("p", [(33.6, 35.6), (46, 34.4), (44.6, 38.4), (33.6, 38.4)]))
    s.parte("#c84a4a", ("p", [(35.4, 33.2), (45, 31.4), (45, 34.4), (35.4, 35.2)]), plano=True)
    for x in (37, 39.6, 42.2):
        s.punto(x, 31.6, "#f2ead2", 1, 2); s.punto(x + 1.2, 34.2, "#f2ead2", 1, 2)
    s.ojo(33.4, 31, "#3ad8a8")


def protodraco(s):      # dragoncito rojo con cresta oscura, púas verde azuladas y alas pequeñas
    rojo = "#c8402e"
    ala_dragon(s, "#5a1a14", "#7a2a22", (21, 27), (12, 13), 8, 2)
    s.parte(rojo, ("t", [(13, 34), (8, 35), (4, 38), (2.6, 42)], [3.6, 2.8, 2, 1.2]))
    pata_reptil(s, osc(rojo, -24), 15, 35, 1.8, trasera=True); pata_reptil(s, osc(rojo, -24), 26, 36, 1.7)
    cuadrupedo(s, rojo, [("e", 21, 33, 8.4, 5), ("e", 26.6, 32.6, 4, 4.4)], [("rtras", 17.5, 35, 2), ("rdel", 28, 36, 1.9)],
               extra=[("t", [(27.6, 31), (31, 26)], [4.6, 3.6])])
    s.parte("#e89a6a", ("e", 23, 35.6, 4.6, 2.4), plano=True)
    for x in (16, 19.5, 23):
        s.parte("#3a8a9a", ("p", [(x - 1.4, 29), (x, 25.6), (x + 1.4, 29)]))
    cabeza_dragon(s, 33, 24, rojo, 8, "#2a3a4a")
    ala_dragon(s, "#5a1a14", "#3a8a9a", (24, 28), (18, 14), 7, 2)


def draco(s):           # dragón sin alas, pesado y blindado: escamas negras con grietas rojas y púas en el lomo
    negro = "#3e3639"
    s.parte(negro, ("t", [(12, 29), (7, 32), (3.4, 37), (2.4, 43)], [6.4, 4.8, 3.2, 1.6]))
    pata_reptil(s, osc(negro, -14), 13.5, 30, 2.8, trasera=True); pata_reptil(s, osc(negro, -14), 29, 31, 2.6)
    cuadrupedo(s, negro, [("e", 22, 28, 12, 7.4), ("e", 31, 28.4, 5.6, 6)], [("rtras", 16.5, 30, 3), ("rdel", 32, 31, 2.8)],
               extra=[("t", [(33, 26), (37, 22)], [7.4, 6])])
    for x in (12, 17.5, 23, 28.5, 33.5):
        s.parte("#5a4a50", ("p", [(x - 2.4, 22 + (1 if x > 30 else 0)), (x, 15.6), (x + 2.4, 22 + (1 if x > 30 else 0))]))
    for x, y in ((15, 30), (20.6, 27), (26, 31), (31, 28)):
        s.punto(x, y, "#e04a2a", 3, 1)
    cabeza_dragon(s, 39, 20, negro, 9, "#6a5a60", "#ff6a2a", "#e04a2a")


def dragon_magma(s):    # dragón de magma sin alas («incapaz de volar»): pesado, pardo oscuro, con púas de hueso en el lomo y fuego en la boca
    pardo = "#5a3e2c"
    s.parte(pardo, ("t", [(10, 33), (5, 36), (2.4, 41), (2, 45)], [6, 4.4, 2.8, 1.2]))
    pata_reptil(s, osc(pardo, -16), 13, 33, 2.8, trasera=True); pata_reptil(s, osc(pardo, -16), 27, 34, 2.8)
    cuadrupedo(s, pardo, [("e", 20, 29, 12, 9), ("e", 29, 29, 6.6, 7.6)], [("rtras", 16, 33, 3.2), ("rdel", 30, 34, 3)],
               extra=[("t", [(32, 27), (35, 26)], [9, 8])])
    for x, y, h in ((11, 21.6, 5), (16, 19.4, 6.6), (21.4, 19, 7), (26.6, 20.4, 6)):
        s.parte("#c8b8a0", ("t", [(x, y + 1), (x - 1.4, y - h * 0.6), (x - 3.4, y - h)], [2.4, 1.6, 0.8]))
    for x, y in ((15, 27), (21, 25), (26, 30), (18, 33)):
        s.punto(x, y, osc(pardo, 18), 2, 1)
    s.parte(pardo, ("e", 37.4, 26.4, 6.4, 5.6))
    s.parte("#f28a2a", ("p", [(36.4, 28.4), (46, 26.4), (46.6, 33.6), (37, 32)]), plano=True)
    s.parte("#ffd27a", ("p", [(38, 29.4), (45, 28.6), (44.6, 31.6), (38.4, 31)]), plano=True)
    for x in (38.4, 40.6, 42.8):
        s.punto(x, 27.8, "#f2ead2", 1, 2); s.punto(x + 1, 32.2, "#f2ead2", 1, 1)
    s.parte("#c8b8a0", ("t", [(34.6, 21.6), (32.6, 17.6), (29.6, 16.6)], [2, 1.4, 0.7]))
    s.parte("#f28a2a", ("t", [(42, 34), (41.6, 38), (42.6, 42.4)], [2, 1.6, 1]), plano=True)
    s.ojo(38.4, 24, "#ffd27a")


def dragon_dorado(s):   # dragón dorado de cuello largo y alas doradas
    oro = "#d8a840"
    ala_dragon(s, "#8a6a2a", "#b88a34", (20, 22), (4, 3), 13)
    s.parte(oro, ("t", [(11, 33), (6, 36), (3, 41), (4, 45)], [4.4, 3.4, 2.4, 1.2]))
    pata_reptil(s, osc(oro, -26), 13.5, 33, 2.3, trasera=True); pata_reptil(s, osc(oro, -26), 26.5, 34, 2.2)
    cuadrupedo(s, oro, [("e", 20.5, 31, 10, 6.6), ("e", 27.5, 31, 4.8, 5.4)], [("rtras", 16, 33, 2.5), ("rdel", 29, 34, 2.4)],
               extra=[("t", [(28.6, 28), (32, 20.6), (34.4, 13.6)], [5.6, 4.2, 3.6])])
    s.parte("#f2d488", ("e", 24, 34, 5.6, 3.4), ("t", [(30.2, 27), (33.2, 19.4)], [2, 1.6]), plano=True)
    cabeza_dragon(s, 36.6, 11.4, oro, 9, "#8a6a2a", "#3a2a1a")
    s.parte("#e8c060", ("t", [(43.6, 14.4), (45.6, 18), (44.4, 21.6)], [0.9, 0.8, 0.6]), ("t", [(41.6, 14.6), (42, 19), (40.4, 22)], [0.9, 0.8, 0.6]), plano=True)
    ala_dragon(s, "#8a6a2a", "#e0b850", (24, 23), (14, 1), 11)


def dragon_ancestral(s):    # dragón enorme gris oscuro con alas inmensas y ojos claros
    gris = "#4a484e"
    ala_dragon(s, "#1e1c22", "#2e2c32", (20, 20), (1, 1), 16, 4)
    s.parte(gris, ("t", [(11, 30), (6, 33.6), (3, 39), (2.4, 45)], [6, 4.6, 3, 1.4]))
    pata_reptil(s, osc(gris, -16), 13, 30, 2.8, trasera=True); pata_reptil(s, osc(gris, -16), 28.5, 31, 2.6)
    cuadrupedo(s, gris, [("e", 22, 28.4, 12.4, 8), ("e", 31, 28, 5.8, 6.4)], [("rtras", 16, 30, 3.1), ("rdel", 32, 31, 2.9)],
               extra=[("t", [(32.4, 25), (35.4, 17.6)], [7.6, 5.6])])
    s.parte(osc(gris, 14), ("e", 26, 32, 7, 3.6), plano=True)
    cabeza_dragon(s, 37.6, 15, gris, 10, "#1e1c22", "#e8f0ff")
    ala_dragon(s, "#1e1c22", "#57555c", (24, 21), (12, 0), 13, 4)


# ================================================================ CÁMARA DE HIELO
def gelifante(s):       # Gammoth: pelaje azul marino con flecos rojos, joroba alta, delante enorme con placas de hueso, patas traseras con nieve y trompa larga
    pelo, rojo, hueso, nieve = "#2c2e4c", "#a8282a", "#d8c48e", "#b4c2d0"
    trompa = osc(pelo, 16)
    s.parte(pelo, ("t", [(6, 25.6), (3.4, 28), (2.6, 31.6)], [3, 2.4, 1.4])); s.punto(2, 31.6, rojo, 2, 2)
    s.parte(osc(pelo, -12), ("t", [(9, 29), (9.4, 36.6)], [5, 4.4]))                                                  # trasera lejana: pelo arriba, nieve abajo
    s.parte(osc(nieve, -40), ("t", [(9.4, 36), (9, SUELO - 1.4)], [4.8, 5.2]), ("e", 9.2, 43.8, 3, 2.2))
    s.parte(osc(pelo, -12), ("t", [(24.4, 27), (25.8, 35), (25.2, SUELO - 1.2)], [7.6, 6, 6.2]))                        # delantera lejana
    s.parte(pelo, ("e", 11, 27.6, 6.4, 6.2), ("e", 17, 24.4, 8.6, 8.6), ("e", 24, 20.4, 8.4, 9.6),                      # lomo que sube hasta la joroba
            ("t", [(12.4, 30), (13, 36.6)], [5.6, 4.8]), ("t", [(27, 26.4), (29, 34.6), (28.4, SUELO - 1.2)], [8.6, 7, 7.2]))
    s.parte(rojo, ("p", [(5, 30), (7, 34.6), (9, 31.6), (11, 35.4), (13.4, 32), (16, 36), (18.4, 32.6), (21, 36.4), (23.4, 33), (25, 30), (16, 29.6)]))
    s.parte(osc(pelo, 8), ("p", [(5.6, 29), (7.6, 33), (9.4, 30), (11.6, 33.6), (13.6, 30.6), (16, 34.2), (18.6, 31), (21.4, 34.4), (23.6, 31.4), (24.6, 28.6), (14, 27.6)]))
    s.parte(nieve, ("t", [(13, 36), (12.6, SUELO - 1.4)], [5.4, 5.6]), ("e", 12.8, 43.6, 3.6, 2.4), ("e", 11.2, 37.4, 2.6, 1.8), ("e", 14.4, 40, 2.2, 2))
    for x, y in ((11.4, 37), (13.6, 39.6), (12, 42.6)):
        s.punto(x, y, "#f2f6fa", 2, 1)
    s.parte(hueso, ("p", [(26.4, 30.6), (31, 29.8), (32.6, 33.6), (31.4, 37), (26.6, 37.6)]))                           # placas de hueso del antebrazo
    s.parte(osc(hueso, -32), ("l", [(27, 33.8), (32, 33.4)], 1), plano=True)
    for x in (25.6, 27.6, 29.6, 31.6):
        s.punto(x, SUELO - 1, "#ece2c8")
    s.parte(pelo, ("e", 32.4, 24.6, 5.6, 5.4))                                                                        # cabeza, más baja que la joroba
    s.parte(hueso, ("p", [(17, 13.6), (20.4, 10.4), (23.6, 11.6), (26.4, 10), (30, 12.4), (33.6, 14.6), (36.4, 18), (37, 21.6), (33.4, 20), (28.6, 17), (22, 16), (17.6, 17)]))
    s.parte(osc(hueso, -28), ("l", [(21, 14), (31, 16.6)], 1), ("l", [(30, 18), (35, 20)], 1), plano=True)
    s.parte("#d87a8a", ("e", 34.6, 30.2, 2.2, 1.6), plano=True)
    s.parte("#f0e6cc", ("t", [(33.6, 29), (35.6, 34.6), (39.4, 37.6), (43.6, 36)], [2.8, 2.4, 1.8, 0.9]))              # colmillo
    s.parte(trompa, ("t", [(36, 25.6), (39.4, 30), (41, 35.6), (40.4, 40.6), (42.6, 44), (45, 42.6)], [5.2, 4.4, 3.8, 3.2, 2.6, 2]))  # trompa
    s.parte(rojo, ("t", [(41, 41.6), (42.6, 44), (45, 42.6)], [3, 2.6, 2]))
    for y in (29.6, 33.4, 37.2):
        s.punto(39.8 + (y - 29.6) * 0.12, y, osc(trompa, -22), 3, 1)
    for x, y in ((14, 18.6), (19, 17.6), (12, 23), (29, 23.6)):
        s.punto(x, y, rojo, 1, 2)
    s.ojo(33.4, 22.6, "#f2c14e")


def kobold(s):          # bípedo rojizo con cara de toro, cuernos, correas de cuero y cola
    rojo = "#9a4a3a"
    lejos = osc(rojo, -22)
    s.parte(lejos, ("t", [(16, 34), (12, 38), (10, 43)], [3, 2.2, 1.2]))
    s.parte(lejos, ("t", [(26, 33), (27.6, 37.6), (25.6, 41.6), (26.4, SUELO - 1.2)], [4.4, 3.4, 2.6, 2.8]), ("t", [(16.4, 23), (14.4, 29), (16, 33.6)], [3.4, 2.8, 2.6]))
    pie(s, lejos, 26.4, 2.8, "garra")
    s.parte(rojo, ("e", 23, 27, 7.4, 8), ("t", [(20.6, 33), (22.6, 37.6), (20.6, 41.6), (21.4, SUELO - 1.2)], [4.8, 3.6, 2.8, 3]))
    pie(s, rojo, 21.4, 3, "garra")
    s.parte("#4a3020", ("r", 16, 32.4, 30, 36), plano=True)
    s.parte("#5a3a22", ("l", [(18, 20), (29, 33)], 2), plano=True)
    s.parte(rojo, ("e", 26.6, 15, 6.6, 6), ("t", [(29.6, 15.6), (35.6, 17.6)], [5.2, 4]))
    s.parte("#e9dcc0", ("t", [(22.6, 11.6), (19.6, 8.6), (18, 4.6)], [2.4, 1.6, 0.8]), ("t", [(29, 10.6), (31.6, 7), (32.4, 3.6)], [2.4, 1.6, 0.8]))
    s.punto(34.6, 17, "#3a2a2a", 1, 1); s.punto(33, 19.4, "#5a2a22", 2, 1)
    s.ojo(28.4, 13.6, "#f2c14e")
    s.parte(rojo, ("t", [(28.4, 22), (31.6, 27.6), (34, 31)], [3.6, 2.8, 2.6]), ("e", 34.6, 31.8, 2, 1.8))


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
def sapo(s):            # sapo enorme oliva con panza amarilla, cuernos curvos, cresta de púas y cola de lagarto enroscada
    oliva = "#7a9a3a"
    s.parte(oliva, ("t", [(9, 40), (4.4, 38), (3, 33), (5.6, 30), (8, 32)], [5, 4, 3, 2, 1.2]))
    for x, y in ((4, 35), (3.6, 31.6)):
        s.punto(x - 1.6, y, "#c8a83a", 2, 1)
    s.parte(oliva, ("e", 22, 34, 15, 10.6))
    for x, y in ((10, 25.4), (14, 23.4), (18, 22.6), (22, 22.6), (26, 23.4)):
        s.parte("#c8a83a", ("p", [(x - 1.4, y + 1.6), (x, y - 1.8), (x + 1.4, y + 1.6)]))
    s.parte("#d8c86a", ("e", 27, 37.6, 8.6, 6), plano=True)
    for y in (34, 37, 40):
        s.punto(27, y, "#b8a84a", 5, 1)
    s.parte(oliva, ("e", 34, 25, 8.6, 6.6))
    s.parte("#c8a83a", ("t", [(30, 20), (27.6, 14.4), (29.6, 11)], [2.4, 1.6, 0.8]), ("t", [(34.6, 19.4), (35, 13.4), (37.6, 10.6)], [2.4, 1.6, 0.8]),
            ("t", [(38.6, 21), (40.6, 17.4)], [1.8, 0.8]))
    s.parte("#6a3a2a", ("t", [(33, 28.6), (42.4, 27)], [1.6, 1.2]), plano=True)
    s.parte(oliva, ("e", 14, 42, 7, 3.6)); s.parte(oliva, ("e", 34.6, 44, 6, 2.4))
    for x, y in ((12, 30), (17, 28), (22, 31), (15, 35), (31, 22), (38, 24)):
        s.punto(x, y, "#5a7a2a", 2, 2)
    s.ojo(35, 22, "#f2a040")


def cubo(s):            # cubo verde translúcido con huesos dentro
    s.parte("#5ac88a", ("p", [(8, 18), (34, 14), (42, 20), (42, 44), (16, 46), (8, 40)]), alfa=200)
    s.parte("#8ae0aa", ("p", [(8, 18), (34, 14), (42, 20), (16, 24)]), plano=True, alfa=210)
    s.parte("#3aa86a", ("p", [(16, 24), (42, 20), (42, 44), (16, 46)]), plano=True, alfa=200)
    s.parte("#e9dcc0", ("l", [(20, 34), (30, 38)], 1.6), plano=True)
    s.punto(20, 33, "#e9dcc0", 2, 2); s.punto(30, 37, "#e9dcc0", 2, 2)
    s.parte("#e9dcc0", ("e", 32, 28, 3, 2.5), plano=True); s.punto(31, 28, "#3aa86a", 1, 1); s.punto(33, 28, "#3aa86a", 1, 1)
    s.punto(12, 22, "#d8f8e0", 4, 1)


def hidra(s):           # cuerpo pardo rojizo de reptil con tres cuellos largos y crestas naranjas
    cuerpo = "#8a3a2a"
    s.parte(cuerpo, ("t", [(10, 36), (5.6, 39), (3, 43)], [4, 2.8, 1.4]))
    pata_reptil(s, osc(cuerpo, -20), 12.5, 37, 2.4, trasera=True); pata_reptil(s, osc(cuerpo, -20), 25, 38, 2.2)
    for (x0, y0), (xm, ym), (hx, hy) in (((16, 31), (12, 22), (12.4, 12.6)), ((21.5, 30), (24, 19), (27.6, 8.6)), ((26, 32), (33, 25.4), (38.4, 17.6))):
        s.parte(cuerpo, ("t", [(x0, y0), (xm, ym), (hx - 1.4, hy + 1.6)], [4.4, 3.6, 3.2]))
    cuadrupedo(s, cuerpo, [("e", 20, 35, 11, 6.4)], [("rtras", 15, 37, 2.6), ("rdel", 27, 38, 2.4)])
    s.parte(osc(cuerpo, 18), ("e", 22, 38, 6, 2.6), plano=True)
    for hx, hy in ((12.4, 12.6), (27.6, 8.6), (38.4, 17.6)):
        cabeza_dragon(s, hx, hy, cuerpo, 7, "#f28a2a", "#f2c14e", "#e86a7a")


def kraken(s):          # monstruo marino con cabeza de dragón que sale del agua: crestas de aletas, fauces abiertas y lomos con púas
    azul, aleta = "#2a3a5e", "#4a3a7a"
    for x0, x1 in ((2, 13), (12, 22)):                                                                                  # lomos que asoman
        s.parte(osc(azul, -10), ("t", [(x0, 46), (x0 + (x1 - x0) * 0.25, 37), ((x0 + x1) / 2, 34.4), (x0 + (x1 - x0) * 0.75, 37), (x1, 46)], [3.4, 4, 4.4, 4, 3.4]))
        for t in (0.3, 0.5, 0.7):
            x = x0 + (x1 - x0) * t
            s.parte(aleta, ("p", [(x - 1.2, 35.4 + abs(t - 0.5) * 6), (x, 30.4 + abs(t - 0.5) * 6), (x + 1.2, 35.4 + abs(t - 0.5) * 6)]))
    s.parte(azul, ("t", [(26, 46), (27, 36), (29.6, 27), (32, 20)], [8, 7.4, 6.6, 6]))                                   # cuello
    s.parte(osc(azul, 22), ("t", [(29.6, 44), (30.4, 36), (32.4, 28)], [2.6, 2.4, 2]), plano=True)
    for y in (26, 31, 36, 41):
        s.parte(aleta, ("p", [(26.6 - (y - 26) * 0.06, y), (21.6, y - 4.4), (25.6, y - 1)]))
    s.parte(aleta, ("p", [(28, 14), (22.6, 7), (28.6, 10.6), (27.6, 4), (32.4, 9.6), (34.4, 6), (35, 12)]))            # cresta
    s.parte(azul, ("e", 33.6, 16, 5.4, 4.6), ("t", [(36, 14), (44.6, 13.4)], [5, 3.2]))
    s.parte(osc(azul, -14), ("t", [(35, 20), (43.4, 23.4)], [3.4, 2.2]))
    s.parte("#a8304a", ("p", [(36, 17), (45, 15.6), (43.6, 22.4), (36, 20)]), plano=True)
    for x in (38, 40, 42, 44):
        s.punto(x, 16.4 - (x - 38) * 0.14, "#f2ead2"); s.punto(x - 0.6, 21.6 + (x - 38) * 0.2, "#f2ead2")
    s.ojo(34, 13.6, "#f2f0a0")


def leviatan(s):        # serpiente marina azul verdosa con aletas, púas y una cola que ondula
    azul = "#2a6a7a"
    s.parte(azul, ("t", [(1, 40), (6, 36), (12, 40), (19, 42.6), (26, 38), (31, 30), (33, 22), (35, 17)], [1.4, 3, 4.4, 5, 5.6, 5.6, 5, 4.4]))
    for x, y in ((8, 35), (15.6, 38.4), (24, 34.6), (30, 26.6)):
        s.parte("#1a4a5a", ("p", [(x - 1.6, y + 0.4), (x + 0.4, y - 5), (x + 2, y + 0.4)]))
    s.parte("#6ac0c0", ("t", [(14, 42.6), (20, 43.6), (26, 40.4), (30.6, 33)], [1.2, 1.4, 1.4, 1.2]), plano=True)
    s.parte("#4aa8a8", ("p", [(30, 21), (24, 16), (32.6, 18.4)]), ("p", [(22, 43), (18, 46), (25, 44.6)]), plano=True)
    s.parte(azul, ("e", 37.6, 15.4, 5.6, 4.4), ("t", [(40, 13.4), (46.6, 15.4)], [4, 2.6]), ("t", [(39.6, 18.6), (46, 19.6)], [2.6, 1.6]))
    s.parte("#a8e0e0", ("t", [(34.6, 12), (31.6, 6), (30.4, 3.6)], [2, 1.2, 0.6]), ("t", [(37.6, 11.4), (37.4, 7)], [1.6, 0.6]))
    for x in (42.6, 44.6):
        s.punto(x, 18, "#e9dcc0")
    s.ojo(38.6, 13.6, "#f2f0a0")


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
