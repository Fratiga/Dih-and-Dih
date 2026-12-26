"""Los tres jefes de La Hueste de los Dados (96 × 80), según sus cartas de Triunfos y las referencias del usuario:
  - La Madre del Desierto (su carta): gusano colosal; la cabeza es un embudo que se abre hacia arriba, con el borde dentado y dos
    cuernos en media luna; púas largas salen de los segmentos; sube de la duna entre una nube de arena.
  - El Kraken (su carta): leviatán, no pulpo. Cabeza de dragón azul marino con las fauces abiertas, crestas de aletas violetas,
    un lomo que arquea fuera del agua y el barco de vela al que va a por él, entre olas verdes de tormenta.
  - El Dragón de la Podredumbre (referencias del 25-dic-2026): cuadrúpedo encorvado, carne podrida color óxido colgando a jirones
    sobre piel gris verdosa, alas de membrana calada con garfios, ganchos de hueso por el lomo y la cola, la cabeza baja con
    las fauces abiertas y la mandíbula interior asomando, dos orbes amarillos que brillan (ojos falsos) y el efluvio verde.
Miran a la derecha (el juego los voltea). Herramientas propias: tubos suaves que se afinan (cuerpos, tentáculos, colas) y una capa
de detalles sin contorno (arena que cae, espuma, vapor) que se pinta encima al final."""
import math
from comun import T, lienzo, elipse, poli, miembro

K = (20, 15, 20)


# ---------------------------------------------------------------- herramientas
class ConExtras:
    """un lienzo más una lista de píxeles sueltos que se pintan después del contorno (sin línea negra)"""
    def __init__(self, c):
        self.c = c
        self.extras = []          # (x, y, color)
    def pon(self, x, y, col):
        self.extras.append((int(round(x)), int(round(y)), col))
    def imagen(self, *a, **k):
        im = self.c.imagen(*a, **k)
        px = im.load()
        for (x, y, col) in self.extras:
            if 0 <= x < im.width and 0 <= y < im.height: px[x, y] = col + (255,)
        return im


def curva(puntos, n=60):
    """Catmull-Rom por los puntos: devuelve n muestras (x, y)"""
    pts = [puntos[0]] + list(puntos) + [puntos[-1]]
    out = []
    tramos = len(puntos) - 1
    for k in range(n + 1):
        u = k / n * tramos
        i = min(int(u), tramos - 1)
        t = u - i
        p0, p1, p2, p3 = pts[i], pts[i + 1], pts[i + 2], pts[i + 3]
        t2, t3 = t * t, t * t * t
        x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
        y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        out.append((x, y))
    return out


