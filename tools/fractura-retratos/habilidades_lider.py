"""La habilidad activa de cada líder de facción en el tablero (31-dic-2026): tres fotogramas h1a, h1b y h1c que se añaden
a la tira del líder (lo pidió la sesión de Conquista). Sirve para cualquier líder, se haga como se haga su figura:

- h1a: alza el arma o el brazo (su pose de preparación, a0) y el efecto empieza a juntarse;
- h1b: la misma pose con el estallido del efecto;
- h1c: vuelve a la guardia (reposo) mientras el efecto se abre en el suelo hasta su radio.

El efecto es propio de cada habilidad (los datos están en js/fractura-datos.js, FACCIONES[f].lider.activa). Se pinta en
un lienzo aparte del mismo tamaño que la figura y se pone encima (los anillos del suelo, por detrás de los pies).
Uso desde cada tablero_<facción>.py: ("lider", "...", con_habilidad(fn, FAC))."""
import math, random
from PIL import Image
import tablero_anim as T
import efectos as EF

HABILIDAD = ("h1a", "h1b", "h1c")
ORO = ((255, 246, 200), (246, 200, 90), (190, 140, 50))
VIOLETA = ((240, 220, 255), (190, 140, 250), (120, 70, 200))
CENIZA = ((214, 210, 204), (150, 146, 140), (96, 92, 90))
VERDE_ENF = ((210, 255, 190), (130, 220, 110), (60, 150, 60))
AZUL = ((236, 250, 255), (140, 210, 250), (60, 140, 210))
ROJO = ((255, 210, 190), (230, 70, 50), (150, 30, 30))
SOMBRA = ((190, 170, 210), (110, 90, 130), (60, 46, 76))
ACERO = ((230, 234, 240), (160, 166, 178), (96, 100, 112))
AMBAR = ((255, 244, 190), (236, 200, 80), (170, 120, 40))
MADERA = ((214, 176, 120), (160, 120, 76), (110, 80, 50))

def _pies(im):
    a = im.getchannel("A"); w, h = im.size; px = a.load()
    pie = max(y for y in range(h) for x in range(w) if px[x, y] > 0)
    xs = [x for y in range(max(0, pie - 2), pie + 1) for x in range(w) if px[x, y] > 0]
    caja = a.getbbox()
    return sum(xs) / len(xs), pie, caja

def _aro(c, cx, cy, rx, ry, cols, alfa=230):
    ry = min(ry, 3); cy = cy - 1                               # que no se salga por debajo de la imagen
    n = int((rx + ry) * 4)
    for k in range(n):
        t = 2 * math.pi * k / n
        EF.fx(c, cx + math.cos(t) * rx, cy + math.sin(t) * ry, cols[0], alfa)
        EF.fx(c, cx + math.cos(t) * (rx - 1), cy + math.sin(t) * (ry - 0.5), cols[1], int(alfa * 0.7))

def _motas(c, cx, cy, n, r, cols, semilla, sube=0):
    rnd = random.Random(semilla)
    for k in range(n):
        a = rnd.uniform(0, 2 * math.pi); d = rnd.uniform(r * 0.3, r)
        EF.fx(c, cx + math.cos(a) * d, cy + math.sin(a) * d * 0.6 - rnd.uniform(0, sube), cols[k % 3], 230)

