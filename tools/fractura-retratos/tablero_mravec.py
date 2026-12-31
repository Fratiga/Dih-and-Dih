"""La Satrapía de Mravec en el tablero: seis fotogramas por tropa (ocho los voladores), con tablero_anim.py.
Insectos del desierto: las hormigas marchan rígidas y en fila, el escarabajo carga pesado moviendo las patas de tres en
tres, la mantis se mece despacio, el hombre serpiente repta, el grillo topo escarba y los voladores zumban.
Uso: python tablero_mravec.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tropas_px import PAL
import efectos as EF
from brurland_tablero import pata

FAC = "mravec"
OJO = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
PAL.update({"(": (112, 98, 124), ")": (66, 56, 78), "[": (150, 72, 46), "]": (94, 42, 30), "{": (124, 172, 92), "}": (72, 112, 58),
            ";": (232, 172, 62), ":": (168, 110, 32), ",": (198, 172, 122), "'": (140, 116, 80), '"': (176, 242, 84),
            "`": (54, 62, 88), "_": (30, 34, 52), "-": (238, 198, 62)})

# --------------------------------------------------------------------------------------------- herramientas de insecto
RAMPAS = {   # (brillo, luz, base, sombra, oscuro) de cada quitina
    "morada": ((176, 162, 190), (134, 118, 150), (104, 90, 120), (70, 60, 86), (42, 36, 54)),
    "roja": ((214, 120, 80), (176, 86, 54), (140, 62, 40), (96, 40, 28), (58, 24, 18)),
    "verde": ((176, 222, 120), (130, 180, 92), (92, 140, 70), (60, 100, 50), (34, 62, 32)),
    "verde_osc": ((110, 150, 90), (76, 112, 64), (56, 86, 50), (38, 60, 36), (22, 36, 24)),
    "azul": ((120, 140, 178), (80, 96, 132), (56, 66, 96), (36, 42, 66), (20, 24, 40)),
    "parda": ((222, 196, 146), (190, 160, 112), (150, 122, 82), (110, 86, 58), (66, 50, 34)),
    "crema": ((240, 234, 220), (212, 204, 190), (176, 166, 152), (132, 122, 112), (84, 76, 72)),
    "negra": ((90, 84, 96), (60, 56, 66), (42, 38, 48), (28, 24, 32), (16, 14, 20)),
    "amarilla": ((252, 226, 120), (238, 198, 62), (204, 156, 40), (150, 106, 26), (96, 64, 16)),
    "turquesa": ((150, 230, 214), (90, 190, 176), (60, 150, 140), (36, 104, 100), (20, 64, 62)),
    "ambar": ((255, 230, 150), (240, 188, 72), (200, 140, 40), (150, 96, 24), (96, 56, 12))}

PAL.update({"<": (222, 158, 88), ">": (156, 96, 46), "~": (96, 56, 28)})      # bronce

# --------------------------------------------------------------------------------------------- armas de la satrapía
def lanza_satrapia(c, culo, punta, ang, hoja=5, pieza="arma", granada=True, cinta=False):
    """la lanza de la guardia: asta oscura, hoja ancha de acero en forma de hoja de laurel, el collar de oro y la granada
    de oro en el regatón; los jinetes llevan además el banderín del bando"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    asta(c, culo, punta, "W", "w", pieza)
    c.pon(punta[0], punta[1], "G", pieza); c.pon(punta[0] - ux, punta[1] - uy, "j", pieza)
    for k in range(1, hoja + 1):
        x, y = punta[0] + ux * k, punta[1] + uy * k
        c.pon(x, y, "H" if k < hoja else "S", pieza)
        if 1 < k <= hoja * 0.6 + 1: c.pon(x + vx, y + vy, "s", pieza); c.pon(x - vx, y - vy, "H", pieza)
        elif 1 < k < hoja: c.pon(x + vx * 0.6, y + vy * 0.6, "S", pieza)
    if granada:
        gx, gy = culo[0] - ux, culo[1] - uy
        c.pon(gx, gy, "G", pieza); c.pon(gx + vx, gy + vy, "j", pieza); c.pon(gx - vx, gy - vy, "g", pieza); c.pon(gx - ux, gy - uy, "j", pieza)
    if cinta:
        bx, by = punta[0] - ux * 2, punta[1] - uy * 2
        for k in range(4):
            for j in range(3 - k * 0.7 > 0 and int(3 - k * 0.7) or 1):
                c.pon(bx - ux * k + vx * (j + 1), by - uy * k + vy * (j + 1), "T" if j == 0 else "t", "_cinta")

def taka(c, m, pieza="escudo"):
    """el escudo de media luna de la satrapía, de mimbre con el borde de bronce: dos cuernos arriba y el umbo de oro"""
    x, y = m
    pts = [(x - 1, y - 8), (x + 1.5, y - 3), (x + 4, y - 8), (x + 4.5, y - 2), (x + 4, y + 4), (x + 1.5, y + 7), (x - 1, y + 4), (x - 1.5, y - 2)]
    c.poli(pts, "'", pieza, lambda px, py: "<" if px <= x - 1 or px >= x + 4 else ("'" if py % 3 else ">"))
    c.pon(x + 1.5, y + 1, "g", pieza); c.pon(x + 1.5, y + 2, "j", pieza)

