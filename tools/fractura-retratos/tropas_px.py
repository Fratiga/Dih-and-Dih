"""Figuras del tablero en pixel art, una a una. Herramienta común (dibujo por articulaciones, cabezas a mano,
contorno por piezas) y una función por tropa con su propia pose. Miran a la derecha; el suelo está en la fila SUELO."""
import os, math
from PIL import Image, ImageDraw
SP = os.path.dirname(os.path.abspath(__file__))

PAL = {
    "k": (20, 15, 20),
    "H": (228, 232, 238), "S": (178, 186, 196), "s": (124, 132, 144), "d": (76, 82, 94),          # acero
    "m": (86, 90, 100), "n": (56, 60, 68),                                                     # malla
    "L": (124, 86, 52), "l": (88, 60, 36), "e": (56, 38, 24),                                  # cuero
    "W": (132, 94, 56), "w": (92, 64, 40),                                                     # madera
    "g": (236, 202, 104), "G": (204, 162, 66), "j": (140, 104, 36),                           # oro
    "A": (212, 196, 154), "a": (176, 160, 118), "b": (130, 114, 80),                           # sombrero de paja/fieltro
    "c": (72, 78, 86), "f": (24, 24, 30),                                                      # cofia y sombra de la cara
    "R": (154, 48, 44), "r": (112, 34, 34), "q": (74, 24, 26),                                 # rojo pardo
    "C": (150, 36, 48), "x": (108, 26, 36), "z": (66, 16, 24),                                 # carmesí
    "P": (240, 236, 226), "p": (200, 194, 182), "i": (150, 144, 134),                          # blanco
    "B": (106, 92, 76), "y": (80, 70, 60), "u": (56, 48, 42),                                  # gambesón
    "V": (50, 68, 58), "v": (32, 44, 38), "t2": (20, 28, 24),                                  # verde oscuro
    "E": (222, 240, 250), "h": (170, 200, 222), "Q": (118, 148, 176),                          # espectral
    "O": (226, 216, 186), "Z": (60, 50, 44),                                                   # hueso, oscuro
}

class Lienzo:
    def __init__(self, w, h, ojo, equipo):
        self.w, self.h = w, h
        self.px = {}              # (x, y) -> (color, pieza)
        self.orden = {}           # pieza -> profundidad
        self.ojo = ojo
        self.equipo = equipo
        self.raiz = {}            # pieza -> punto donde nace (miembros): ahí se funde con el cuerpo
    def col(self, c):
        if isinstance(c, tuple): return c
        if c == "o": return self.ojo
        if c == "T": return self.equipo[0]
        if c == "t": return self.equipo[1]
        return PAL[c]
    def pieza(self, nombre):
        if nombre not in self.orden: self.orden[nombre] = len(self.orden)
        return nombre
    def pon(self, x, y, c, p):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h: self.px[(x, y)] = (self.col(c), self.pieza(p))
    # un tramo de miembro: grueso, con su lado de sombra (se decide píxel a píxel, sin tramas)
    def tramo(self, a, b, ancho, c, cs, p):
        if p not in self.raiz: self.raiz[p] = a
        dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy or 1; L = math.sqrt(L2)
        nx, ny = -dy / L, dx / L
        if nx + ny < 0: nx, ny = -nx, -ny                      # la sombra, abajo y a la derecha
        r = ancho / 2 + 0.05
        x0, x1 = int(min(a[0], b[0]) - r - 1), int(max(a[0], b[0]) + r + 2)
        y0, y1 = int(min(a[1], b[1]) - r - 1), int(max(a[1], b[1]) + r + 2)
        for y in range(y0, y1):
            for x in range(x0, x1):
                t = max(0.0, min(1.0, ((x - a[0]) * dx + (y - a[1]) * dy) / L2))
                qx, qy = a[0] + dx * t, a[1] + dy * t
                if math.hypot(x - qx, y - qy) <= r:
                    d = (x - qx) * nx + (y - qy) * ny
                    self.pon(x, y, cs if d > 0.45 else c, p)
    def linea(self, a, b, c, p):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2) + 1
        for i in range(n + 1):
            t = i / n; self.pon(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, c, p)
    def poli(self, puntos, c, p, sombra=None):
        mk = Image.new("L", (self.w, self.h), 0); ImageDraw.Draw(mk).polygon(puntos, fill=1); m = mk.load()
        for y in range(self.h):
            for x in range(self.w):
                if m[x, y]: self.pon(x, y, sombra(x, y) if sombra else c, p)
    def rejilla(self, x0, y0, filas, p, voltear=False):
        for j, f in enumerate(filas):
            if voltear: f = f[::-1]
            for i, ch in enumerate(f):
                if ch not in ".": self.pon(x0 + i, y0 + j, ch, p)
    def imagen(self, contorno=True, sin=()):
        """Contorno selectivo: negro solo en la silueta exterior; dentro, la pieza de atrás se oscurece en su propio color;
        en la raíz de cada miembro no hay línea, solo una sombra de oclusión."""
        im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0)); p = im.load()
        vis = {q: v for q, v in self.px.items() if v[1] not in sin}
        K = PAL["k"]
        osc = lambda c, f: tuple(int(v * f) for v in c)
        col = {q: c for q, (c, _) in vis.items()}
        if contorno:
            nuevos = dict(col)
            def cerca_raiz(q, pz, r):
                a = self.raiz.get(pz)
                return a is not None and math.hypot(q[0] - a[0], q[1] - a[1]) <= r
            for q, (c, pz) in vis.items():
                if pz.startswith("_") or c == K: continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    n = (q[0] + dx, q[1] + dy)
                    if n not in vis: continue
                    cn, pn = vis[n]
                    if pn == pz or self.orden[pn] >= self.orden[pz] or cn == K: continue
                    if cerca_raiz(q, pz, 3.6): continue                 # el miembro nace del cuerpo: sin línea
                    fz = 0.3 if any(pz.startswith(p) for p in getattr(self, "fuerte", ())) else 0.6
                    nuevos[n] = osc(col[n], fz)                          # la pieza de atrás, en un tono oscuro suyo
            # sombra de oclusión donde el miembro se une al cuerpo
            for q, (c, pz) in vis.items():
                if pz not in self.raiz or not cerca_raiz(q, pz, 5.5) or cerca_raiz(q, pz, 1.5): continue
                if any(((q[0] + dx, q[1] + dy) in vis and vis[(q[0] + dx, q[1] + dy)][1] != pz) for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                    nuevos[q] = osc(nuevos[q], 0.78)
            # el negro que quedó dentro de la figura pasa a ser el tono oscuro de lo que tiene al lado
            for q, c in list(nuevos.items()):
                if c != K: continue
                vecinos = [(q[0] + dx, q[1] + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                if any(v not in vis for v in vecinos): continue
                otros = [col[v] for v in vecinos + [(q[0] + dx, q[1] + dy) for dx, dy in ((1, 1), (-1, -1), (1, -1), (-1, 1))] if v in col and col[v] != K]
                if otros:
                    base = max(set(otros), key=otros.count)
                    nuevos[q] = osc(base, 0.5)
            col = nuevos
        for (x, y), c in col.items(): p[x, y] = c + (255,)
        if contorno:
            for (x, y) in list(col):
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (x + dx, y + dy)
                    if 0 <= q[0] < self.w and 0 <= q[1] < self.h and q not in col: p[q[0], q[1]] = K + (255,)
        return im

def tono_equipo(hexcol):
    c = tuple(int(hexcol[i:i + 2], 16) for i in (1, 3, 5))
    return c, tuple(int(v * 0.62) for v in c)