def _efecto(c, tipo, f, cx, pie, top, mx):
    """el dibujo de cada habilidad; cx, pie: los pies; top: lo alto de la figura; mx: la mano/arma alzada (aprox.)"""
    suelo = pie
    if tipo == "carga":                                       # Toque de carga: el aro dorado y los galones hacia delante
        if f == "h1a": EF.brillo(c, mx, 2.5, ORO[0], 200)
        if f == "h1b":
            EF.impacto(c, mx[0], mx[1], 4, cols=ORO); _aro(c, cx, suelo, 9, 2.5, ORO)
        if f == "h1c":
            _aro(c, cx, suelo, 15, 4, ORO)
            for k in range(3):
                x = cx + 6 + k * 4
                for d in range(3): EF.fx(c, x - d, suelo - 8 - d, ORO[1], 230); EF.fx(c, x - d, suelo - 8 + d, ORO[1], 230)
    elif tipo == "translocar":                                # Translocación: el círculo arcano que gira y destellos
        r = {"h1a": 4, "h1b": 7, "h1c": 10}[f]
        for k in range(int(r * 5)):
            a = 2 * math.pi * k / int(r * 5) + {"h1a": 0, "h1b": 0.5, "h1c": 1.0}[f]
            EF.fx(c, cx + 10 + math.cos(a) * r * 0.6, suelo - 8 + math.sin(a) * r, VIOLETA[k % 3], 230)
        if f != "h1a": _motas(c, cx + 10, suelo - 8, 8 if f == "h1b" else 12, r + 2, VIOLETA, 3, 4)
        if f == "h1a": EF.brillo(c, mx, 2.5, VIOLETA[0], 200)
    elif tipo == "corona":                                    # Corona de ceniza: la ceniza en anillo y el resplandor verde
        if f == "h1a": EF.brillo(c, mx, 2.5, VERDE_ENF[1], 190)
        if f in ("h1b", "h1c"):
            r = 8 if f == "h1b" else 15
            _aro(c, cx, suelo, r, r * 0.28, VERDE_ENF, 200)
            _motas(c, cx, suelo - 4, 10 if f == "h1b" else 18, r, CENIZA, 5, 8)
            if f == "h1b": EF.impacto(c, mx[0], mx[1], 3, cols=VERDE_ENF)
    elif tipo == "botin":                                     # Botín repartido: las monedas por el aire
        rnd = random.Random(7)
        n = {"h1a": 3, "h1b": 9, "h1c": 12}[f]
        for k in range(n):
            a = rnd.uniform(-2.6, -0.5); d = rnd.uniform(3, 6 if f == "h1a" else (10 if f == "h1b" else 14))
            x, y = mx[0] + math.cos(a) * d, mx[1] + math.sin(a) * d + (k % 3) * (2 if f == "h1c" else 0)
            EF.fx(c, x, y, ORO[1], 240); EF.fx(c, x + 1, y, ORO[2], 240); EF.fx(c, x, y - 1, ORO[0], 240)
        if f == "h1c": _aro(c, cx, suelo, 12, 3, ORO, 180)
    elif tipo == "trampa":                                    # Trampa: el cepo de dientes en el suelo delante
        x = cx + 11
        if f in ("h1b", "h1c"):
            for d in range(-4, 5): EF.fx(c, x + d, suelo, ACERO[2], 240)
            for d in (-4, -2, 0, 2, 4):
                h_ = 3 if f == "h1c" else 2
                for k in range(h_): EF.fx(c, x + d + (k if d < 0 else -k) * 0.4, suelo - 1 - k, ACERO[0] if k else ACERO[1], 240)
        if f == "h1b": EF.chispas(c, (x, suelo - 2), 4, 3, semilla=2, cols=ORO)
        if f == "h1a": EF.brillo(c, (x, suelo - 1), 2, ACERO[0], 160)
    elif tipo == "procesion":                                 # Procesión: los rayos de luz y el suelo consagrado
        if f == "h1a": EF.brillo(c, mx, 3, ORO[0], 220)
        if f in ("h1b", "h1c"):
            for k in range(7):
                a = -math.pi / 2 + (k - 3) * 0.32; L = 6 if f == "h1b" else 9
                for d in range(2, L): EF.fx(c, mx[0] + math.cos(a) * d, mx[1] + math.sin(a) * d, ORO[0] if d < L - 2 else ORO[1], 220)
            _aro(c, cx, suelo, 9 if f == "h1b" else 15, 3 if f == "h1b" else 4, ((255, 255, 240), ORO[0], ORO[1]))
    elif tipo == "encargo":                                   # Un encargo: el chasquido y el humo de sombra
        if f == "h1a": EF.brillo(c, mx, 2, SOMBRA[0], 200)
        if f in ("h1b", "h1c"):
            EF.humo(c, (cx + 10, suelo - 5), 4 if f == "h1b" else 6, semilla=4, cols=SOMBRA, fuerza=200)
            if f == "h1b": EF.impacto(c, mx[0], mx[1], 3, cols=SOMBRA)
            else: _motas(c, cx + 10, suelo - 6, 8, 7, SOMBRA, 6, 4)
    elif tipo == "guardia":                                   # Guardia del maestro: el aro azul y los pétalos
        if f == "h1a": EF.brillo(c, mx, 2.5, AZUL[0], 200)
        if f in ("h1b", "h1c"):
            _aro(c, cx, suelo, 8 if f == "h1b" else 14, 2.5 if f == "h1b" else 4, AZUL)
            _motas(c, cx, suelo - 8, 6 if f == "h1b" else 12, 10, ((255, 220, 230), (240, 170, 190), (200, 120, 150)), 8, 6)
    elif tipo == "sangre":                                    # Sangre del jefe: la herida que salpica y el aro rojo
        if f == "h1a": EF.brillo(c, mx, 2, ROJO[1], 200)
        if f in ("h1b", "h1c"):
            if f == "h1b":
                for k in range(8):
                    a = -math.pi / 2 + (k - 4) * 0.4; EF.fx(c, mx[0] + math.cos(a) * 3, mx[1] + math.sin(a) * 3, ROJO[k % 2 + 1], 240)
            _aro(c, cx, suelo, 9 if f == "h1b" else 15, 2.5 if f == "h1b" else 4, ROJO)
            if f == "h1c": EF.llamas(c, (cx - 6, suelo - 1), -math.pi / 2, 6, semilla=3, cols=ROJO); EF.llamas(c, (cx + 6, suelo - 1), -math.pi / 2, 6, semilla=4, cols=ROJO)
    elif tipo == "abordaje":                                  # ¡Al abordaje!: la ola y la espuma
        if f == "h1a": EF.brillo(c, mx, 2, AZUL[0], 200)
        if f in ("h1b", "h1c"):
            n = 10 if f == "h1b" else 16
            for k in range(n):
                x = cx + 2 + k; y = suelo - 2 - math.sin(k * 0.5) * (2 if f == "h1b" else 4)
                EF.fx(c, x, y, AZUL[1], 230); EF.fx(c, x, y - 1, (250, 255, 255), 230)
            EF.ondas(c, (mx[0] + 2, mx[1]), (3, 6) if f == "h1b" else (4, 8), 0.7, cols=((255, 255, 255), AZUL[0], AZUL[1]))
    elif tipo == "colmena":                                   # Mente de colmena: las motas de feromona que se unen
        r = {"h1a": 5, "h1b": 9, "h1c": 14}[f]
        _motas(c, cx, suelo - 8, 6 + r, r, AMBAR, 9, 4)
        if f != "h1a": _aro(c, cx, suelo, r, r * 0.28, AMBAR, 190)
    elif tipo == "sobrecarga":                                # Sobrecarga: los rayos azules y las chispas
        if f == "h1a": EF.brillo(c, mx, 2.5, AZUL[0], 210)
        if f in ("h1b", "h1c"):
            for k in range(3 if f == "h1b" else 5):
                a = -1.2 + k * 0.6; L = 7 if f == "h1b" else 11
                EF.rayo_q(c, mx, (mx[0] + math.cos(a) * L, mx[1] + math.sin(a) * L), semilla=k + (5 if f == "h1c" else 0), ramas=1, salto=2, cols=AZUL)
            EF.chispas(c, mx, 5, 4, semilla=3, cols=AZUL)
    elif tipo == "pila":                                      # Lanzad pila: las jabalinas que salen en arco
        if f == "h1a": EF.brillo(c, mx, 2, ORO[0], 180)
        if f in ("h1b", "h1c"):
            for k in range(3):
                x0 = mx[0] + 2 + k * (4 if f == "h1b" else 8); y0 = mx[1] - 4 + k * 2 - (3 if f == "h1c" else 0)
                for d in range(6): EF.fx(c, x0 + d, y0 - d * 0.3, MADERA[1], 240)
                EF.fx(c, x0 + 6, y0 - 2, ACERO[0], 240); EF.fx(c, x0 + 7, y0 - 2, ACERO[1], 240)