def khanjar(c, mano, ang, pieza="arma"):
    """la daga curva de la satrapía: hoja ancha que se curva hacia arriba en la punta, guarda y pomo de oro"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    c.pon(mano[0] - ux, mano[1] - uy, "G", pieza); c.pon(mano[0] - ux * 2, mano[1] - uy * 2, "g", pieza)
    c.pon(mano[0] + ux + vx, mano[1] + uy + vy, "j", pieza); c.pon(mano[0] + ux - vx, mano[1] + uy - vy, "j", pieza)
    for k in range(2, 9):
        cv = 0.045 * (k - 1) ** 2
        x, y = mano[0] + ux * k + vx * cv, mano[1] + uy * k + vy * cv
        c.pon(x, y, "H" if k < 8 else "S", pieza)
        if k < 7: c.pon(x - vx, y - vy, "S", pieza)

def cetro_oro(c, base, top, pieza="arma", media_luna=False):
    """báculo o cetro de oro con anillos y el ámbar arriba; el del sacerdote sostiene el ámbar en una media luna"""
    c.linea(base, top, "G", pieza); c.linea((base[0] + 1, base[1]), (top[0] + 1, top[1]), "j", pieza)
    for t in (0.25, 0.5, 0.75):
        x, y = base[0] + (top[0] - base[0]) * t, base[1] + (top[1] - base[1]) * t
        c.pon(x, y, "g", pieza); c.pon(x + 1, y, "G", pieza)
    if media_luna:
        tx, ty = top
        for (dx, dy) in ((-3, -3), (-3, -2), (-2, -1), (-1, 0), (0, 0), (1, 0), (2, -1), (3, -2), (3, -3)): c.pon(tx + dx, ty + dy, "g" if dx < 0 else "G", pieza)
        ovalo(c, tx, ty - 3, 1.6, 1.6, "ambar", "ambar")
    else:
        ovalo(c, top[0], top[1] - 1, 1.8, 1.8, "ambar", "ambar"); c.pon(top[0], top[1] + 1, "j", pieza)

def ovalo(c, cx, cy, rx, ry, rampa, pieza, rayas=None, rot=0.0):
    """un segmento de quitina redondo, con su luz arriba a la izquierda, su sombra y el brillo; rot lo inclina"""
    R = RAMPAS[rampa]; ca, sa = math.cos(rot), math.sin(rot)
    for y in range(int(cy - max(rx, ry)) - 1, int(cy + max(rx, ry)) + 2):
        for x in range(int(cx - max(rx, ry)) - 1, int(cx + max(rx, ry)) + 2):
            dx, dy = x - cx, y - cy
            u, v = (dx * ca + dy * sa) / rx, (-dx * sa + dy * ca) / ry
            d = u * u + v * v
            if d > 1: continue
            l = -(u * 0.55 + v * 0.8) + (1 - d) * 0.35
            k = 0 if l > 0.75 else 1 if l > 0.25 else 2 if l > -0.3 else 3 if l > -0.75 else 4
            if rayas and int(round(u * rayas[0] + 50)) % rayas[1] == 0 and d < 0.92: k = min(4, k + 1)
            c.pon(x, y, R[k], pieza)

def pata_art(c, puntos, anchos, rampa, pieza, pua=True):
    """pata de insecto articulada: cada tramo con su sombra, una púa en cada junta y el pie fino"""
    R = RAMPAS[rampa]
    for (a, b), w in zip(zip(puntos, puntos[1:]), anchos): c.tramo(a, b, w, R[2], R[3], pieza)
    if pua:
        for (x, y) in puntos[1:-1]: c.pon(x - 1, y + 1, R[4], pieza); c.pon(x, y, R[1], pieza)
    x, y = puntos[-1]; c.pon(x + 1, y, R[4], pieza)

def piernas_jinete(c, cadera, rodilla, pie, rampa="morada", lejos=None):
    """las patas de la guerrera montada: el muslo hacia delante sobre el lomo y la pantorrilla colgando por el costado;
    la pata del otro lado (lejos) asoma un poco más atrás y más oscura"""
    R = RAMPAS[rampa]
    if lejos:
        (r2, p2) = lejos
        c.tramo(cadera, r2, 2.4, R[3], R[4], "pierna_t"); c.tramo(r2, p2, 1.8, R[3], R[4], "pierna_t")
    pata_art(c, [cadera, rodilla, pie], [3, 2.2], rampa, "pierna_d")

def antenas(c, base, largo, color, sube=-1.0, pieza="antena", pompon=None):
    """dos antenas que salen de la frente hacia delante y arriba"""
    for k, (dx, dy) in enumerate(((0, 0), (-3, 1))):           # separadas: la de atrás sale más atrás y más tumbada
        x0, y0 = base[0] + dx, base[1] + dy
        p1 = (x0 + largo * 0.4 - k * 2, y0 + largo * sube * 0.6); p2 = (x0 + largo * 0.85 - k * 4, y0 + largo * sube * (0.9 - k * 0.25))
        c.linea((x0, y0), p1, color, pieza + str(k)); c.linea(p1, p2, color, pieza + str(k))
        if pompon: c.pon(p2[0], p2[1], pompon, pieza + str(k)); c.pon(p2[0] + 1, p2[1], pompon, pieza + str(k))

def gaster(c, p, col, som, tam=(5, 4), atras=7, raya=None):
    """el abdomen de hormiga (o de avispa) detrás de la cadera, con su pecíolo"""
    cx, cy = p["cadera"]; gx, gy = cx - atras, cy - 1
    c.linea((cx - 2, cy - 1), (gx + 3, gy), som, "peciolo")
    pts = [(gx + math.cos(t) * tam[0] - 1, gy + math.sin(t) * tam[1] + 1) for t in [k * math.pi / 8 for k in range(16)]]       # un óvalo, no una caja
    c.poli(pts, col, "gaster", lambda x, y: (raya if raya and (x - gx) % 3 == 0 and y > gy - tam[1] + 1 else (col if y < gy else som)))
    c.pon(gx - tam[0] + 2, gy - 1, "P" if col not in ("{",) else '"', "_brillo")

def torso_insecto(col, som):
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 3, cy), (cx + 2, cy - 1), (nx + 3, ny + 3), (nx + 2, ny), (nx - 2, ny), (nx - 4, ny + 3)], col, "torso", lambda x, y: col if x < (cx + nx) / 2 else som)
        for k in range(2):
            y = ny + 3 + k * 3; c.linea((nx - 3 + k, y), (nx + 2 + k, y), som, "_segmento")
    return t

CABEZA_HORMIGA = [".kkkkk....",
                  "k(((()k...",
                  "k((((()k..",
                  "k((o(())k.",
                  "k((((()))k",
                  ".k((()))k.",
                  "..kk))k,k.",
                  "....k,,,k.",
                  ".....kkk.."]

# --------------------------------------------------------------------------------------------- el muñeco de insecto erguido
def insecto(spec):
    """un insecto erguido: patas articuladas, abdomen ovalado detrás, tórax de dos segmentos, cabeza a medida y los brazos
    que se doblan solos hacia la mano (ik); las poses, como en a_pie"""
    fotos = {}
    w, h = spec.get("lienzo", (W, H))
    R = spec["rampa"]; RP = spec.get("rampa_pata", R); RB = spec.get("rampa_brazo", RP)
    for f in FOTOS:
        p = dict(BASE); p.update(spec["poses"].get(f, {}))
        e = spec.get("escala", 1.0)
        esc = lambda v: (round(20 + (v[0] - 20) * e), round(37 + (v[1] - 37) * e))
        p = {k: esc(v) for k, v in p.items()}
        if "desplaza" in spec: p = {k: mas(v, spec["desplaza"]) for k, v in p.items()}
        mt, md = map(esc, spec["manos"][f])
        if "desplaza" in spec: mt, md = mas(mt, spec["desplaza"]), mas(md, spec["desplaza"])
        c = Lienzo(w, h, spec["ojo"], EQ); c.fuerte = ("brazo", "mano", "arma", "pata_d", "escudo", "garfio")
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        g = spec.get("grueso", 0)
        if not spec.get("sin_piernas"):
            pata_art(c, [p["cadera"], p["rodilla_t"], p["pie_t"]], [2.6 + g, 2 + g], RP, "pata_t")
        if "capa" in spec: spec["capa"](c, p, f)
        if "abdomen" in spec:
            ab = spec["abdomen"]; ox, oy = ab["pos"]
            ovalo(c, cx + ox * e, cy + oy * e, ab["rx"] * e, ab["ry"] * e, ab.get("rampa", R), "abdomen", ab.get("rayas"), ab.get("rot", 0.3))
        hombro_t = (round(nx + (cx - nx) * 0.35 - 2 * e), round(ny + (cy - ny) * 0.35))
        hombro_d = (round(nx + (cx - nx) * 0.35 + 1 * e), round(ny + (cy - ny) * 0.35))
        L = 5.5 * e; ab_ = max(1.5, 2.6 + spec.get("grueso_brazo", 0))
        if spec.get("brazos", True):
            # el codo de atrás hacia delante: el brazo cuelga pegado al cuerpo (doblado atrás hacía joroba)
            brazo(c, hombro_t, ik(hombro_t, mt, L, L, spec.get("flex_t", -1)), mt, RAMPAS[RB][2], RAMPAS[RB][3], "brazo_t", RAMPAS[RB][4], ab_)
        if spec.get("arma_detras"): spec["arma"](c, p, f, mt, md)
        if "torso" in spec: spec["torso"](c, p, f)
        else:
            tx, ty = nx + (cx - nx) * 0.68, ny + (cy - ny) * 0.68
            ovalo(c, tx, ty, 3.4 * e, 4.2 * e, R, "torax_b")
            ovalo(c, nx + (cx - nx) * 0.28, ny + (cy - ny) * 0.28 + 1, 3.0 * e, 3.4 * e, R, "torax")
        if not spec.get("sin_piernas"):
            pata_art(c, [p["cadera"], p["rodilla_d"], p["pie_d"]], [2.8 + g, 2.2 + g], RP, "pata_d")
        spec["cabeza"](c, p, f)
        if not spec.get("arma_detras") and "arma" in spec: spec["arma"](c, p, f, mt, md)
        if spec.get("brazos", True):
            brazo(c, hombro_d, ik(hombro_d, md, L, L, 1), md, RAMPAS[RB][1], RAMPAS[RB][3], "brazo_d", RAMPAS[RB][4], ab_)
        if "encima" in spec: spec["encima"](c, p, f)
        fotos[f] = c.imagen()
    return fotos

def cabeza_hormiga(rampa, ojo_x=2, mandibula="crema", largo_mand=3):
    def cab(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx + 1, ny - 4
        ovalo(c, hx, hy, 3.6, 3.2, rampa, "cabeza", rot=0.2)
        c.pon(hx + ojo_x, hy - 1, "o", "ojo"); c.pon(hx + ojo_x - 1, hy - 1, "o", "ojo")
        abre = 1 if f in ("a1", "a2") else 0
        M = RAMPAS[mandibula]
        c.linea((hx + 3, hy + 1), (hx + 3 + largo_mand, hy + 1 - abre), M[1], "mandibula"); c.linea((hx + 3, hy + 2), (hx + 3 + largo_mand, hy + 2 + abre), M[3], "mandibula")
        c.pon(hx + 3 + largo_mand, hy + 1 - abre, M[0], "mandibula")
    return cab

# --------------------------------------------------------------------------------------------- Guerrera del Panal
def guerrera():
    """Guerrera del Panal (su retrato): hormiga soldado morada de cabeza ancha con cuatro cuernos curvos y colmillos
    claros; cuatro brazos: los de arriba empuñan la lanza, los de abajo el escudo de quitina parda. Marcha rígida; ataca
    de estocada con todo el cuerpo."""
    base = cabeza_hormiga("morada", 2, "crema", 3)
    def cabeza(c, p, f):
        base(c, p, f)
        nx, ny = p["cuello"]; hx, hy = nx + 1, ny - 4
        C = RAMPAS["parda"]
        # de perfil se ven dos de sus cuatro cuernos: suben y se curvan hacia atrás, separados
        for k, (dx, ln) in enumerate(((-2, 7), (2, 8))):
            x0, y0 = hx + dx, hy - 2
            pts = [(x0, y0), (x0 + (0 if k else -1), y0 - ln * 0.6), (x0 - 3 + k, y0 - ln)]
            c.linea(pts[0], pts[1], C[1], "cuerno%d" % k); c.linea(pts[1], pts[2], C[2], "cuerno%d" % k); c.pon(pts[2][0], pts[2][1], C[0], "cuerno%d" % k)
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 9, mt[1] - uy * 9); punta = (md[0] + ux * 5, md[1] + uy * 5)
        lanza_satrapia(c, culo, punta, a, 6)
        tip = (punta[0] + ux * 6, punta[1] + uy * 6)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 11)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
    def encima(c, p, f):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        hb = (round(nx + (cx - nx) * 0.62 + 1), round(ny + (cy - ny) * 0.62))
        # los cuatro brazos a la vez: mientras los de arriba clavan la lanza, los de abajo estampan el escudo
        m = mas(hb, ({"a0": 3, "a1": 7, "a2": 6}.get(f, 5), 2))
        brazo(c, hb, ik(hb, m, 3.5, 3.5, 1), m, RAMPAS["morada"][1], RAMPAS["morada"][3], "brazo_b", RAMPAS["morada"][4], 2)
        taka(c, (m[0] + 1, m[1]))
        if f == "a1": EF.impacto(c, m[0] + 5, m[1] + 1, 3)
    return insecto({"ojo": OJO("#ffb03a"), "lienzo": (48, 40), "desplaza": (4, 0), "rampa": "morada", "abdomen": {"pos": (-7, -2), "rx": 5.5, "ry": 4.2, "rayas": (6, 3)},
                    "cabeza": cabeza, "arma": arma, "encima": encima, "poses": CUERPO_ESTOCADA,
                    "manos": {"idle": ((22, 25), (26, 20)), "w1": ((22, 26), (26, 21)), "w2": ((21, 25), (25, 20)),
                              "a0": ((16, 25), (21, 23)), "a1": ((22, 24), (29, 22)), "a2": ((25, 24), (32, 22))}})

# --------------------------------------------------------------------------------------------- Lancera del Panal
def lancera():
    """Lancera del Panal (su retrato): hormiga soldado roja, flaca y alta, de antenas acodadas y mandíbulas largas como
    picas; la pica en horizontal. Avanza a pasos cortos y secos; la estocada sale recta, con las mandíbulas abiertas."""
    base = cabeza_hormiga("roja", 2, "roja", 5)
    def cabeza(c, p, f):
        base(c, p, f)
        nx, ny = p["cuello"]; hx, hy = nx + 1, ny - 4
        R = RAMPAS["roja"]
        for k, dx in enumerate((0, -2)):                                  # antenas acodadas: suben y se doblan hacia delante
            a = (hx + dx, hy - 2); b = (hx + dx - 1, hy - 8 + k); c2 = (hx + dx + 5, hy - 11 + k)
            c.linea(a, b, R[3], "antena%d" % k); c.linea(b, c2, R[2], "antena%d" % k)
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 13, mt[1] - uy * 13); punta = (md[0] + ux * 6, md[1] + uy * 6)
        lanza_satrapia(c, culo, punta, a, 7)
        tip = (punta[0] + ux * 7, punta[1] + uy * 7)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12)
        if f == "a2":
            EF.impacto(c, tip[0] + 1, tip[1], 4)
            for (dx, s_) in ((-6, 3), (3, 4)): EF.humo(c, (p["cadera"][0] + dx, 37), 2, semilla=s_, cols=((206, 180, 140), (160, 134, 100), (110, 90, 66)), fuerza=150)   # cae y levanta arena
    # el salto de insecto: se agacha sobre las patas, sale por el aire con ellas recogidas y cae clavando la pica
    POS = dict(CUERPO_ESTOCADA); POS["idle"] = dict(cuello=(21, 16))
    POS["a0"] = dict(cadera=(19, 30), cuello=(19, 21), rodilla_t=(15, 33), pie_t=(12, 37), rodilla_d=(24, 33), pie_d=(25, 37))
    POS["a1"] = dict(cadera=(22, 23), cuello=(26, 14), rodilla_t=(17, 26), pie_t=(14, 30), rodilla_d=(26, 27), pie_d=(27, 31))
    POS["a2"] = dict(cadera=(23, 29), cuello=(27, 20), rodilla_t=(17, 33), pie_t=(13, 37), rodilla_d=(28, 32), pie_d=(31, 37))
    return insecto({"ojo": OJO("#ffb03a"), "lienzo": (48, 40), "desplaza": (4, 0), "rampa": "roja", "abdomen": {"pos": (-6, -2), "rx": 4.6, "ry": 3.6, "rayas": (6, 3)}, "grueso": -0.4,
                    "cabeza": cabeza, "arma": arma, "poses": POS,
                    "manos": {"idle": ((20, 24), (25, 23)), "w1": ((20, 25), (25, 24)), "w2": ((19, 24), (24, 23)),
                              "a0": ((15, 29), (21, 28)), "a1": ((22, 18), (29, 17)), "a2": ((25, 26), (32, 25))}})

# --------------------------------------------------------------------------------------------- Escupidor de ácido
def escupidor():
    """Escupidor de ácido (su retrato): casi todo es su abdomen enorme, redondo, verde oscuro y rayado con motas que
    brillan; delante, la cabeza pequeña de ojos verdes y la boca que gotea. Anda arrastrando la panza sobre patas cortas;
    echa la cabeza atrás y escupe un salivazo de ácido que cae y salpica."""
    AG = dict(cadera=(22, 30), cuello=(29, 27), rodilla_t=(19, 33), pie_t=(17, 37), rodilla_d=(27, 33), pie_d=(29, 37))
    POS = {"idle": AG, "w1": dict(AG, rodilla_d=(29, 33), pie_d=(32, 37), pie_t=(15, 37)), "w2": dict(AG, rodilla_t=(23, 33), pie_t=(25, 37), rodilla_d=(24, 33), pie_d=(22, 37)),
           "a0": dict(AG, cuello=(27, 25)), "a1": dict(AG, cuello=(31, 27)), "a2": dict(AG, cuello=(31, 28))}
    def torso(c, p, f):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        ovalo(c, cx - 4, cy - 7, 11, 9, "verde_osc", "abdomen", rayas=(5, 3), rot=0.1)
        for (dx, dy) in ((-9, -10), (-5, -13), (-1, -9), (-7, -5), (1, -13)): c.pon(cx + dx, cy + dy, '"', "_motas")
    def cabeza(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx + 1, ny
        ovalo(c, hx, hy, 3.4, 2.8, "verde", "cabeza")
        c.pon(hx + 2, hy - 1, "o", "ojo"); c.pon(hx, hy - 1, "o", "ojo")
        for k in range(2): EF.fx(c, hx + 3, hy + 2 + k, ((236, 255, 160), (190, 240, 70), (120, 176, 40))[1], 230 - k * 60)            # la baba de ácido
        if f == "a1":                                   # la bola de ácido sale de la boca
            EF.brillo(c, (hx + 6, hy - 1), 2.5, (236, 255, 160), 230)
            for (dx, dy) in ((5, 0), (6, -1), (7, -1), (6, 0)): EF.fx(c, hx + dx, hy + dy, ((236, 255, 160), (190, 240, 70), (120, 176, 40))[1])
        if f == "a2":                                   # el chorro en arco y la salpicadura
            for t in range(10):
                x, y = hx + 6 + t, hy - 1 + t * t * 0.08
                EF.fx(c, x, y, ((236, 255, 160), (190, 240, 70), (120, 176, 40))[0] if t % 3 else ((236, 255, 160), (190, 240, 70), (120, 176, 40))[1]); EF.fx(c, x, y + 1, ((236, 255, 160), (190, 240, 70), (120, 176, 40))[2], 170)
            EF.humo(c, (hx + 16, hy + 7), 2.5, semilla=4, cols=((236, 255, 160), (190, 240, 70), (120, 176, 40)), fuerza=200)
            for (dx, dy) in ((13, 5), (18, 5), (15, 9), (19, 8)): EF.fx(c, hx + dx, hy + dy, ((236, 255, 160), (190, 240, 70), (120, 176, 40))[0])
    return insecto({"ojo": OJO("#b6f23a"), "rampa": "verde_osc", "rampa_pata": "verde", "torso": torso, "brazos": False, "grueso": -0.4,
                    "cabeza": cabeza, "poses": POS, "manos": {k: ((20, 30), (28, 30)) for k in FOTOS}})

# --------------------------------------------------------------------------------------------- Sacerdote de Quitina (mantis)
def mantis():
    """Sacerdote de Quitina (su retrato): mantis verde de cabeza triangular, ojos grandes y antenas finas, con el velo
    morado y el báculo de ámbar; los brazos de garfio. Se mece despacio al andar; alza el báculo y suelta un rayo de
    ámbar."""
    def cabeza(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx + 1, ny - 4
        V = RAMPAS["verde"]
        c.poli([(hx - 4, hy - 2), (hx + 4, hy - 2), (hx + 1, hy + 3)], V[1], "cabeza", lambda x, y: V[1] if x < hx else V[2])
        ovalo(c, hx - 3, hy - 2, 1.6, 1.6, "verde", "ojo_l"); ovalo(c, hx + 3, hy - 2, 1.6, 1.6, "verde", "ojo_r")
        c.pon(hx + 3, hy - 2, "o", "ojo"); c.pon(hx - 3, hy - 2, "o", "ojo")
        c.linea((hx - 1, hy - 3), (hx - 4, hy - 9), V[3], "antena0"); c.linea((hx + 1, hy - 3), (hx + 5, hy - 9), V[3], "antena1")
    def arma(c, p, f, mt, md):
        top = (md[0] + 1, md[1] - 12); bot = (md[0] - 1, md[1] + 9)
        if f in ("a1", "a2"): top = (md[0] + 7, md[1] - 8); bot = (md[0] - 5, md[1] + 7)
        cetro_oro(c, bot, top, media_luna=True)
        luz = (top[0] + 2, top[1] - 3)
        if f == "a0": EF.brillo(c, luz, 3, ((240, 255, 210), (190, 240, 140), (120, 190, 90))[1], 200)
        if f == "a1": EF.brillo(c, luz, 3, ((240, 255, 210), (190, 240, 140), (120, 190, 90))[0], 230); EF.rayo_q(c, luz, (luz[0] + 8, luz[1] + 1), semilla=3, ramas=1, salto=2, cols=((240, 255, 210), (190, 240, 140), (120, 190, 90)))
        if f == "a2": EF.rayo_q(c, luz, (luz[0] + 12, luz[1] + 2), semilla=5, ramas=3, salto=3, cols=((240, 255, 210), (190, 240, 140), (120, 190, 90))); EF.impacto(c, luz[0] + 12, luz[1] + 2, 4, cols=((240, 255, 210), (190, 240, 140), (120, 190, 90)))
    def encima(c, p, f):
        (nx, ny) = p["cuello"]; V = RAMPAS["verde"]                # el brazo de garfio, plegado ante el pecho
        if f == "a2":                                              # y al soltar el rayo se dispara hacia delante, como al cazar
            c.tramo((nx + 1, ny + 3), (nx + 6, ny + 2), 2, V[1], V[3], "garfio"); c.tramo((nx + 6, ny + 2), (nx + 10, ny + 4), 2, V[2], V[3], "garfio")
            c.pon(nx + 10, ny + 5, V[4], "garfio"); EF.media_luna(c, (nx + 6, ny + 2), 5, 0.1, 1.2, 2)
        else:
            c.tramo((nx + 1, ny + 3), (nx + 5, ny + 1), 2, V[1], V[3], "garfio"); c.tramo((nx + 5, ny + 1), (nx + 4, ny + 6), 2, V[2], V[3], "garfio")
            c.pon(nx + 4, ny + 7, V[4], "garfio")
    def torso(c, p, f):
        tunica("(", ")", "_")(c, p)
    POS = {"idle": dict(cuello=(21, 16)), "w1": dict(cuello=(22, 16), rodilla_d=(23, 32), pie_d=(26, 37)), "w2": dict(cuello=(20, 16), rodilla_d=(22, 32), pie_d=(23, 37)),
           "a0": dict(cuello=(20, 15)), "a1": dict(cuello=(23, 16), cadera=(21, 27)), "a2": dict(cuello=(24, 17), cadera=(21, 27))}
    return insecto({"ojo": OJO("#e8ff7a"), "rampa": "verde", "rampa_brazo": "verde", "torso": torso, "sin_piernas": True,
                    "cabeza": cabeza, "arma": arma, "encima": encima, "poses": POS,
                    "manos": {"idle": ((18, 24), (27, 24)), "w1": ((19, 25), (27, 25)), "w2": ((18, 24), (26, 24)),
                              "a0": ((17, 23), (26, 18)), "a1": ((18, 22), (29, 21)), "a2": ((17, 21), (30, 21))}})

# --------------------------------------------------------------------------------------------- Centinela de quitina (grande)
def centinela():
    """Centinela de quitina (su retrato): escarabajo rinoceronte azul negro, de pie y encorvado bajo un caparazón enorme,
    con el gran cuerno que sale del hocico y se curva hacia arriba. Tropa grande y pesada; ataca bajando la cabeza y
    embistiendo con el cuerno."""
    def capa(c, p, f):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        ovalo(c, cx - 5, ny + (cy - ny) * 0.55, 8.5, 11, "azul", "elitros", rot=0.35)            # el caparazón, a la espalda
        c.linea((nx - 2, ny + 1), (cx - 6, cy + 3), RAMPAS["azul"][4], "_junta")
    def cabeza(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx + 2, ny - 3
        ovalo(c, hx, hy, 4.2, 3.6, "azul", "cabeza")
        c.pon(hx + 1, hy - 1, "o", "ojo"); c.pon(hx + 2, hy - 1, "o", "ojo")
        baja = {"a1": 3, "a2": 4}.get(f, 0)                    # el cuerno: sale del hocico, curvo hacia arriba
        pts = [(hx + 3, hy + 1), (hx + 6, hy - 2 + baja * 0.4), (hx + 8, hy - 6 + baja), (hx + 8, hy - 10 + baja * 1.6)]
        for (a, b), w in zip(zip(pts, pts[1:]), (5, 3.4, 2)): c.tramo(a, b, w, RAMPAS["azul"][1], RAMPAS["azul"][3], "cuerno")
        c.pon(pts[-1][0], pts[-1][1], RAMPAS["azul"][0], "cuerno")
        c.tramo((hx - 1, hy - 3), (hx + 3, hy - 6 + baja * 0.5), 2.4, RAMPAS["azul"][1], RAMPAS["azul"][3], "cuerno_alto")   # el cuerno corto de arriba
        if f == "a1": EF.velocidad(c, (pts[-1][0] + 1, pts[-1][1] + 2), 0, 9)         # embiste con el cuerno
        if f == "a2":
            EF.impacto(c, hx + 11, hy - 1, 5)
            for (dx, s_) in ((-10, 3), (-4, 4)): EF.humo(c, (hx + dx, 43), 2.5, semilla=s_, cols=((186, 176, 160), (140, 130, 114), (100, 92, 80)), fuerza=160)
    POS = {"idle": dict(cuello=(22, 19)), "w1": dict(zancada("d"), cuello=(23, 20)), "w2": dict(zancada("t"), cuello=(21, 19)),
           "a0": dict(cuello=(20, 18), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(16, 32), pie_t=(13, 37)),
           "a1": dict(cuello=(26, 22), cadera=(22, 28), rodilla_d=(27, 32), pie_d=(30, 37), rodilla_t=(16, 33), pie_t=(12, 37)),
           "a2": dict(cuello=(27, 23), cadera=(22, 28), rodilla_d=(27, 32), pie_d=(30, 37), rodilla_t=(16, 33), pie_t=(12, 37))}
    return insecto({"ojo": OJO("#ff8a3a"), "rampa": "azul", "capa": capa, "cabeza": cabeza, "poses": POS, "grueso": 1, "grueso_brazo": 0.8,
                    "lienzo": (46, 46), "desplaza": (2, 6), "escala": 1.25,
                    "manos": {"idle": ((24, 28), (27, 29)), "w1": ((25, 29), (28, 29)), "w2": ((23, 28), (26, 28)),
                              "a0": ((21, 27), (24, 28)), "a1": ((27, 29), (30, 29)), "a2": ((28, 29), (31, 29))}})

# --------------------------------------------------------------------------------------------- Voz de la Satrapía
def voz():
    """Voz de la Satrapía (su retrato): insecto alto y delgado, casi negro, de cabeza alargada con la corona de ámbar y un
    manto de alas grises y transparentes, con sus venas; el cetro de ámbar. Camina sin prisa; alza el cetro y lo baja
    apuntando, y una onda de ámbar sale por delante."""
    def capa(c, p, f):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]; vu = {"w1": 1, "w2": 2, "a1": 2, "a2": 3}.get(f, 0)
        for k, (dx, largo) in enumerate(((-2, 16), (1, 14))):        # dos alas plegadas a la espalda, como un manto
            c.poli([(nx - 3 + dx, ny), (nx + dx, ny), (cx - 2 + dx, cy + largo - 8), (cx - 6 - vu + dx, cy + largo - 4), (cx - 9 - vu + dx, cy + 2)],
                   "i", "ala%d" % k, lambda x, y: "p" if (x - y) % 6 == 0 else ("E" if x > cx - 5 else "i"))
    def cabeza(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx + 1, ny - 4
        ovalo(c, hx, hy, 3, 4, "negra", "cabeza")
        c.pon(hx + 2, hy - 1, "o", "ojo"); c.pon(hx + 1, hy - 1, "o", "ojo")
        A = RAMPAS["ambar"]
        for k, x in enumerate(range(hx - 3, hx + 4, 2)):           # la corona de ámbar, de púas
            c.linea((x, hy - 4), (x, hy - 7 - (k % 2)), A[1], "corona"); c.pon(x, hy - 8 - (k % 2), A[0], "corona")
        c.linea((hx - 3, hy - 4), (hx + 3, hy - 4), A[2], "corona")
    def arma(c, p, f, mt, md):
        a = {"a0": -1.9, "a1": -0.9, "a2": -0.15}.get(f, -1.3); ux, uy = math.cos(a), math.sin(a)
        top = (md[0] + ux * 10, md[1] + uy * 10); cetro_oro(c, (md[0] - ux * 3, md[1] - uy * 3), top)
        if f == "a1": EF.ondas(c, top, (3, 5), 0.8, cols=EF.ORO)                        # la voz: ondas doradas que se abren
        if f == "a2": EF.ondas(c, top, (4, 7, 10), 0.75, cols=EF.ORO)
    return insecto({"ojo": OJO("#fff0a0"), "rampa": "negra", "capa": capa, "cabeza": cabeza, "arma": arma, "poses": CUERPO_GOLPE, "grueso": -0.6,
                    "lienzo": (44, 44), "desplaza": (2, 4),
                    "manos": {"idle": ((20, 25), (26, 23)), "w1": ((20, 26), (26, 24)), "w2": ((19, 25), (25, 23)),
                              "a0": ((18, 24), (24, 17)), "a1": ((19, 23), (28, 18)), "a2": ((19, 23), (30, 21))}})

# --------------------------------------------------------------------------------------------- Nodriza (sanadora)
def nodriza():
    """Nodriza de la colmena (su retrato): polilla blanca y peluda, de ojos negros grandes y antenas de pluma, con el collar
    de pelo y las alas pardas plegadas como un manto; lleva la larva en brazos. Sanadora: no ataca; sus tres fotogramas de
    acción son los de curar: alza la larva y suelta un polvo dorado que cae y sube."""
    def capa(c, p, f):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        c.poli([(nx - 4, ny + 1), (nx + 3, ny + 1), (cx + 4, cy + 8), (cx - 2, cy + 10), (cx - 9, cy + 8), (cx - 8, cy)], ",", "alas",
               lambda x, y: "'" if (x + y) % 7 == 0 else ("," if x > cx - 4 else "'"))
        ovalo(c, cx - 5, cy + 2, 1.4, 1.4, "negra", "_ojo_ala")                 # la mancha de ojo del ala
    def torso(c, p, f):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        ovalo(c, (nx + cx) / 2, (ny + cy) / 2 + 3, 5, 8, "crema", "cuerpo")
    def cabeza(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx + 1, ny - 3
        ovalo(c, hx, hy + 3, 5, 2.4, "crema", "collar")                          # el collar de pelo
        ovalo(c, hx, hy, 3.6, 3.2, "crema", "cabeza")
        ovalo(c, hx + 2, hy, 1.6, 1.8, "negra", "ojo_grande"); c.pon(hx + 2, hy - 1, "o", "ojo")
        P_ = RAMPAS["parda"]
        for k, dx in enumerate((-1, 2)):                                         # antenas de pluma
            a, b = (hx + dx, hy - 3), (hx + dx + 3 - k * 5, hy - 9)
            c.linea(a, b, P_[2], "antena%d" % k)
            for t in (0.4, 0.6, 0.8):
                x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                c.pon(x - 1, y, P_[1], "antena%d" % k); c.pon(x + 1, y, P_[1], "antena%d" % k)
    def arma(c, p, f, mt, md):
        ovalo(c, md[0], md[1] - 1, 2.6, 1.8, "crema", "larva")
        for k in range(2): c.pon(md[0] - 1 + k * 2, md[1] - 1, RAMPAS["crema"][3], "larva")
        n = {"a0": 2, "a1": 4, "a2": 7}.get(f, 0)          # la jalea: motas doradas que suben
        for k in range(n):
            x, y = md[0] + 3 + (k * 3) % 5, md[1] - 3 - k
            EF.fx(c, x, y, EF.ORO[0])
            for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, x + ex, y + ey, EF.ORO[1], 140)
    POS = {"a0": dict(cuello=(21, 17)), "a1": dict(cuello=(21, 16)), "a2": dict(cuello=(22, 16)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37)), "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37))}
    return insecto({"ojo": OJO("#3a2a10"), "rampa": "crema", "rampa_brazo": "crema", "capa": capa, "torso": torso, "cabeza": cabeza, "arma": arma,
                    "poses": POS, "grueso": -0.6,
                    "manos": {"idle": ((24, 25), (27, 24)), "w1": ((24, 26), (27, 25)), "w2": ((23, 25), (26, 24)),
                              "a0": ((24, 21), (27, 20)), "a1": ((25, 17), (28, 16)), "a2": ((26, 16), (29, 15))}})


# --------------------------------------------------------------------------------------------- Acechador de arena (hombre serpiente)
CABEZA_COBRA = ["..kkkkkk..",
                ".k,,,,,'k.",
                "k,,kkkk,'k",
                "k,k,,,,k'k",
                "k,k,o,,k'k",
                "k,k,,,!kk.",
                ".kk,,,k...",
                "...kkk...."]

def acechador():
    """Acechador de arena (su retrato): hombre serpiente, como una cobra: la cola gruesa enroscada en el suelo, con el
    vientre claro y las escamas; de ella sube el torso envuelto en tela del desierto; detrás de la cabeza se abre la
    capucha de cobra; la cara es de serpiente, de hocico largo; empuña una daga curva. Repta: la cola ondula y el cuerpo
    se mece; para atacar se alza sobre la cola, echa la daga atrás y se lanza en un golpe rápido, sacando la lengua."""
    from tropas_px import PAL as _P
    _P.setdefault("!", (190, 40, 40))
    fotos = {}
    #             base del torso, pecho, cabeza; mano de la daga; ángulo de la daga; onda de la cola
    CUERPO = {"idle": ((24, 29), (25, 21), (26, 13), (31, 22), 0.5, 0),
              "w1": ((25, 29), (26, 21), (27, 13), (32, 22), 0.5, 1),
              "w2": ((23, 29), (24, 21), (25, 13), (30, 22), 0.5, -1),
              "a0": ((24, 29), (23, 19), (23, 10), (20, 14), -2.3, 0),
              "a1": ((25, 29), (28, 20), (31, 13), (35, 21), 0.0, 0),
              "a2": ((26, 29), (30, 21), (33, 15), (37, 24), 0.25, 0)}
    P_ = RAMPAS["parda"]; C_ = RAMPAS["crema"]
    for f in FOTOS:
        (bx, by), (px, py), (hx, hy), (mx, my), ang, onda = CUERPO[f]
        bx, px, hx, mx = bx + 2, px + 2, hx + 2, mx + 2          # lienzo más ancho: la puñalada no se corta
        c = Lienzo(48, H, OJO("#ffb03a"), EQ); c.fuerte = ("brazo", "mano", "arma", "torso")
        # la cola: sale de la base del torso, se enrosca en el suelo y acaba en punta hacia atrás
        cola = [(bx, by), (bx + 2, by + 5), (bx - 2, 37), (bx - 9, 37 - onda), (bx - 15, 35 + onda), (bx - 18, 32 - onda), (bx - 20, 33)]
        anchos = [7, 7, 6, 5, 4, 3]
        for (a, b), w in zip(zip(cola, cola[1:]), anchos): c.tramo(a, b, w, P_[2], P_[3], "cola")
        for (a, b) in zip(cola[1:4], cola[2:5]):                       # el vientre claro, por abajo
            c.linea((a[0], a[1] + 2), (b[0], b[1] + 2), C_[2], "_vientre")
        for k, (x, y) in enumerate(cola[1:-1]): c.pon(x, y - 1, P_[1], "_escama"); c.pon(x - 1, y, P_[4], "_escama")
        # el brazo de atrás
        brazo(c, (px - 1, py + 1), ik((px - 1, py + 1), (px - 4, py + 6), 3.5, 3.5, 1), (px - 4, py + 6), P_[2], P_[3], "brazo_t", P_[4], 2)
        # el torso, envuelto en tela
        c.tramo((bx, by), (px, py), 6, RAMPAS["parda"][1], RAMPAS["parda"][3], "torso")
        for k in range(3):
            y = py + 1 + k * 3; c.linea((px - 3 + (bx - px) * k / 3, y), (px + 2 + (bx - px) * k / 3, y + 1), "e", "_tela")
        c.linea((px + 2, py), (bx - 2, by - 1), "l", "_tela")
        # la capucha de cobra, abierta detrás de la cabeza
        ovalo(c, hx - 2, hy + 2, 4.6, 6, "parda", "capucha")
        c.linea((hx - 3, hy - 2), (hx - 3, hy + 6), P_[4], "_capucha"); c.linea((hx - 1, hy - 3), (hx - 1, hy + 7), P_[3], "_capucha")
        # la cabeza de serpiente, de hocico largo
        ovalo(c, hx + 1, hy, 3, 2.4, "parda", "cabeza")
        c.poli([(hx + 2, hy - 1), (hx + 6, hy), (hx + 6, hy + 2), (hx + 2, hy + 2)], P_[2], "hocico", lambda x, y: P_[1] if y <= hy else P_[3])
        c.pon(hx + 2, hy - 1, "o", "ojo"); c.pon(hx + 1, hy - 1, "k", "ojo")
        c.linea((hx + 2, hy + 1), (hx + 5, hy + 1), C_[3], "_boca")
        if f in ("a1", "a2"):
            c.linea((hx + 7, hy + 1), (hx + 9, hy + 1), "!", "_lengua"); c.pon(hx + 10, hy, "!", "_lengua"); c.pon(hx + 10, hy + 2, "!", "_lengua")
        # el brazo de la daga y la daga curva
        h = (px + 1, py + 1)
        brazo(c, h, ik(h, (mx, my), 4, 4, 1), (mx, my), P_[1], P_[3], "brazo_d", P_[4], 2.4)
        ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
        khanjar(c, (mx, my), ang)
        if f == "a1": EF.media_luna(c, (mx, my), 8, ang - 1.3, ang, 2.5)               # el tajo de la daga curva
        if f == "a2": EF.media_luna(c, (mx, my), 8, ang - 1.5, ang, 3, alfa=200); EF.impacto(c, mx + ux * 7, my + uy * 7, 3)
        fotos[f] = c.imagen()
    return fotos


# --------------------------------------------------------------------------------------------- bichos de seis patas
def seis_patas(c, cuerpo_x, y_cadera, suelo, fase, rampa, pieza, alto=4):
    """tres pares de patas articuladas que se mueven de tres en tres (trípode): fase 0 = quieto, 1 y -1 = los dos pasos"""
    for k, x0 in enumerate(cuerpo_x):
        grupo = 1 if k % 2 == 0 else -1
        d = fase * grupo * 2
        rod = (x0 + d * 0.4 + 2, y_cadera - alto + (1 if fase * grupo < 0 else 0))
        pie = (x0 + d + 3, suelo)
        pata_art(c, [(x0, y_cadera), rod, pie], [2.2, 1.6], rampa, pieza + str(k))

def zapadora():
    """Obrera zapadora (su retrato): grillo topo pardo, bajo y ancho, de segmentos anchos, cabeza redonda con antenas de
    borla y las palas delanteras dentadas para cavar. Se escabulle a ras de suelo; para atacar se encoge, rastrilla con las
    palas y levanta tierra."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(W, H, OJO("#ffb03a"), EQ); c.fuerte = ("pala",)
        fase = {"w1": 1, "w2": -1}.get(f, 0); dy = {"a0": -1, "a1": 0, "a2": 1}.get(f, 0); dx = {"a1": 2, "a2": 3}.get(f, 0)
        seis_patas(c, (10 + dx, 16 + dx), 31 + dy, 37, fase, "parda", "pata_t")
        ovalo(c, 13 + dx, 28 + dy, 8, 5, "parda", "abdomen", rayas=(4, 2), rot=0.1)
        ovalo(c, 24 + dx, 26 + dy, 5.5, 5, "parda", "torax")
        ovalo(c, 30 + dx, 25 + dy, 3.6, 3.4, "parda", "cabeza")
        c.pon(31 + dx, 24 + dy, "o", "ojo")
        for k, (a, b) in enumerate((((31, 22), (36, 16)), ((29, 22), (32, 15)))):
            c.linea((a[0] + dx, a[1] + dy), (b[0] + dx, b[1] + dy), RAMPAS["parda"][3], "antena%d" % k)
            ovalo(c, b[0] + dx, b[1] + dy, 1.2, 1.2, "crema", "borla%d" % k)
        pala = {"a0": (29, 34), "a1": (37, 31), "a2": (38, 34)}.get(f, (34, 32))      # se encoge con las palas recogidas bajo el cuerpo
        px, py = pala[0] + dx, pala[1] + dy
        pata_art(c, [(26 + dx, 29 + dy), (30 + dx, 31 + dy), (px, py)], [3, 2.4], "parda", "pala")
        c.poli([(px - 1, py - 2), (px + 3, py - 3), (px + 4, py + 1), (px, py + 2)], "'", "pala", lambda x, y: "'" if (x + y) % 2 else "e")
        for k in range(3): c.pon(px + 4, py - 2 + k * 1.5, "e", "pala")
        if f == "a2":                                   # la tierra que levanta la pala
            EF.humo(c, (41 + dx, 28), 3.5, semilla=3, cols=((180, 150, 110), (140, 110, 76), (100, 76, 50)), fuerza=210)
            for (x, y) in ((44, 24), (46, 28), (39, 22)): EF.fx(c, x + dx, y, (120, 92, 60))
        seis_patas(c, (13 + dx, 19 + dx), 31 + dy, 37, -fase, "parda", "pata_d")
        fotos[f] = c.imagen()
    return fotos