def tubo(c, puntos, r0, r1, t, pieza, n=80, luz=(-0.7, -0.7)):
    """un tubo suave que se afina de r0 a r1 siguiendo la curva; sombreado por la luz de arriba a la izquierda.
    Devuelve las muestras [(x, y, r, nx, ny)] (n: normal hacia la derecha del avance) para decorarlo."""
    m = curva(puntos, n)
    muestras = []
    for k, (x, y) in enumerate(m):
        f = k / n
        r = r0 + (r1 - r0) * f
        a = m[max(0, k - 1)]; b = m[min(n, k + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L, dx / L
        muestras.append((x, y, r, nx, ny))
        R = int(r) + 1
        for yy in range(int(y) - R, int(y) + R + 1):
            for xx in range(int(x) - R, int(x) + R + 1):
                ox, oy = xx - x, yy - y
                d = math.hypot(ox, oy)
                if d > r: continue
                lado = (ox * luz[0] + oy * luz[1]) / max(r, 0.6)
                col = t[0] if lado > 0.38 else t[2] if lado < -0.42 else t[1]
                c.pon(xx, yy, col, pieza)
    return muestras


def bandas(c, muestras, cada, col_surco, col_canto, pieza, desde=0, hasta=None):
    """anillos a lo largo del tubo: un surco oscuro y su canto claro justo antes (segmentos de gusano)"""
    hasta = hasta or len(muestras)
    for k in range(desde, hasta, cada):
        x, y, r, nx, ny = muestras[k]
        tx, ty = ny, -nx                       # dirección del avance
        for s in range(-int(r), int(r) + 1):
            # el surco se curva un poco (anillo visto en escorzo)
            curv = (s / max(r, 1)) ** 2 * 1.6
            px_, py_ = x + nx * s - tx * curv, y + ny * s - ty * curv
            if (int(round(px_)), int(round(py_))) in c.px and c.px[(int(round(px_)), int(round(py_)))][1] == pieza:
                c.pon(px_, py_, col_surco, pieza)
            qx, qy = px_ - tx, py_ - ty
            if (int(round(qx)), int(round(qy))) in c.px and c.px[(int(round(qx)), int(round(qy)))][1] == pieza and abs(s) < r * 0.8:
                c.pon(qx, qy, col_canto, pieza)


def oscuro(t, f=0.72):
    return tuple(tuple(int(v * f) for v in col) for col in t)


# ---------------------------------------------------------------- LA MADRE DEL DESIERTO
def madre():
    c = lienzo(96, 80, "rojo")
    e = ConExtras(c)
    cuerpo = ((214, 146, 102), (172, 108, 76), (124, 74, 56))
    pliegue = ((222, 160, 116), (150, 92, 66), (104, 62, 46))
    cuerno = ((156, 74, 66), (112, 50, 48), (72, 30, 32))
    pua = ((100, 60, 48), (72, 42, 36), (48, 28, 24))
    # la cabeza se dibuja en sus coordenadas (borde de la boca arriba) y se inclina hacia delante
    cx, cy, ang = 56, 36, 0.28
    ca, sa = math.cos(ang), math.sin(ang)
    R = lambda x, y: (cx + x * ca - y * sa, cy + x * sa + y * ca)

    def pua_(a, b, pieza):
        c.linea(a, b, pua[1], pieza)
        c.linea((a[0], a[1] + 1), (a[0] * 0.45 + b[0] * 0.55, a[1] * 0.45 + b[1] * 0.55 + 1), pua[2], pieza)
    # púas de atrás
    for (a, b) in [(R(-24, -6), (2, 24)), (R(-12, 16), (20, 30))]:
        pua_(a, b, f"pua_t{int(a[0])}")
    # el cuerpo: sube de la arena y se curva hasta la cabeza, con sus anillos
    m = tubo(c, [(14, 80), (8, 66), (14, 52), (30, 48), R(-2, 26), R(0, 14)], 9, 11.5, cuerpo, "cuerpo", n=80)
    bandas(c, m, 6, cuerpo[2], cuerpo[0], "cuerpo", desde=3, hasta=74)
    # púas que salen de los anillos del cuerpo
    for k in range(10, 70, 12):
        x, y, rad, nx, ny = m[k]
        bx, by = x - nx * rad, y - ny * rad
        c.linea((bx, by), (bx - nx * 10 - ny * 2, by - ny * 10 + nx * 2), pua[1], f"pua_c{k}")
    # la cabeza: embudo (estrecho abajo, ancho arriba) con los pliegues que convergen
    poli(c, [R(-12, 16), R(12, 16), R(25, -8), R(-25, -8)], cuerpo, "cabeza")
    # pliegues anchos: cada uno con su cara de luz y su cara de sombra
    bordes = [-25, -17, -9, -1, 7, 15, 25]
    for q in range(len(bordes) - 1):
        a0, a1 = bordes[q], bordes[q + 1]
        med = (a0 + a1) / 2
        luz = [R(a0, -7), R(med, -7), R(med * 0.5, 16), R(a0 * 0.5, 16)]
        som = [R(med, -7), R(a1, -7), R(a1 * 0.5, 16), R(med * 0.5, 16)]
        poli(c, luz, (pliegue[0], pliegue[0], cuerpo[1]), f"pl{q}a")
        poli(c, som, (cuerpo[1], cuerpo[2], cuerpo[2]), f"pl{q}b")
        c.linea(R(a1, -7), R(a1 * 0.5, 16), pliegue[2], f"pl{q}b")
    for x in range(-24, 25): c.pon(*R(x, -7), cuerpo[0], "cabeza")
    # la boca abierta hacia arriba y la corona de dientes en el borde
    for yy in range(-3, 4):
        for xx in range(-24, 25):
            if (xx / 24) ** 2 + (yy / 3.6) ** 2 <= 1:
                c.pon(*R(xx, -9 + yy), (48, 22, 20) if yy < 1 else (70, 34, 28), "boca")
    for xx in range(-22, 23, 2):
        alto = 2 + (xx * 7) % 3
        for k in range(alto): c.pon(*R(xx, -6 - k), (84, 54, 46) if k == 0 else (54, 34, 30), "dientes")
    # los cuernos en media luna: desde las esquinas de la boca, arriba y hacia dentro
    for lado in (-1, 1):
        pts = [R(lado * 24, -8), R(lado * 28, -16), R(lado * 25, -26), R(lado * 17, -31)]
        mm = tubo(c, pts, 3.6, 0.8, cuerno, f"cuerno{lado}", n=40)
        for k in range(4, 34, 6):
            x, y, r, nx, ny = mm[k]
            c.pon(x + nx * (r - 0.8) * -lado, y + ny * (r - 0.8) * -lado, (204, 130, 116), f"cuerno{lado}")
    # púas de delante, largas y finas
    for (a, b) in [(R(24, -6), (95, 30)), (R(18, 6), (95, 52)), (R(12, 16), (86, 68))]:
        pua_(a, b, f"pua_d{int(a[0])}")
    # la duna de delante
    poli(c, [(0, 80), (0, 74), (16, 71), (36, 73), (58, 70), (78, 72), (96, 69), (96, 80)], T["arena"], "duna")
    for x in range(2, 94, 3): c.pon(x, 72 + (x % 2), T["arena"][0], "duna")
    # la nube de arena (macizas, sin contorno) y la nave diminuta a lo lejos para la escala
    def nube(x0, y0, rx, ry):
        for yy in range(-ry, ry + 1):
            for xx in range(-rx, rx + 1):
                d = (xx / rx) ** 2 + (yy / ry) ** 2
                if d <= 1: e.pon(x0 + xx, y0 + yy, (222, 200, 156) if d < 0.35 and yy < 0 else (204, 180, 136) if d < 0.75 else (184, 160, 116))
    for (x0, y0, rx, ry) in [(14, 70, 12, 5), (40, 72, 10, 4), (66, 70, 13, 5), (88, 72, 8, 4), (28, 66, 7, 3)]:
        nube(x0, y0, rx, ry)
    for (x, y) in [(84, 8), (83, 7), (85, 7)]: e.pon(x, y, (60, 48, 44))
    return e


# ---------------------------------------------------------------- EL KRAKEN (leviatán)
def kraken():
    c = lienzo(96, 80, "blanco")
    e = ConExtras(c)
    esc = ((70, 86, 124), (48, 60, 94), (30, 38, 64))
    vientre = ((120, 146, 150), (90, 114, 120), (62, 82, 90))
    aleta = ((140, 96, 160), (104, 66, 126), (70, 42, 88))
    boca = ((206, 96, 112), (156, 60, 82), (100, 34, 56))
    mar = ((70, 140, 124), (44, 102, 96), (28, 70, 70))
    espuma = (214, 236, 228)
    # el lomo que arquea fuera del agua a la derecha, con su cresta
    mm = tubo(c, [(64, 70), (70, 52), (82, 46), (92, 56), (95, 66)], 7, 5, esc, "lomo", n=50)
    for k in range(6, 46, 6):
        x, y, r, nx, ny = mm[k]
        bx, by = x - nx * r, y - ny * r
        poli(c, [(bx - 2, by + 1), (bx + 1, by - 1), (bx + 3 - nx * 9, by - 9 - ny * 2), (bx + 3, by + 2)], aleta, f"cresta_l{k}")
    # el barco de vela, entre el lomo y la cabeza
    md = ((150, 108, 66), (112, 78, 46), (76, 52, 32))
    vela = ((232, 226, 206), (196, 188, 166), (150, 142, 124))
    poli(c, [(52, 60), (68, 60), (65, 66), (55, 66)], md, "casco")
    c.linea((52, 60), (68, 60), (176, 138, 96), "casco")
    c.linea((59, 44), (59, 60), md[2], "palo"); c.linea((64, 47), (64, 60), md[2], "palo")
    poli(c, [(56, 45), (60, 44), (61, 52), (56, 53)], vela, "vela1"); poli(c, [(61, 48), (65, 47), (66, 55), (61, 55)], vela, "vela2")
    poli(c, [(54, 54), (59, 53), (59, 58), (55, 58)], vela, "vela3")
    # el cuello que sube del agua y la cabeza de dragón con las fauces abiertas hacia el barco
    m = tubo(c, [(22, 72), (18, 56), (22, 40), (32, 28)], 9, 7, esc, "cuello", n=60)
    # el vientre claro por el lado de dentro del cuello, con placas
    for k in range(4, 56, 4):
        x, y, r, nx, ny = m[k]
        for q in range(int(r * 0.55)):
            c.pon(x + nx * (r - 1 - q), y + ny * (r - 1 - q), vientre[1] if k % 8 else vientre[2], "cuello")
    # escamas: puntitos claros y oscuros
    for k in range(6, 58, 5):
        x, y, r, nx, ny = m[k]
        c.pon(x - nx * r * 0.4, y - ny * r * 0.4, esc[0], "cuello"); c.pon(x - nx * r * 0.1 + 1, y - ny * r * 0.1, esc[2], "cuello")
    # la cabeza: cráneo, morro superior alzado y mandíbula abierta hacia abajo
    elipse(c, 34, 26, 9, 7.5, esc, "craneo")
    # el interior de la boca: una cuña que nace en la comisura y se abre entre las dos mandíbulas; oscuro hacia la garganta
    # (solo hasta la mitad: por delante no hay carrillo y entre los dientes se ve el fondo)
    comisura = (40, 28.5)
    poli(c, [comisura, (51, 20.5), (49.5, 24), (47.5, 28), (47.5, 32), (49, 35)], boca, "fauces")
    for (x, y) in list(c.px):
        if c.px[(x, y)][1] != "fauces": continue
        d = math.hypot(x - comisura[0], y - comisura[1])
        c.pon(x, y, (64, 18, 34) if d < 4 else boca[2] if d < 8 else boca[1] if d < 13 else boca[0], "fauces")
    # la lengua, apoyada en la mandíbula de abajo
    poli(c, [(42, 31), (48, 33), (52, 36), (49, 36), (44, 34)], ((220, 124, 136), (184, 92, 108), (140, 62, 80)), "lengua")
    # mandíbula de arriba: el morro, con su borde de dentro de la comisura a la punta
    poli(c, [(34, 19), (46, 15), (55, 13), (59, 15), (58, 17), (50, 20), (43, 25), (40, 27), (36, 26)], esc, "morro")
    # mandíbula de abajo, abierta hacia abajo
    poli(c, [(40, 30), (46, 33), (52, 37), (55, 39), (54, 42), (46, 41), (38, 37), (35, 33)], esc, "mandibula")
    for x in range(40, 54): c.pon(x, 33 + (x - 40) * 0.55 + 3, vientre[2], "mandibula")      # la papada clara
    # la encía a lo largo del borde de dentro, en la parte abierta
    for (a_, b_) in [((50, 20), (58, 16)), ((48, 34), (55, 38))]:
        for k in range(9):
            f_ = k / 8
            c.pon(a_[0] + (b_[0] - a_[0]) * f_, a_[1] + (b_[1] - a_[1]) * f_, boca[1], "encia")
    # los dientes salen del borde de dentro de cada mandíbula, hacia la boca
    for (a, b, n_, hacia) in [((43, 25), (58, 17), 7, 1), ((42, 31), (54, 38), 6, -1)]:
        for k in range(n_):
            f_ = (k + 0.5) / n_
            x, y = a[0] + (b[0] - a[0]) * f_, a[1] + (b[1] - a[1]) * f_
            largo = 2 if k % 2 == 0 else 1
            for q in range(1, largo + 1): c.pon(x, y + q * hacia, (236, 232, 218) if q < largo else (204, 200, 186), "dientes")
    c.pon(54, 14, (24, 28, 44), "morro")                                              # el ollar
    for (dx, dy) in [(0, 0), (1, 0), (0, 1), (1, 1)]: c.pon(38 + dx, 22 + dy, (20, 24, 40), "craneo")
    c.pon(39, 22, (236, 246, 255), "_ojo"); c.pon(40, 22, (170, 210, 240), "_ojo")      # el ojo, frío
    c.linea((35, 20), (42, 19), esc[2], "craneo"); c.linea((35, 19), (42, 18), esc[0], "craneo")   # la ceja
    # las crestas de aletas violetas detrás de la cabeza y por el cuello: púas largas unidas por membrana
    # abanicos de membrana: varias púas que salen de una misma base, con la membrana entre ellas y el borde festoneado
    for (bx_, by_, a0, a1, largo, n_) in [(30, 22, -2.2, -1.5, 18, 4), (24, 32, -2.9, -2.2, 18, 4), (19, 46, -3.1, -2.6, 14, 3)]:
        pts = [(bx_ + 3, by_ + 3)]
        puntas = []
        for q in range(n_):
            a = a0 + (a1 - a0) * q / (n_ - 1)
            L = largo * (0.8 + 0.2 * math.sin(q * 1.7))
            puntas.append((bx_ + L * math.cos(a), by_ + L * math.sin(a)))
        for q, pt in enumerate(puntas):
            pts.append(pt)
            if q + 1 < n_:
                sig = puntas[q + 1]
                pts.append(((pt[0] + sig[0]) / 2 * 0.75 + bx_ * 0.25, (pt[1] + sig[1]) / 2 * 0.75 + by_ * 0.25))
        pts.append((bx_ - 3, by_ + 4))
        poli(c, pts, aleta, f"abanico{by_}")
        for pt in puntas:
            c.linea((bx_, by_), pt, aleta[2], f"abanico{by_}")
            c.pon(pt[0], pt[1], (186, 150, 206), f"abanico{by_}")
    for (a, b) in [((34, 18), (32, 6)), ((38, 17), (40, 8))]:                       # cuernos cortos
        c.linea(a, b, (190, 196, 210), f"cuerno{a[0]}")
    # el mar de tormenta: olas que suben alrededor del cuello y del lomo
    poli(c, [(0, 68), (10, 62), (20, 66), (30, 60), (40, 66), (52, 64), (64, 68), (76, 62), (88, 66), (96, 62), (96, 80), (0, 80)], mar, "mar")
    for (x0, x1, y) in [(0, 12, 63), (16, 34, 61), (38, 54, 65), (60, 80, 63), (84, 96, 63)]:
        for x in range(x0, x1): c.pon(x, y + int(math.sin(x * 0.6)), (150, 200, 184), "mar")
    for x in range(2, 96, 5): c.pon(x, 72 + (x % 3), mar[0], "mar")
    # una ola que rompe por delante, a la izquierda, tapando la base del cuello
    ola = ((92, 168, 146), (60, 128, 114), (38, 90, 84))
    poli(c, [(0, 80), (0, 66), (8, 60), (18, 56), (28, 58), (34, 63), (30, 64), (24, 62), (20, 66), (30, 72), (44, 80)], ola, "ola")
    for (x, y) in [(8, 60), (12, 58), (16, 57), (20, 56), (24, 57), (28, 58), (31, 60), (33, 62)]:
        c.pon(x, y, (214, 238, 228), "ola"); c.pon(x, y + 1, (170, 214, 200), "ola")
    # espuma y salpicaduras, la lluvia y un rayo al fondo (sin contorno)
    for (x, y) in [(12, 58), (14, 56), (28, 56), (30, 58), (8, 60), (32, 60), (62, 64), (66, 62), (72, 60), (90, 58), (92, 60), (46, 62), (50, 61)]:
        e.pon(x, y, espuma); e.pon(x + 1, y + 1, (170, 214, 200))
    for (x, y) in [(44, 4), (70, 10), (80, 2), (12, 4), (88, 20), (60, 26), (6, 30)]:
        e.pon(x, y, (140, 160, 170)); e.pon(x - 1, y + 2, (110, 128, 140))
    for (x, y) in [(78, 2), (77, 4), (78, 5), (76, 7), (75, 9), (76, 10), (74, 12)]: e.pon(x, y, (250, 246, 200))
    return e


# ---------------------------------------------------------------- EL DRAGÓN DE LA PODREDUMBRE
def podredumbre():
    c = lienzo(96, 80, "ambar")
    e = ConExtras(c)
    s_ = 79
    piel = ((86, 96, 90), (62, 70, 66), (42, 48, 46))
    carne = ((156, 74, 54), (116, 50, 40), (78, 32, 30))
    hueso = ((224, 206, 160), (180, 160, 116), (126, 110, 78))
    memb = ((132, 66, 54), (98, 46, 42), (66, 30, 30))
    boca = ((176, 70, 78), (128, 44, 56), (84, 24, 36))
    import random
    rr = random.Random(7)

    def jirones(x0, x1, y_top, largo_max, pieza):
        """carne que cuelga a tiras desde una línea"""
        for x in range(x0, x1, 2):
            largo = rr.randint(2, largo_max)
            for k in range(largo):
                c.pon(x + (k > largo * 0.6 and x % 4 == 0), y_top + k, carne[1] if k < largo - 1 else carne[2], pieza)
            c.pon(x + 1, y_top, carne[0], pieza)

    def ala(raiz, codo, puntas, t, pieza):
        """ala de membrana calada: la membrana festoneada, llena de agujeros, con garfios en las puntas"""
        pts = [raiz, codo]
        for q, pt in enumerate(puntas):
            pts.append(pt)
            if q + 1 < len(puntas):
                sig = puntas[q + 1]
                mx_, my_ = (pt[0] + sig[0]) / 2, (pt[1] + sig[1]) / 2
                pts.append((mx_ + (codo[0] - mx_) * 0.3, my_ + (codo[1] - my_) * 0.3))
        pts.append((raiz[0] - 4, raiz[1] + 8))
        poli(c, pts, t, pieza)
        # agujeros: el tejido podrido deja una red
        celdas = [(rr.uniform(min(p[0] for p in pts), max(p[0] for p in pts)), rr.uniform(min(p[1] for p in pts), max(p[1] for p in pts))) for _ in range(70)]
        for (hx, hy) in celdas:
            rad = rr.uniform(1.2, 2.3)
            for yy in range(int(hy - rad), int(hy + rad) + 1):
                for xx in range(int(hx - rad), int(hx + rad) + 1):
                    if math.hypot(xx - hx, yy - hy) < rad and (xx, yy) in c.px and c.px[(xx, yy)][1] == pieza:
                        del c.px[(xx, yy)]
        c.linea(raiz, codo, hueso[1], pieza + "_hueso")
        for pt in puntas:
            c.linea(codo, pt, memb[0], pieza + "_dedo")
            for (dx, dy) in [(0, -1), (1, -2), (2, -2)]: c.pon(pt[0] + dx, pt[1] + dy, hueso[0], pieza + "_garfio")
        for (dx, dy) in [(0, -1), (0, -2), (1, -3), (2, -3)]: c.pon(codo[0] + dx, codo[1] + dy, hueso[0], pieza + "_garfio")

    # ala de atrás, alzada
    ala((40, 34), (30, 10), [(8, 4), (6, 18), (12, 28)], oscuro(memb, 0.78), "ala_t")
    # la cola, larga hasta el suelo, con ganchos de hueso
    m = tubo(c, [(28, 52), (16, 58), (8, 68), (4, 78)], 7, 2, piel, "cola", n=50)
    for k in range(6, 46, 10):
        x, y, r, nx, ny = m[k]
        bx, by = x - nx * r, y - ny * r
        tx, ty = ny, -nx                     # hacia la punta de la cola
        miembro(c, [(bx, by), (bx - nx * 3 + tx * 1, by - ny * 3 + ty * 1), (bx - nx * 3.5 + tx * 3.5, by - ny * 3.5 + ty * 3.5)], [2.2, 1.3], hueso, f"gancho_c{k}")
    # patas de atrás
    miembro(c, [(34, 56), (28, 66), (32, 72), (30, s_ - 1)], [8, 5, 4], oscuro(piel, 0.8), "pata_tl")
    miembro(c, [(40, 58), (36, 68), (40, 73), (38, s_ - 1)], [9, 6, 4], piel, "pata_t")
    for k, dx in enumerate((2, 4, 6)): c.linea((38, s_ - 1), (38 + dx, s_ - 2 - (k == 1)), hueso[0], f"uña_t{k}")
    # el cuerpo, encorvado: grupa baja, cruz alta, pecho hondo
    elipse(c, 42, 50, 18, 12, piel, "cuerpo")
    elipse(c, 58, 46, 12, 13, piel, "pecho")
    # el vientre con el resplandor verde del efluvio
    for x in range(30, 70):
        for y in range(50, 64):
            if (x, y) in c.px and c.px[(x, y)][1] in ("cuerpo", "pecho") and (x, y + 2) not in c.px:
                c.pon(x, y, (128, 200, 120), c.px[(x, y)][1])
                if (x, y - 1) in c.px: c.pon(x, y - 1, (88, 150, 94), c.px[(x, y - 1)][1])
                if (x, y - 2) in c.px and x % 3: c.pon(x, y - 2, (70, 116, 80), c.px[(x, y - 2)][1])
    # la carne podrida color óxido por encima de todo, colgando a jirones
    poli(c, [(26, 46), (34, 38), (48, 36), (62, 34), (70, 40), (68, 48), (52, 46), (36, 50)], carne, "manto")
    jirones(28, 70, 44, 9, "jiron")
    jirones(30, 46, 50, 6, "jiron_g")
    for (x, y) in [(40, 40), (50, 38), (58, 37), (44, 44)]:        # nervios oscuros y pústulas
        c.pon(x, y, carne[2], "manto"); c.pon(x + 1, y + 1, (196, 110, 84), "manto")
    # ganchos de hueso por el lomo
    for k, x in enumerate(range(30, 70, 6)):
        y = 40 - (8 if 44 < x < 64 else 4) + (k % 2)
        miembro(c, [(x, y + 3), (x - 1, y - 2), (x + 3, y - 4)], [2.4, 1.4], hueso, f"gancho_l{k}")
    # la pata delantera lejana y la cercana, gruesas, con garras curvas
    miembro(c, [(62, 54), (66, 64), (64, 72), (66, s_ - 1)], [8, 6, 4], oscuro(piel, 0.8), "pata_dl")
    miembro(c, [(56, 56), (60, 66), (58, 72), (61, s_ - 1)], [9, 7, 5], piel, "pata_d")
    jirones(56, 64, 56, 6, "jiron_p")
    for k, (dx, dy) in enumerate([(3, -1), (5, 0), (6, 2)]):
        c.linea((62, s_ - 1), (62 + dx, s_ - 1 + dy - 2), hueso[0], f"garra{k}"); c.pon(62 + dx + 1, s_ - 1 + dy - 1, hueso[1], f"garra{k}")
    # el cuello bajo y la cabeza hacia delante, rugiendo
    tubo(c, [(60, 40), (66, 42), (70, 44)], 7.5, 6.5, piel, "cuello", n=20)
    jirones(56, 72, 44, 8, "jiron_c")
    # la mandíbula de fuera, muy abierta hacia abajo, con sus dientes
    poli(c, [(66, 48), (80, 58), (92, 64), (88, 66), (78, 63), (66, 54)], oscuro(piel, 0.95), "mand_fuera")
    for x in range(68, 89, 3): c.linea((x, 60 + (x - 74) * 0.15), (x + 1, 56 + (x - 74) * 0.15), (234, 222, 190), "mand_fuera")
    jirones(68, 86, 59, 5, "jiron_m")
    # el fondo de la boca
    poli(c, [(66, 44), (86, 40), (87, 58), (68, 52)], ((96, 30, 40), (70, 20, 30), (48, 12, 22)), "garganta")
    # la mandíbula de dentro, que asoma hacia delante entre las otras dos, con su fila de dientes
    poli(c, [(68, 47), (84, 47), (87, 50), (84, 52), (69, 51)], boca, "mand_dentro")
    for x in range(72, 87, 2): c.pon(x, 46, (240, 230, 200), "mand_dentro"); c.pon(x, 45, (220, 208, 176), "mand_dentro") if x % 4 == 0 else None
    # el cráneo, alzado, cubierto de carne, con los colmillos largos y curvos colgando
    poli(c, [(64, 38), (72, 31), (84, 28), (93, 29), (91, 32), (80, 38), (66, 44)], carne, "craneo")
    for (x, y) in [(70, 36), (76, 33), (82, 33), (86, 35)]: c.pon(x, y, carne[2], "craneo")
    for k, x in enumerate(range(68, 91, 3)):
        largo = max(2, (7 if k % 2 == 0 else 5) - k // 3)
        yb = 41 - (x - 68) * 0.38
        c.linea((x, yb), (x - 1, yb + largo), (240, 230, 200), "colmillos"); c.pon(x - 1, yb + largo + 1, (200, 186, 150), "colmillos")
    # hilos de baba y carne entre las mandíbulas
    for (x, y0, y1) in [(80, 44, 57), (74, 46, 53)]:
        for y in range(y0, y1):
            if y % 4 != 2: c.pon(x + (y > (y0 + y1) / 2), y, (190, 140, 140), "baba")
    # ganchos sobre el cráneo y los orbes amarillos que brillan (los ojos falsos): dos grandes y uno pequeño
    for (x, y) in [(68, 36), (74, 32), (80, 30)]:
        miembro(c, [(x, y), (x - 2, y - 3), (x + 1, y - 6)], [2.2, 1.3], hueso, f"gancho_cab{x}")
    for (ox, oy, rad) in [(77, 34, 2), (83, 33, 2), (72, 36, 1.2)]:
        elipse(c, ox, oy, rad, rad * 0.9, ((255, 240, 160), (255, 200, 74), (226, 142, 40)), f"orbe{ox}")
    # ala de delante, alzada hacia atrás
    ala((52, 34), (60, 8), [(88, 6), (90, 18), (80, 28)], memb, "ala_d")
    # el brillo de los orbes, el efluvio y el resplandor verde en el suelo (sin contorno)
    for (ox, oy) in [(77, 34), (83, 33)]:
        for (dx, dy) in [(-3, 0), (3, 0), (0, -3), (2, -2), (-2, -2)]: e.pon(ox + dx, oy + dy, (255, 210, 110))
    verde = [(130, 210, 120), (100, 176, 100), (160, 226, 140)]
    for (x0, y0) in [(93, 66), (90, 70), (36, 30), (48, 28), (70, 26), (20, 50)]:
        for (dx, dy) in [(0, 0), (1, 0), (0, -1), (1, -2), (2, -1)]:
            e.pon(x0 + dx, y0 + dy, verde[(dx + dy) % 3])
    for x in range(24, 76, 3): e.pon(x, s_, verde[1]); e.pon(x + 1, s_, verde[0])
    return e