TIPO = {"caballeros-del-reino": "carga", "academia-arcana-de-dolbred": "translocar", "trono-de-ceniza": "corona", "compania-dorada": "botin",
        "hijos-del-acero": "trampa", "santos-de-asmodeo": "procesion", "nikaalia": "encargo", "seosan": "guardia", "okran": "sangre",
        "pelgiria": "abordaje", "mravec": "colmena", "nernib": "sobrecarga", "balutia": "pila"}

def anadir(fotos, faccion):
    """añade h1a, h1b y h1c a las fotos de un líder"""
    tipo = TIPO.get(faccion)
    if not tipo: return fotos
    base = fotos["idle"]; w, h = base.size
    cx, pie, caja = _pies(base)
    from efectos import MARGEN_IZQ, MARGEN_ARR
    cx_l, pie_l, top_l = cx - MARGEN_IZQ, pie - MARGEN_ARR, caja[1] - MARGEN_ARR
    mx = (cx_l + 6, top_l + 4)                                 # la mano/arma alzada: arriba y por delante de la figura
    for f, cuerpo in (("h1a", "a0"), ("h1b", "a0"), ("h1c", "idle")):
        c = T.Lienzo(w - 30, h - 16, (255, 255, 255), T.EQ)        # el lienzo de la figura (la imagen lleva 30 y 16 px de márgenes)
        _efecto(c, tipo, f, cx_l, pie_l, top_l, mx)
        capa = c.imagen()
        if capa.size != (w, h):                                # lienzos de otro tamaño: centrar la capa por los pies
            o = Image.new("RGBA", (w, h), (0, 0, 0, 0)); o.alpha_composite(capa, (0, 0)); capa = o
        fig = fotos.get(cuerpo, base).copy()
        # el anillo del suelo y lo que quede por detrás de los pies, debajo; el resto, encima
        abajo = Image.new("RGBA", (w, h), (0, 0, 0, 0)); arriba = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        pc = capa.load(); pa, pb = abajo.load(), arriba.load()
        for y in range(h):
            for x in range(w):
                if pc[x, y][3]: (pa if y >= pie - 4 else pb)[x, y] = pc[x, y]
        o = Image.new("RGBA", (w, h), (0, 0, 0, 0)); o.alpha_composite(abajo); o.alpha_composite(fig); o.alpha_composite(arriba)
        fotos[f] = o
    return fotos

def con_habilidad(fn, faccion):
    return lambda: anadir(fn(), faccion)