def quimera():
    """Quimera (su retrato): mezcla de lo que ha devorado, erguida sobre dos patas como las demás hormigas: cabeza verde de
    mantis con el ojo rojo, tórax verde y abdomen pardo rayado, un ala de mosca, el garfio de mantis delante y la pinza
    roja detrás, y la cola de escorpión que sube por la espalda y se curva por encima de la cabeza. Avanza a sacudidas;
    para atacar recoge la cola y clava el aguijón por delante, pasando por encima de la cabeza, nunca a través de ella."""
    V, R_ = RAMPAS["verde"], RAMPAS["roja"]
    # la cola, en puntos relativos al cuello (nx, ny): nace del abdomen y pasa siempre por encima de la cabeza (ny - 8)
    COLA = {"idle": [(-9, 12), (-13, 4), (-12, -5), (-8, -12), (-4, -15), (-1, -12)],
            "w1": [(-9, 12), (-14, 4), (-13, -5), (-9, -13), (-5, -16), (-2, -13)],
            "w2": [(-9, 12), (-13, 5), (-11, -4), (-7, -11), (-3, -14), (0, -11)],
            "a0": [(-9, 12), (-14, 3), (-15, -8), (-11, -15), (-6, -17), (-3, -14)],
            "a1": [(-9, 12), (-12, 2), (-8, -11), (0, -16), (8, -15), (13, -10)],
            "a2": [(-9, 12), (-11, 2), (-6, -11), (2, -15), (10, -12), (15, -5)]}
    def capa(c, p, f):
        (nx, ny) = p["cuello"]
        # el ala de mosca, plegada hacia atrás desde el hombro, translúcida y con nervios
        bat = {"w1": -1, "w2": 1}.get(f, 0)
        c.poli([(nx - 2, ny + 3), (nx - 9, ny - 3 + bat), (nx - 15, ny + 2 + bat), (nx - 12, ny + 8), (nx - 5, ny + 8)], "E", "ala",
               lambda x, y: "h" if (x + 2 * y) % 5 == 0 else "E")
        cola = [(nx + dx, ny + dy) for dx, dy in COLA[f]]
        for (a, b), w in zip(zip(cola, cola[1:]), (4, 4, 3.6, 3.2, 3)): c.tramo(a, b, w, R_[2], R_[3], "cola")
        for (x, y) in cola[1:-1]: c.pon(x, y, R_[1], "cola"); c.pon(x - 1, y + 1, R_[4], "cola")
        (ax, ay), (bx, by) = cola[-2], cola[-1]
        a = math.atan2(by - ay, bx - ax); ux, uy = math.cos(a), math.sin(a)
        ovalo(c, bx, by, 2.2, 2.2, "roja", "cola")                                   # la vesícula del veneno
        tip = (bx + ux * 4, by + uy * 4)
        c.linea((bx + ux * 1.5, by + uy * 1.5), tip, "k", "aguijon"); c.pon(bx + ux * 2.5, by + uy * 2.5, "H", "aguijon")
        if f == "a1": EF.velocidad(c, tip, a, 9, 2)
        if f == "a2":
            EF.impacto(c, tip[0] + ux, tip[1] + uy, 5)
            for k in range(3): EF.fx(c, tip[0] + 1 + k, tip[1] + 2 + k, EF.VERDE[1], 220 - k * 50)           # una gota de veneno
    def pinza(c, p, f, mt, md):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        h = (round(nx + (cx - nx) * 0.35 - 2), round(ny + (cy - ny) * 0.35))
        pata_art(c, [h, ik(h, mt, 5.5, 5.5, 1), mt], [3, 2.6], "roja", "pinza")
        ab = 1 if f in ("a0", "a1") else 0
        def rej(x0, y0, filas):
            for j, fl in enumerate(filas):
                for i, ch in enumerate(fl):
                    if ch != ".": c.pon(x0 + i, y0 + j, "k" if ch == "k" else R_[1], "pinza_punta")
        rej(mt[0], mt[1] - 2 - ab, ["kk..", "k!k.", ".kk."])
        rej(mt[0], mt[1] + 1, ["kk..", "k!k.", "kk.."] if not ab else [".kk.", "k!k.", "kk.."])
    def cabeza(c, p, f):
        nx, ny = p["cuello"]; hx, hy = nx + 2, ny - 4
        c.poli([(hx - 4, hy - 3), (hx + 3, hy - 3), (hx + 5, hy), (hx + 1, hy + 4), (hx - 3, hy + 1)], V[1], "cabeza",
               lambda x, y: V[1] if y < hy else V[2])
        ovalo(c, hx - 1, hy - 1, 2.2, 2.2, "roja", "ojo_rojo"); c.pon(hx - 1, hy - 1, "o", "ojo"); c.pon(hx, hy - 1, "o", "ojo")
        c.pon(hx + 3, hy - 1, "o", "ojo")                                              # los ojillos de la otra bestia
        c.linea((hx - 1, hy - 3), (hx - 3, hy - 7), V[3], "antena0"); c.linea((hx + 1, hy - 3), (hx + 2, hy - 7), V[3], "antena1")
        abre = 1 if f in ("a1", "a2") else 0                                             # las mandíbulas claras
        c.linea((hx + 2, hy + 3), (hx + 4, hy + 5 + abre), "H", "mandibula"); c.linea((hx, hy + 3), (hx + 1, hy + 5), "H", "mandibula")
    def garfio(c, p, f):
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        h = (round(nx + (cx - nx) * 0.3 + 1), round(ny + (cy - ny) * 0.3))
        # el garfio de mantis: el fémur sube hacia delante y la tibia de púas se pliega contra él; al atacar se abre a medias
        codo = {"a0": (h[0] + 3, h[1] - 4), "a1": (h[0] + 6, h[1] - 2), "a2": (h[0] + 6, h[1] - 1)}.get(f, (h[0] + 4, h[1] - 3))
        mano = {"a0": (codo[0] + 1, codo[1] + 5), "a1": (codo[0] + 4, codo[1] + 4), "a2": (codo[0] + 5, codo[1] + 3)}.get(f, (codo[0], codo[1] + 6))
        c.tramo(h, codo, 2.8, V[1], V[3], "garfio"); c.tramo(codo, mano, 2.2, V[2], V[3], "garfio")
        n = 3
        for k in range(1, n + 1):                                                        # las púas por dentro de la tibia
            t = k / (n + 1); x, y = codo[0] + (mano[0] - codo[0]) * t, codo[1] + (mano[1] - codo[1]) * t
            c.pon(x - 1, y + 1, V[4], "garfio")
        c.pon(mano[0] - 1, mano[1] + 1, V[4], "garfio"); c.pon(mano[0] - 2, mano[1] + 1, V[4], "garfio")
    POS = {"idle": dict(cuello=(22, 17)), "w1": dict(BASE, **CUERPO_ESTOCADA["w1"]), "w2": dict(BASE, **CUERPO_ESTOCADA["w2"]),
           "a0": dict(CUERPO_ESTOCADA["a0"], cuello=(19, 17)), "a1": dict(CUERPO_ESTOCADA["a1"], cuello=(23, 17)), "a2": dict(CUERPO_ESTOCADA["a2"], cuello=(24, 18))}
    POS["w1"]["cuello"] = (22, 17); POS["w2"]["cuello"] = (22, 17)
    return insecto({"ojo": OJO("#ff5a3a"), "lienzo": (48, 46), "escala": 1.15, "desplaza": (3, 6), "rampa": "verde", "rampa_pata": "verde",
                    "abdomen": {"pos": (-6, -2), "rx": 5, "ry": 3.8, "rayas": (4, 2), "rampa": "parda"}, "brazos": False, "arma_detras": True,
                    "capa": capa, "arma": pinza, "cabeza": cabeza, "encima": garfio, "poses": POS,
                    "manos": {"idle": ((24, 26), (0, 0)), "w1": ((25, 27), (0, 0)), "w2": ((23, 26), (0, 0)),
                              "a0": ((19, 26), (0, 0)), "a1": ((26, 26), (0, 0)), "a2": ((27, 26), (0, 0))}})

