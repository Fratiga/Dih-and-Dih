"""Fondos y marcos de los retratos de La Fractura, uno por ejército (27-dic-2026). Pixel art en la misma rejilla que los
retratos a mano (60 x 76), para que cada píxel del fondo y del marco mida lo mismo que uno de la figura.
  - <facción>_fondo.png: opaco, oscuro y apagado (la figura tiene que leerse encima); la escena de cada ejército se ve
    sobre todo por los lados y arriba, porque el centro lo tapa el busto.
  - <facción>_marco.png: transparente por dentro; perfil negro, la moldura de su material y los adornos en las esquinas.
Los dibuja js/fractura-retratos.js (MARCOS) en vez del degradado y el rectángulo de antes; el rango, los galones, la
insignia de héroe o líder y la cinta de capitán se siguen pintando encima.
Uso: python marcos.py [facción ...]   -> assets/fractura/marcos/ y la lámina tools/fractura-marcos/lamina.png"""
import os, sys, math, random
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, "..", "..")
DEST = os.path.join(RAIZ, "assets", "fractura", "marcos"); os.makedirs(DEST, exist_ok=True)
W, H = 60, 76
K = (12, 10, 12)

def osc(c, f): return tuple(max(0, min(255, int(v * f))) for v in c)
def mez(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

class Lam:
    def __init__(self, base, alfa=False):
        self.im = Image.new("RGBA", (W, H), (0, 0, 0, 0) if alfa else base + (255,)); self.p = self.im.load()
    def pon(self, x, y, c, a=255):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < W and 0 <= y < H: self.p[x, y] = tuple(c[:3]) + (a,)
    def caja(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): self.pon(x, y, c)
    def linea(self, a, b, c):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
        for i in range(n + 1): t = i / n; self.pon(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, c)
    def disco(self, cx, cy, r, c):
        for y in range(int(cy - r) - 1, int(cy + r) + 2):
            for x in range(int(cx - r) - 1, int(cx + r) + 2):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r: self.pon(x, y, c)
    def rejilla(self, x0, y0, filas, cols):
        for j, f in enumerate(filas):
            for i, ch in enumerate(f):
                if ch in cols: self.pon(x0 + i, y0 + j, cols[ch])

def ruido(lam, x0, y0, x1, y1, base, var, sem):
    """textura plana de pocos tonos: cada píxel sube o baja un escalón, sin degradados"""
    r = random.Random(sem)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if r.random() < 0.22: lam.pon(x, y, osc(base, 1 + r.choice((-var, var))))

def suelo(lam, y0, c):
    for y in range(y0, H): lam.caja(0, y, W - 1, y, osc(c, 1 - (y - y0) * 0.02))

def marco_base(m, banda, sombra, interior=None, ancho=2):
    """perfil negro por fuera, la moldura (luz arriba e izquierda, sombra abajo y derecha) y una línea oscura por dentro"""
    for i in range(W):
        m.pon(i, 0, K); m.pon(i, H - 1, K)
    for j in range(H):
        m.pon(0, j, K); m.pon(W - 1, j, K)
    for k in range(1, ancho + 1):
        for i in range(k, W - k):
            m.pon(i, k, banda if k == 1 else mez(banda, sombra, 0.5)); m.pon(i, H - 1 - k, sombra)
        for j in range(k, H - k):
            m.pon(k, j, banda if k == 1 else mez(banda, sombra, 0.5)); m.pon(W - 1 - k, j, sombra)
    d = ancho + 1
    for i in range(d, W - d): m.pon(i, d, interior or K, 150); m.pon(i, H - 1 - d, interior or K, 150)
    for j in range(d, H - d): m.pon(d, j, interior or K, 150); m.pon(W - 1 - d, j, interior or K, 150)

def esquinas(m, filas, cols):
    """el mismo adorno en las cuatro esquinas (reflejado)"""
    h, w = len(filas), len(filas[0])
    for (fx, fy) in ((False, False), (True, False), (False, True), (True, True)):
        for j, f in enumerate(filas):
            for i, ch in enumerate(f):
                if ch not in cols: continue
                x = W - 1 - i if fx else i; y = H - 1 - j if fy else j
                m.pon(x, y, cols[ch])

# --------------------------------------------------------------------------------------------- los ejércitos
def reino():
    f = Lam((34, 36, 44))
    for y in range(0, 60, 6):                                  # muro de sillares
        off = 0 if (y // 6) % 2 else 5
        for x in range(-off, W, 10):
            f.caja(max(0, x), y, min(W - 1, x + 9), y + 5, (40, 42, 51) if (x + y) % 20 else (36, 38, 46))
            f.caja(max(0, x), y + 5, min(W - 1, x + 9), y + 5, (24, 25, 31)); f.linea((x + 9, y), (x + 9, y + 5), (24, 25, 31))
    suelo(f, 60, (28, 26, 30))
    for x0 in (5, 47):                                         # los estandartes del bando, colgando
        f.caja(x0, 0, x0 + 7, 20, (86, 26, 34)); f.caja(x0 + 5, 0, x0 + 7, 20, (66, 20, 27))
        for i in range(4): f.pon(x0 + i, 21 + i, (86, 26, 34)); f.pon(x0 + 7 - i, 21 + i, (66, 20, 27))
        f.caja(x0, 2, x0 + 7, 2, (122, 98, 46)); f.disco(x0 + 3.5, 11, 1.5, (122, 98, 46))
    m = Lam(K, True); marco_base(m, (120, 122, 132), (70, 72, 82))
    esquinas(m, ["kkkkkkk", "kSSSSk.", "kSrrSk.", "kSrrSk.", "kSSSk..", "kkkk...", "k......"], {"k": K, "S": (150, 152, 160), "r": (130, 34, 44)})
    return f, m

def compania():
    f = Lam((40, 30, 22))
    for x in range(0, W, 8):                                   # paneles de madera oscura
        f.caja(x, 0, x, 62, (28, 20, 14)); f.caja(x + 1, 0, x + 1, 62, (50, 38, 28))
    for y in (14, 40): f.caja(0, y, W - 1, y, (28, 20, 14))
    suelo(f, 63, (32, 24, 18))
    for (cx, alto) in ((6, 9), (11, 6), (50, 8), (55, 11)):     # pilas de monedas en los rincones
        for k in range(alto):
            y = 72 - k; f.caja(cx - 2, y, cx + 2, y, (150, 112, 40) if k % 2 else (118, 88, 32)); f.pon(cx - 2, y, (180, 140, 56))
    for (x, y) in ((16, 71), (44, 72), (22, 73), (39, 70)): f.pon(x, y, (170, 130, 50)); f.pon(x + 1, y, (120, 90, 34))
    m = Lam(K, True); marco_base(m, (190, 150, 60), (120, 88, 30))
    esquinas(m, ["kkkkkk.", "kGGGGk.", "kGggGk.", "kGggGk.", "kGGGGk.", "kkkkkk.", "......."], {"k": K, "G": (210, 168, 70), "g": (150, 112, 40)})
    return f, m

def hijos():
    f = Lam((40, 32, 26))
    for y in range(0, 62, 5):                                  # pared de troncos de pabellón de caza
        f.caja(0, y, W - 1, y, (26, 20, 16)); f.caja(0, y + 1, W - 1, y + 1, (50, 40, 32))
        for x in range((y * 7) % 11, W, 13): f.pon(x, y + 3, (32, 26, 20))
    suelo(f, 62, (30, 24, 20))
    for (x0, s_) in ((9, 1), (50, 1)):                         # dos cornamentas de trofeo en los rincones de arriba
        f.caja(x0 - 2, 8, x0 + 2, 11, (60, 44, 30)); f.caja(x0 - 1, 9, x0 + 1, 10, (76, 58, 40))
        for d in (-1, 1):
            f.linea((x0 + d, 8), (x0 + d * 4, 3), (128, 116, 96)); f.linea((x0 + d * 2, 6), (x0 + d * 5, 6), (128, 116, 96)); f.pon(x0 + d * 4, 2, (150, 138, 116))
    m = Lam(K, True); marco_base(m, (110, 80, 52), (64, 46, 30))
    esquinas(m, ["kkkkk..", "k]]]k..", "k].]k..", "k]]]k..", "kkkkk..", ".......", "......."], {"k": K, "]": (120, 124, 132)})
    for (x, y) in ((30, 1), (1, 38), (58, 38), (30, 74)): m.pon(x, y, (150, 154, 160))   # clavos
    return f, m

def santos():
    f = Lam((58, 55, 52))
    ruido(f, 0, 0, W - 1, 62, (58, 55, 52), 0.07, 3)
    for (a, b) in (((3, 10), (14, 30)), ((46, 5), (56, 22)), ((8, 40), (2, 55))): f.linea(a, b, (70, 66, 62))   # vetas del mármol
    # la vidriera ojival detrás de la cabeza (apagada: el busto la tapa casi toda)
    cx = 30
    for y in range(2, 34):
        ancho = 10 if y > 10 else int(10 * math.sqrt(max(0, 1 - ((10 - y) / 9.0) ** 2)))
        for x in range(cx - ancho, cx + ancho + 1):
            borde = abs(x - cx) == ancho or y == 33
            col = (28, 24, 24) if borde else ((96, 30, 32) if (x // 4 + y // 5) % 3 == 0 else ((110, 90, 46) if (x // 4 + y // 5) % 3 == 1 else (40, 54, 84)))
            if not borde and (x - cx) % 4 == 0 or not borde and y % 5 == 0: col = (28, 24, 24)
            f.pon(x, y, col)
    suelo(f, 63, (46, 42, 40))
    m = Lam(K, True); marco_base(m, (206, 198, 180), (140, 132, 118))
    esquinas(m, ["kkkkkkk", "kMMMMk.", "kMrMMk.", "krrrMk.", "kMrMk..", "kkkkk..", "k......"], {"k": K, "M": (222, 216, 200), "r": (150, 30, 30)})
    return f, m

def osses():
    f = Lam((26, 28, 26))
    for y in range(0, 62, 7):
        for x in range(((y // 7) % 2) * 6, W, 12): f.caja(x, y, x + 10, y + 5, (30, 32, 30)); f.caja(x, y + 6, x + 11, y + 6, (18, 20, 18))
    for x0 in range(4, W, 11):                                 # hornacinas con calaveras arriba
        f.caja(x0, 3, x0 + 6, 9, (14, 14, 14))
        f.rejilla(x0 + 1, 4, [".bbb.", "bkbkb", ".bbb.", ".b.b."], {"b": (100, 96, 82), "k": (20, 20, 18)})
    for x0 in (3, 54):                                         # los braseros de llama verde a los lados
        f.caja(x0 - 1, 40, x0 + 2, 41, (60, 56, 48)); f.caja(x0, 42, x0 + 1, 50, (44, 42, 36))
        for (dx, dy, c) in ((0, -1, (70, 150, 70)), (1, -1, (70, 150, 70)), (0, -2, (110, 200, 100)), (1, -3, (90, 180, 90)), (0, -4, (60, 130, 60))): f.pon(x0 + dx, 40 + dy, c)
    suelo(f, 62, (20, 22, 20))
    m = Lam(K, True); marco_base(m, (176, 166, 140), (110, 102, 84))
    for i in range(4, W - 4, 4): m.pon(i, 1, (120, 112, 92)); m.pon(i, H - 2, (90, 84, 68))      # las vértebras
    for j in range(4, H - 4, 4): m.pon(1, j, (120, 112, 92)); m.pon(W - 2, j, (90, 84, 68))
    esquinas(m, ["kkkkkkk", "kbbbbk.", "kbkbkk.", "kbbbbk.", "kkbbk..", "kkkk...", "k......"], {"k": K, "b": (196, 186, 160)})
    return f, m

def mravec():
    f = Lam((44, 34, 16))
    for y in range(-4, H, 6):                                  # el panal
        for x in range(-6, W, 10):
            ox = x + (5 if (y // 6) % 2 else 0)
            celda = [(ox + 2, y), (ox + 6, y), (ox + 8, y + 3), (ox + 6, y + 6), (ox + 2, y + 6), (ox, y + 3)]
            for a, b in zip(celda, celda[1:] + celda[:1]): f.linea(a, b, (28, 20, 8))
            if (ox * 3 + y) % 7 == 0 and y < 58:
                for (dx, dy) in ((3, 2), (4, 2), (5, 3), (3, 3), (4, 4), (5, 4), (4, 3)): f.pon(ox + dx, y + dy, (100, 74, 24))
    suelo(f, 64, (34, 26, 12))
    m = Lam(K, True); marco_base(m, (120, 110, 44), (70, 62, 22))
    for i in range(3, W - 3, 5): m.pon(i, 2, K, 200); m.pon(i, H - 3, K, 200)
    for j in range(3, H - 3, 5): m.pon(2, j, K, 200); m.pon(W - 3, j, K, 200)
    esquinas(m, ["kkkkkk.", "kmmmmk.", "kmkk...", "kmk....", "kmk....", "kk.....", "......."], {"k": K, "m": (160, 150, 70)})
    return f, m

def okran():
    f = Lam((52, 38, 28))
    ruido(f, 0, 0, W - 1, 62, (52, 38, 28), 0.08, 7)
    for y in range(2, 60, 9):                                  # el cuero de la tienda, cosido
        for x in range(3, W - 3, 3): f.pon(x, y, (34, 24, 16))
    for x in range(0, W, 2): f.linea((x, 62), (x + (1 if x % 4 else -1), 66), (66, 50, 36))   # el pelo del suelo
    suelo(f, 66, (36, 26, 18))
    for (x0, d) in ((6, 1), (53, -1)):                         # colmillos cruzados arriba
        f.linea((x0, 4), (x0 + d * 6, 16), (168, 156, 128)); f.linea((x0 + d * 6, 4), (x0, 16), (150, 140, 114))
        f.disco(x0 + d * 3, 10, 1.2, (90, 40, 24))
    m = Lam(K, True); marco_base(m, (130, 92, 58), (78, 54, 32))
    esquinas(m, ["kkkkk..", "kHHk...", "kHk....", "kHHk...", "kkHHk..", "..kHk..", "...k..."], {"k": K, "H": (200, 188, 156)})
    return f, m

def dolbred():
    f = Lam((24, 20, 40))
    r = random.Random(11)
    for _ in range(30): f.pon(r.randrange(W), r.randrange(60), (60, 52, 110))
    cx, cy = 30, 22                                            # el círculo de runas detrás de la cabeza, muy apagado
    for a in range(0, 360, 4):
        t = math.radians(a); f.pon(cx + math.cos(t) * 19, cy + math.sin(t) * 19, (52, 44, 96)); f.pon(cx + math.cos(t) * 15, cy + math.sin(t) * 15, (40, 34, 76))
    for k in range(8):
        t = k * math.pi / 4; x, y = cx + math.cos(t) * 17, cy + math.sin(t) * 17
        f.rejilla(int(x) - 1, int(y) - 1, ["r.r", ".r.", "r.r"] if k % 2 else [".r.", "rrr", ".r."], {"r": (90, 76, 160)})
    suelo(f, 63, (18, 15, 30))
    m = Lam(K, True); marco_base(m, (130, 106, 210), (70, 56, 130))
    esquinas(m, ["kkkkkkk", "kvvvvk.", "kv.v.k.", "kvvvk..", "kv.k...", "kkk....", "k......"], {"k": K, "v": (176, 150, 255)})
    return f, m

def seosan():
    f = Lam((60, 54, 44))
    for x in range(0, W, 9): f.caja(x, 0, x, 60, (26, 20, 18))      # la celosía del biombo de papel
    for y in range(0, 60, 9): f.caja(0, y, W - 1, y, (26, 20, 18))
    for x0 in (0, 54): f.caja(x0, 0, x0 + 5, 62, (88, 26, 24)); f.caja(x0 + 4, 0, x0 + 5, 62, (64, 18, 18))   # las columnas lacadas
    suelo(f, 62, (34, 26, 20))
    m = Lam(K, True); marco_base(m, (34, 26, 26), (18, 14, 14), (150, 36, 32))
    esquinas(m, ["kkkkkk.", "kggggk.", "kgkk...", "kgk....", "kgk....", "kk.....", "......."], {"k": K, "g": (180, 140, 60)})
    return f, m

def nernib():
    f = Lam((52, 44, 30))
    for y in range(0, 62, 12):                                 # planchas de latón remachadas
        f.caja(0, y, W - 1, y, (30, 26, 18))
        for x in range(3, W, 6): f.pon(x, y + 2, (110, 92, 56)); f.pon(x, y + 9, (110, 92, 56))
    f.caja(0, 44, W - 1, 46, (40, 44, 48)); f.caja(0, 44, W - 1, 44, (70, 76, 82))   # una tubería
    for (cx, cy) in ((6, 12), (54, 30)):                       # engranajes
        for a in range(0, 360, 30):
            t = math.radians(a); f.pon(cx + math.cos(t) * 5, cy + math.sin(t) * 5, (34, 30, 22)); f.pon(cx + math.cos(t) * 6, cy + math.sin(t) * 6, (34, 30, 22))
        f.disco(cx, cy, 4, (40, 34, 24)); f.disco(cx, cy, 1.5, (80, 66, 40))
    suelo(f, 62, (36, 32, 24))
    m = Lam(K, True); marco_base(m, (186, 148, 74), (110, 84, 38))
    for i in range(5, W - 5, 6): m.pon(i, 1, (230, 196, 120)); m.pon(i, H - 2, (150, 116, 56))
    for j in range(5, H - 5, 6): m.pon(1, j, (230, 196, 120)); m.pon(W - 2, j, (150, 116, 56))
    esquinas(m, [".kkkk..", "kbbbbk.", "kbkkbk.", "kbkkbk.", "kbbbbk.", ".kkkk..", "......."], {"k": K, "b": (200, 162, 84)})
    return f, m

def balutia():
    f = Lam((40, 34, 30))
    ruido(f, 0, 0, W - 1, 62, (40, 34, 30), 0.06, 5)
    for x0 in (2, 51):                                         # columnas estriadas
        f.caja(x0, 6, x0 + 6, 62, (62, 54, 46))
        for x in range(x0 + 1, x0 + 6, 2): f.caja(x, 8, x, 60, (46, 40, 34))
        f.caja(x0 - 1, 4, x0 + 7, 6, (74, 64, 54)); f.caja(x0 - 1, 61, x0 + 7, 62, (74, 64, 54))
    for (x0, x1) in ((9, 20), (39, 50)):                       # paños rojos de la legión colgando entre columnas
        for x in range(x0, x1 + 1):
            caida = int(3 * math.sin((x - x0) / (x1 - x0) * math.pi))
            f.caja(x, 0, x, 3 + caida, (96, 24, 24)); f.pon(x, 4 + caida, (130, 96, 50))
    suelo(f, 63, (30, 26, 24))
    m = Lam(K, True); marco_base(m, (176, 124, 62), (104, 70, 32), (130, 30, 30))
    esquinas(m, ["kkkkkkk", "kbbbbk.", "kbrrbk.", "kbrbk..", "kbbk...", "kkk....", "k......"], {"k": K, "b": (204, 150, 80), "r": (150, 34, 34)})
    return f, m

def nikaalia():
    f = Lam((30, 22, 30))
    for y in range(0, 60, 4):                                  # ladrillo de callejón de noche
        off = 0 if (y // 4) % 2 else 3
        f.caja(0, y, W - 1, y, (20, 14, 20))
        for x in range(off, W, 6): f.caja(x, y, x, y + 3, (20, 14, 20))
    f.disco(51, 8, 4, (70, 64, 80)); f.disco(53, 7, 4, (30, 22, 30))        # la luna menguante
    f.caja(6, 6, 6, 40, (24, 20, 24)); f.caja(4, 6, 9, 6, (24, 20, 24))     # la farola, con su luz pobre
    f.caja(8, 7, 10, 10, (80, 66, 40)); f.pon(9, 8, (150, 120, 70))
    for (x, y) in ((7, 12), (11, 12), (9, 13), (6, 9), (12, 9)): f.pon(x, y, (52, 42, 34))
    suelo(f, 61, (22, 18, 24))
    for x in range(3, W, 7): f.pon(x, 66, (56, 44, 64))                    # charcos
    m = Lam(K, True); marco_base(m, (60, 52, 66), (34, 28, 38), (150, 70, 132))
    esquinas(m, ["kkkkkk.", "kiiiik.", "kippk..", "kipk...", "kik....", "kk.....", "......."], {"k": K, "i": (90, 80, 98), "p": (192, 90, 168)})
    return f, m

def pelgiria():
    f = Lam((38, 34, 30))
    for y in range(0, 62, 5):                                  # el casco del barco, tablones
        f.caja(0, y, W - 1, y, (22, 20, 18)); f.caja(0, y + 1, W - 1, y + 1, (46, 42, 36))
        for x in range((y * 5) % 17, W, 19): f.pon(x, y + 3, (70, 64, 54))
    f.disco(51, 11, 5, (70, 60, 40)); f.disco(51, 11, 3.6, (22, 60, 64)); f.pon(50, 10, (60, 120, 124))   # ojo de buey
    for k in range(10): f.pon(3 + k % 4, 52 + k // 2, (120, 96, 64) if k % 2 else (92, 72, 46))         # la cuerda enrollada
    suelo(f, 62, (28, 26, 24))
    m = Lam(K, True); marco_base(m, (160, 128, 84), (100, 78, 48))
    for i in range(2, W - 2, 2): m.pon(i, 1, (110, 86, 54) if i % 4 else (180, 146, 96)); m.pon(i, H - 2, (90, 70, 44) if i % 4 else (140, 110, 70))   # el trenzado
    for j in range(2, H - 2, 2): m.pon(1, j, (110, 86, 54) if j % 4 else (180, 146, 96)); m.pon(W - 2, j, (90, 70, 44) if j % 4 else (140, 110, 70))
    esquinas(m, [".kkk...", "kcccK..", "kcKck..", "kcccK..", ".kKk...", "......."], {"k": K, "K": K, "c": (176, 140, 90)})
    return f, m

def criaturas():
    f = Lam((26, 30, 22))
    for x in range(2, W, 7):                                   # raíces y troncos del bosque salvaje
        h = 30 + (x * 13) % 26
        f.caja(x, 0, x + 2, h, (34, 30, 22)); f.caja(x + 2, 0, x + 2, h, (22, 20, 14))
    r = random.Random(4)
    for _ in range(40): f.pon(r.randrange(W), r.randrange(10, 60), (40, 56, 30))
    suelo(f, 60, (24, 22, 16))
    m = Lam(K, True); marco_base(m, (84, 66, 40), (50, 40, 24))
    for (x, y) in ((10, 1), (22, 2), (40, 1), (50, 2), (1, 20), (2, 44), (58, 30), (57, 58)): m.pon(x, y, (80, 130, 60))   # hojas
    esquinas(m, ["kkkkk..", "kwwwk..", "kwkk...", "kwwk...", "kkwk...", "..kk...", "......."], {"k": K, "w": (110, 88, 54)})
    return f, m

EJERCITOS = {"caballeros-del-reino": reino, "compania-dorada": compania, "hijos-del-acero": hijos, "santos-de-asmodeo": santos,
             "trono-de-ceniza": osses, "mravec": mravec, "okran": okran, "academia-arcana-de-dolbred": dolbred, "seosan": seosan,
             "nernib": nernib, "balutia": balutia, "nikaalia": nikaalia, "pelgiria": pelgiria, "criaturas": criaturas}

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    hechos = {}
    for fac, fn in EJERCITOS.items():
        if pedidos and fac not in pedidos: continue
        fondo, marco = fn()
        fondo.im.save(os.path.join(DEST, fac + "_fondo.png")); marco.im.save(os.path.join(DEST, fac + "_marco.png")); hechos[fac] = (fondo.im, marco.im)
    # la lámina de revisión: cada ejército con uno de sus retratos encima (sin la luz del juego), ampliado x4
    RET = os.path.join(RAIZ, "assets", "fractura", "retratos")
    E = 4; cols = 7; filas = (len(hechos) + cols - 1) // cols
    L = Image.new("RGBA", (cols * (W * E + 12), filas * (H * E + 12)), (20, 20, 24, 255))
    for i, (fac, (fo, ma)) in enumerate(hechos.items()):
        cuadro = fo.copy()
        d = os.path.join(RET, fac)
        if os.path.isdir(d):
            prefer = [x for x in ("guerrero.png", "recaudador.png") if os.path.exists(os.path.join(d, x))]
            sp = Image.open(os.path.join(d, prefer[0] if prefer else sorted(os.listdir(d))[0])).convert("RGBA")
            if sp.size == (W, H): cuadro.alpha_composite(sp)
        cuadro.alpha_composite(ma)
        L.alpha_composite(cuadro.resize((W * E, H * E), Image.NEAREST), ((i % cols) * (W * E + 12) + 6, (i // cols) * (H * E + 12) + 6))
    L.save(os.path.join(AQUI, "lamina.png")); print("ok", list(hechos))