# --------------------------------------------------------------------------------------------- voladores
def avispa():
    """Avispa de guerra (su retrato): del tamaño de un perro, de cabeza parda y ojos grandes, el tórax negro y el abdomen
    amarillo con franjas negras; alas que zumban y las patas que cuelgan. Zumba despacio en reposo y rápido al moverse;
    para atacar dobla el abdomen bajo el cuerpo y clava el aguijón por delante."""
    fotos = {}
    ALA = {"idle": 0, "w1": 1, "w2": -1, "a0": 1, "a1": -1, "a2": 0, "v1": 1, "v2": -1}
    for f in FOTOS + VUELO:
        c = Lienzo(44, 40, OJO("#1c1a16"), EQ); c.fuerte = ("aguijon",)
        dy = {"w1": -1, "w2": 1, "a0": -2, "a1": 1, "a2": 2, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 2, "a2": 3}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        alas = {1: [(20, 18), (14, 3), (22, 5), (25, 17)], 0: [(20, 18), (8, 10), (16, 9), (25, 18)], -1: [(20, 19), (10, 28), (17, 27), (25, 19)]}[al]
        c.poli(d(alas), "E", "ala_t", lambda x, y: "h" if (x + y) % 3 == 0 else "E")
        for k, x in enumerate((19, 23, 27)): pata_art(c, d([(x, 23), (x - 1 + k, 27), (x + k, 31)]), [1.6, 1.2], "negra", "pata%d" % k, pua=False)
        curva = {"a0": 3, "a1": 6, "a2": 8}.get(f, 0)
        ovalo(c, 11 + dx + curva * 0.4, 23 + dy + curva * 0.5, 7, 4.4, "amarilla", "abdomen", rayas=(5, 3), rot=0.3 + curva * 0.08)
        ax, ay = 5 + dx + curva * 1.2, 26 + dy + curva * 0.9
        c.linea((ax, ay), (ax + 2 + curva * 0.3, ay + 2), "k", "aguijon")
        if f == "a2": EF.impacto(c, ax + 3 + curva * 0.3, ay + 3, 3, cols=EF.ORO)        # la picadura
        ovalo(c, 22 + dx, 20 + dy, 4.4, 3.8, "negra", "torax")
        ovalo(c, 28 + dx, 18 + dy, 3.4, 3.2, "parda", "cabeza")
        ovalo(c, 29 + dx, 17 + dy, 1.6, 1.8, "negra", "ojo_grande"); c.pon(29 + dx, 17 + dy, "o", "ojo")
        for k in range(2): c.linea(d([(29 - k * 2, 15)])[0], d([(32 - k * 3, 10)])[0], "k", "antena%d" % k)
        c.poli(d(alas), "E", "ala_d", lambda x, y: "h" if (x + y) % 3 == 0 else "E")
        fotos[f] = c.imagen()
    return fotos

def libelula():
    """Jinete de libélula (su retrato): una Guerrera del Panal sobre una libélula gigante turquesa de ojos enormes, cola
    larga de anillos y cuatro alas con venas. Planea con las alas abriéndose despacio en reposo y rápido al moverse; para
    atacar se lanza en picado y la guerrera clava la lanza."""
    fotos = {}
    ALA = {"idle": 0, "w1": 1, "w2": -1, "a0": 1, "a1": -1, "a2": 0, "v1": 1, "v2": -1}
    for f in FOTOS + VUELO:
        c = Lienzo(58, 44, OJO("#ff8a3a"), EQ); c.fuerte = ("lanza", "brazo")
        dy = {"w1": -1, "w2": 1, "a0": -2, "a1": 1, "a2": 2, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 2, "a2": 3}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        def alas(capa, desp):
            for k, base in enumerate((24 + desp, 30 + desp)):
                ala = {1: [(base, 25), (base - 10, 7), (base - 2, 9), (base + 4, 24)], 0: [(base, 25), (base - 14, 19), (base - 4, 17), (base + 4, 25)],
                       -1: [(base, 26), (base - 12, 37), (base - 3, 35), (base + 4, 26)]}[al]
                c.poli(d(ala), "E", "%s%d" % (capa, k), lambda x, y: "h" if (x * 2 + y) % 7 == 0 else "E")
        alas("ala_t", 0)
        for k in range(7): ovalo(c, 22 - k * 3 + dx, 27 + dy, 1.8, 1.6, "turquesa", "cola%d" % k)
        ovalo(c, 30 + dx, 26 + dy, 5, 3.6, "turquesa", "torax")
        ovalo(c, 37 + dx, 25 + dy, 3, 3, "turquesa", "cabeza_l")
        ovalo(c, 38 + dx, 24 + dy, 2.2, 2.4, "turquesa", "ojo_l"); c.pon(39 + dx, 23 + dy, "H", "ojo_l")
        # la guerrera encima (con sus cuernos)
        ovalo(c, 24 + dx, 20 + dy, 2.6, 2, "morada", "gaster_j")
        ovalo(c, 28 + dx, 17 + dy, 2.6, 4, "morada", "jinete")
        piernas_jinete(c, *d([(28, 20), (32, 21), (31, 28)]), lejos=d([(30, 20), (29, 27)]))
        ovalo(c, 30 + dx, 11 + dy, 2.8, 2.6, "morada", "cabeza_j"); c.pon(31 + dx, 11 + dy, "o", "ojo")
        for k in range(3): c.linea(d([(29 + k, 9)])[0], d([(27 + k * 0.5, 4 + k)])[0], RAMPAS["parda"][1], "cuerno%d" % k)
        ang = {"a0": -0.8, "a1": 0.15, "a2": 0.3}.get(f, -0.3); mano = d([(34, 16)])[0]; ux, uy = math.cos(ang), math.sin(ang)
        lanza_satrapia(c, (mano[0] - ux * 9, mano[1] - uy * 9), (mano[0] + ux * 12, mano[1] + uy * 12), ang, 4, "lanza", cinta=True)
        tip = (mano[0] + ux * 17, mano[1] + uy * 17)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), ang, 11)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
        brazo(c, d([(29, 15)])[0], ik(d([(29, 15)])[0], mano, 3, 3, 1), mano, RAMPAS["morada"][1], RAMPAS["morada"][3], "brazo_d", RAMPAS["morada"][4], 2)
        alas("ala_d", 2)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Escarabajo de guerra (montura)
def escarabajo():
    """Escarabajo de guerra (su retrato): escarabajo enorme de caparazón abombado rojo pardo, con la junta de los élitros
    y su brillo, la cabeza negra con un cuerno corto; encima, una Guerrera del Panal con la lanza. Anda pesado, de tres en
    tres patas; para atacar baja el cuerno y carga, y la guerrera baja la lanza."""
    fotos = {}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO("#ff8a3a"), EQ); c.fuerte = ("lanza", "brazo", "cuerno")
        fase = {"w1": 1, "w2": -1}.get(f, 0); dy = {"a0": -1, "a2": 1}.get(f, 0); dx = {"a1": 2, "a2": 3}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        seis_patas(c, (16 + dx, 26 + dx, 36 + dx), 35 + dy, 44, fase, "negra", "pata_t", 5)
        ovalo(c, 26 + dx, 28 + dy, 19, 10, "roja", "caparazon", rot=0.0)
        c.linea(*d([(26, 18), (26, 37)]), RAMPAS["roja"][4], "_junta")
        c.linea(*d([(14, 23), (22, 20)]), RAMPAS["roja"][0], "_brillo"); c.linea(*d([(30, 20), (38, 22)]), RAMPAS["roja"][0], "_brillo")
        baja = {"a0": -3, "a1": 3, "a2": 4}.get(f, 0)
        ovalo(c, 47 + dx, 31 + dy, 5, 4, "negra", "cabeza_e")
        c.tramo(*d([(50, 29), (55, 24 + baja)]), 3, RAMPAS["negra"][1], RAMPAS["negra"][3], "cuerno")
        c.pon(*d([(49, 30)])[0], "o", "cabeza_e")
        seis_patas(c, (20 + dx, 30 + dx, 40 + dx), 36 + dy, 45, -fase, "negra", "pata_d", 5)
        # la guerrera encima: más grande, para que se lea sobre la montura
        ovalo(c, 21 + dx, 16 + dy, 3.2, 2.4, "morada", "gaster_j")
        ovalo(c, 26 + dx, 14 + dy, 3.4, 5, "morada", "jinete")
        piernas_jinete(c, *d([(26, 18), (31, 19), (30, 26)]))
        ovalo(c, 28 + dx, 6 + dy, 3.4, 3, "morada", "cabeza_j"); c.pon(30 + dx, 6 + dy, "o", "ojo"); c.pon(29 + dx, 6 + dy, "o", "ojo")
        for k in range(3): c.linea(d([(27 + k, 3)])[0], d([(24 + k, -3 + k)])[0], RAMPAS["parda"][1], "cuerno_j%d" % k)
        ang = {"a0": -1.2, "a1": -0.05, "a2": 0.0}.get(f, -0.8); mano = d([(32, 13)])[0]; ux, uy = math.cos(ang), math.sin(ang)
        lanza_satrapia(c, (mano[0] - ux * 9, mano[1] - uy * 9), (mano[0] + ux * 16, mano[1] + uy * 16), ang, 5, "lanza", cinta=True)
        tip = (mano[0] + ux * 22, mano[1] + uy * 22)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 13); EF.velocidad(c, d([(56, 25)])[0], 0.3, 8)   # carga: lanza y cuerno
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5); EF.impacto(c, *d([(56, 27)])[0], 4)
        brazo(c, d([(27, 11)])[0], ik(d([(27, 11)])[0], mano, 3.5, 3.5, 1), mano, RAMPAS["morada"][1], RAMPAS["morada"][3], "brazo_d", RAMPAS["morada"][4], 2.4)
        fotos[f] = c.imagen()
    return fotos


TROPAS = [("guerrero", "Guerrera del Panal", guerrera), ("piquero", "Lancera del Panal", lancera), ("cazador", "Escupidor de ácido", escupidor),
          ("arcanista", "Sacerdote de Quitina", mantis), ("paladin", "Centinela de quitina", centinela), ("picaro", "Acechador de arena", acechador),
          ("zapadora", "Obrera zapadora", zapadora), ("nodriza", "Nodriza", nodriza), ("lider", "Voz de la Satrapía", con_habilidad(voz, FAC)),
          ("quimera", "Quimera", quimera), ("volador", "Avispa de guerra", avispa), ("jinete_alado", "Jinete de libélula", libelula),
          ("catafracto", "Escarabajo de guerra", escarabajo)]

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = [(k, n, f()) for k, n, f in TROPAS if not pedidos or k in pedidos]
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista); print("ok", FAC, [k for k, _, _ in lista])
