"""Figuras del tablero animadas: seis fotogramas por tropa (reposo, dos pasos y tres de ataque: preparación, golpe y
remate), dibujados en pixel art con el mismo lenguaje que brurland_tablero.py (tropas_px.Lienzo: miembros por tramos con su
lado de sombra, cabezas a mano, contorno por piezas). Cada tropa es un muñeco de articulaciones; cada fotograma es una pose
de esas articulaciones. Miran a la derecha; los pies en la fila SUELO; las dos claves magenta son el color del bando.

Uso: python tablero_anim.py [clase ...]          -> hojas/anim_<faccion>.png y .gif de revisión
     python tablero_anim.py --exportar [clase ...] -> assets/fractura/figuras/<faccion>/<clase>.png (6 fotogramas en fila)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tropas_px import Lienzo, PAL
import efectos as EF                # los efectos de ataque, sin perfil (efectos.py)
import brurland_tablero          # sus colores (oro del Escudero, caballos, grifo, espectro) se añaden a PAL
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
HOJAS = os.path.join(AQUI, "hojas"); os.makedirs(HOJAS, exist_ok=True)
EQ = ((255, 0, 255), (160, 0, 160))
FOTOS = ("idle", "w1", "w2", "a0", "a1", "a2")
VUELO = ("v1", "v2")          # los voladores: aleteo lento en reposo (alas arriba, alas abajo), entre idle y idle
W = H = 40

def mas(p, d): return (p[0] + d[0], p[1] + d[1])

# --------------------------------------------------------------------------------------------- poses de infantería
# Articulaciones: cadera, cuello, hombros (t = el de atrás, d = el de delante), codos, manos, rodillas, pies.
BASE = dict(cadera=(20, 27), cuello=(21, 17), hombro_t=(19, 19), hombro_d=(23, 19),
            rodilla_t=(18, 32), pie_t=(16, 37), rodilla_d=(23, 32), pie_d=(25, 37))

def pose(**cambios):
    p = dict(BASE); p.update(cambios); return p

def zancada(adelante):
    """un paso: la pierna 'adelante' ('d' o 't') va delante con el talón en el suelo, la otra atrás empujando con la punta"""
    a, b = ("d", "t") if adelante == "d" else ("t", "d")
    return {"rodilla_" + a: (24, 32), "pie_" + a: (28, 37), "rodilla_" + b: (17, 32), "pie_" + b: (13, 36),
            "cadera": (20, 28), "cuello": (21, 18)}

# --------------------------------------------------------------------------------------------- el muñeco
def humano(c, p, E):
    """dibuja un soldado a pie en la pose p con el estilo E (colores, cabeza, arma y capas)"""
    pc, ps = E["pierna"]; g = E.get("grueso", 0); piernas = not E.get("sin_piernas")
    if "antes" in E: E["antes"](c, p)                       # lo que va detrás de todo, incluso de la pierna de atrás
    # pierna de atrás
    if piernas:
        c.tramo(mas(p["cadera"], E.get("caderas", ((0, 0), (0, 0)))[0]), p["rodilla_t"], 4 + g, pc, ps, "pierna_t"); c.tramo(p["rodilla_t"], p["pie_t"], 3 + g, pc, ps, "pierna_t")
        c.rejilla(p["pie_t"][0] - 1, p["pie_t"][1], [E.get("bota", "eee")], "pierna_t")
    # brazo de atrás y lo que lleva (detrás del cuerpo)
    if "brazo_t" in E: E["brazo_t"](c, p)
    if "detras" in E: E["detras"](c, p)
    # torso: un tronco que va de la cadera al cuello, inclinado con ellos
    cx, cy = p["cadera"]; nx, ny = p["cuello"]
    E["torso"](c, p)
    # pierna de delante
    if piernas:
        c.tramo(mas(p["cadera"], E.get("caderas", ((0, 0), (0, 0)))[1]), p["rodilla_d"], 4 + g, pc, ps, "pierna_d"); c.tramo(p["rodilla_d"], p["pie_d"], 3 + g, pc, ps, "pierna_d")
        c.rejilla(p["pie_d"][0] - 1, p["pie_d"][1], [E.get("bota", "eee")], "pierna_d")
    if "faldon" in E: E["faldon"](c, p)
    # la cabeza, apoyada en el cuello
    ox, _ = E["cabeza_ancla"]
    oy = 2 - len(E["cabeza"])                               # sin hueco: la última fila de la cabeza pisa el torso
    c.rejilla(nx + ox, ny + oy, E["cabeza"], "cabeza")
    # el arma y el brazo de delante, encima de todo
    if "delante" in E: E["delante"](c, p)

def hombro(p, lado):
    """el hombro de un muñeco de lado: por debajo de la cabeza y algo atrás (lado -1 = el de atrás, 1 = el de delante)"""
    (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
    return (round(nx + (cx - nx) * 0.4 - 1.5 + lado * 1.5), round(ny + (cy - ny) * 0.4))

def angulo(a, b): return math.atan2(b[1] - a[1], b[0] - a[0])

def brazo(c, hombro, codo, mano, col, sombra, pieza, puno="a", ancho=3):
    c.tramo(hombro, codo, ancho, col, sombra, pieza); c.tramo(codo, mano, max(2, ancho - 1), col, sombra, pieza)
    # el puño que agarra: un borde oscuro alrededor (menos por donde entra el antebrazo) lo despega del mango, del cuerpo
    # y de la manga, como un «sándwich» sobre el mango; los nudillos de arriba, en el tono claro del brazo
    ux, uy = mano[0] - codo[0], mano[1] - codo[1]; n = math.hypot(ux, uy) or 1; ux, uy = ux / n, uy / n
    for dx in range(-1, 3):
        for dy in range(-2, 2):
            if 0 <= dx <= 1 and -1 <= dy <= 0: continue
            rx, ry = dx - 0.5, dy + 0.5
            if (rx * ux + ry * uy) / math.hypot(rx, ry) < -0.55: continue       # por ahí entra el antebrazo
            q = (mano[0] + dx, mano[1] + dy); v = c.px.get(q)
            if v is None or v[1] == pieza: continue                             # al aire no; sobre la manga tampoco
            c.pon(q[0], q[1], "k", "_puno_borde")
    base = c.col(puno); nudillo = tuple(min(255, int(v * 1.3) + 14) for v in base)     # los nudillos, el tono del puño aclarado
    for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)): c.pon(mano[0] + dx, mano[1] + dy, nudillo if (dx, dy) == (0, -1) else puno, "mano_" + pieza)

# --------------------------------------------------------------------------------------------- Brurland: Miliciano
CABEZA_MILICIANO = ["....kkkkkk....",
                    "...kAAAAaak...",
                    "..kAAAAAaaak..",
                    "..kbbbbbbbbk..",
                    "kkAAAAAAaaaakk",
                    "kaaaaaaaaaaaak",
                    ".kkkccccccckk.",
                    "...kcffofofk..",
                    "...kccffffck..",
                    "....kcccccck.."]

def lanza(c, culo, punta, pieza="arma"):
    """lanza corta: el asta de madera con su luz, y la hoja ancha de acero en la punta"""
    a = angulo(culo, punta); ux, uy = math.cos(a), math.sin(a)
    c.linea(culo, punta, "W", pieza); c.linea((culo[0] + uy * 0.6, culo[1] - ux * 0.6 + 1), (punta[0] + uy * 0.6, punta[1] - ux * 0.6 + 1), "w", pieza)
    hx, hy = punta
    for k in range(5):
        t = k
        c.pon(hx + ux * t, hy + uy * t, "H" if k < 3 else "S", pieza)
        if 1 <= k <= 2: c.pon(hx + ux * t - uy, hy + uy * t + ux, "S", pieza); c.pon(hx + ux * t + uy, hy + uy * t - ux, "s", pieza)

def miliciano():
    """Miliciano: gambesón pardo, sombrero de hierro de ala ancha y la lanza corta a dos manos. Ataca de estocada."""
    # dónde van las manos y la lanza en cada pose: (mano de atrás, mano de delante, culo, punta)
    ARMA = {"idle": ((22, 25), (26, 22), (14, 30), (34, 14)),
            "w1":   ((22, 26), (26, 23), (14, 31), (34, 15)),
            "w2":   ((21, 26), (25, 23), (13, 31), (33, 16)),
            "a0":   ((18, 25), (22, 24), (8, 28), (30, 20)),
            "a1":   ((25, 23), (29, 22), (17, 24), (37, 20)),
            "a2":   ((27, 23), (31, 22), (20, 24), (35, 21))}
    POSES = {"idle": pose(),
             "w1": pose(**zancada("d")),
             "w2": pose(**zancada("t")),
             "a0": pose(cadera=(19, 27), cuello=(18, 17), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(16, 32), pie_t=(13, 37)),
             "a1": pose(cadera=(21, 28), cuello=(24, 18), rodilla_d=(26, 31), pie_d=(29, 37), rodilla_t=(16, 33), pie_t=(11, 37)),
             "a2": pose(cadera=(22, 28), cuello=(25, 18), rodilla_d=(27, 31), pie_d=(30, 37), rodilla_t=(17, 33), pie_t=(12, 37))}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 4, ny), (nx - 1, ny), (nx - 5, ny + 4)], "B", "torso",
               lambda x, y: "B" if x < (cx + nx) / 2 else "y")
        c.poli([(cx - 5, cy - 2), (cx + 3, cy - 3), (cx + 5, cy + 3), (cx - 6, cy + 3)], "y", "faldon_t", lambda x, y: "y" if x < cx else "u")
        c.linea((cx - 5, cy - 2), (cx + 3, cy - 3), "e", "_cinto"); c.pon(cx - 1, cy - 2, "G", "_cinto")
        c.linea((nx + 3, ny + 1), (cx - 3, cy - 3), "l", "_correa")
    fotos = {}
    for f in FOTOS:
        p = POSES[f]; mt, md, culo, punta = ARMA[f]
        E = {"pierna": ("y", "u"), "cabeza": CABEZA_MILICIANO, "cabeza_ancla": (-5, -12), "torso": torso,
             "brazo_t": lambda c, p, mt=mt: brazo(c, hombro(p, -1), mas(p["cadera"], (-1, -4)), mt, "y", "u", "brazo_t"),
             "delante": lambda c, p, mt=mt, md=md, culo=culo, punta=punta: (lanza(c, culo, punta),
                         brazo(c, hombro(p, 1), mas(p["cadera"], (2, -3)), md, "B", "y", "brazo_d"))}
        c = Lienzo(W, H, (255, 200, 106), EQ); c.fuerte = ("brazo", "mano", "arma", "pierna_d"); humano(c, p, E)
        a_ = angulo(culo, punta); tip = (punta[0] + math.cos(a_) * 5, punta[1] + math.sin(a_) * 5)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a_, 10)               # la estocada: líneas de velocidad y el destello
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- herramienta común
def ik(hombro, mano, l1=5.5, l2=5.5, flex=1):
    """codo de un brazo de dos tramos que va del hombro a la mano; flex elige hacia qué lado se dobla"""
    dx, dy = mano[0] - hombro[0], mano[1] - hombro[1]; d = math.hypot(dx, dy) or 0.01
    if d > l1 + l2 - 0.05:
        k = (l1 + l2 - 0.05) / d; mano = (hombro[0] + dx * k, hombro[1] + dy * k); dx, dy = dx * k, dy * k; d = l1 + l2 - 0.05
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0, l1 * l1 - a * a))
    px, py = hombro[0] + a * dx / d, hombro[1] + a * dy / d
    return (px - flex * h * dy / d, py + flex * h * dx / d)

def a_pie(spec):
    """una tropa a pie: spec da la ropa (pierna, brazo, torso, cabeza), las poses del cuerpo, dónde van las manos en cada
    fotograma y cómo se dibuja el arma; los brazos se doblan solos hacia el codo que toca (ik)"""
    fotos = {}
    w, h = spec.get("lienzo", (W, H))
    for f in FOTOS:
        p = dict(BASE); p.update(spec["poses"].get(f, {}))
        e = spec.get("escala", 1.0)
        esc = lambda v: (round(20 + (v[0] - 20) * e), round(37 + (v[1] - 37) * e))
        p = {k: esc(v) for k, v in p.items()}
        if "desplaza" in spec:                                    # para lienzos más grandes, mueve todo el muñeco
            p = {k: mas(v, spec["desplaza"]) for k, v in p.items()}
        mt, md = map(esc, spec["manos"][f])
        if "desplaza" in spec: mt, md = mas(mt, spec["desplaza"]), mas(md, spec["desplaza"])
        bc, bs = spec["brazo"]
        (nx, ny), (cx, cy) = p["cuello"], p["cadera"]
        # el hombro, por debajo de la cabeza y algo atrás (de lado, el hombro queda detrás de la barbilla, no bajo ella)
        bx, by = nx + (cx - nx) * 0.4 - 1.5 * e, ny + (cy - ny) * 0.4
        # hombro_t: cuánto queda el hombro de atrás por detrás del centro (1,5 de siempre; con espaldas estrechas, menos)
        # hombro_d: cuánto adelanta el hombro de delante (1,5 de siempre; con pecho ancho a 3/4, más, o el brazo sale del centro del pecho)
        ht, hd = (round(bx - spec.get("hombro_t", 1.5) * e), round(by)), (round(bx + spec.get("hombro_d", 1.5) * e), round(by))
        ft, fd = spec["flex"][f] if isinstance(spec.get("flex"), dict) else spec.get("flex", (-1, 1))   # por fotograma, si hace falta; por defecto el codo de atrás hacia delante (el brazo cuelga pegado al cuerpo: doblado hacia atrás hacía joroba)
        E = {"pierna": spec["pierna"], "cabeza": spec["cabeza"], "cabeza_ancla": spec["ancla"], "torso": spec["torso"], "bota": spec.get("bota", "eee"), "grueso": spec.get("grueso", 0),
             "sin_piernas": spec.get("sin_piernas", False)}
        if "caderas" in spec: E["caderas"] = spec["caderas"]       # cada pierna sale de su lado de la cadera (tropas anchas)
        if "faldon" in spec: E["faldon"] = spec["faldon"]          # lo que va por encima de las piernas (taparrabos, faldón)
        L = 5.5 * e; ab = max(1.5, 3 + spec.get("grueso", 0))
        def detras(c, p, f=f, ht=ht, mt=mt):
            if "capa" in spec: spec["capa"](c, p, f)
            if spec.get("arma_detras") and f not in spec.get("arma_delante_en", ()): spec["arma"](c, p, f, mt, md)
            if not spec.get("brazo_t_tras_pierna"): brazo(c, ht, ik(ht, mt, L, L, flex=ft), mt, bc, bs, "brazo_t", spec.get("puno", "a"), ab)
        def antes(c, p, ht=ht, mt=mt, ft=ft):                 # el brazo de atrás por detrás de la pierna de atrás (cuelga al otro lado)
            brazo(c, ht, ik(ht, mt, L, L, flex=ft), mt, bc, bs, "brazo_t", spec.get("puno", "a"), ab)
        def delante(c, p, f=f, hd=hd, md=md, mt=mt):
            if (not spec.get("arma_detras") or f in spec.get("arma_delante_en", ())) and not spec.get("arma_encima"): spec["arma"](c, p, f, mt, md)
            brazo(c, hd, ik(hd, md, L, L, flex=fd), md, bc, bs, "brazo_d", spec.get("puno", "a"), ab)
            if spec.get("arma_encima"): spec["arma"](c, p, f, mt, md)
            if "encima" in spec: spec["encima"](c, p, f)
        E["detras"] = detras; E["delante"] = delante
        if spec.get("brazo_t_tras_pierna"): E["antes"] = antes
        c = Lienzo(w, h, spec["ojo"], EQ); c.fuerte = ("brazo", "mano", "arma", "pierna_d", "escudo", "espada")
        humano(c, p, E); fotos[f] = c.imagen()
    return fotos

def torso_simple(col, sombra, cinto=True, ancho=5):
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - ancho, cy - 1), (cx + ancho - 2, cy - 2), (nx + ancho - 1, ny + 3), (nx + ancho - 1, ny), (nx - 1, ny), (nx - ancho, ny + 4)], col, "torso",
               lambda x, y: col if x < (cx + nx) / 2 else sombra)
        if cinto: c.linea((cx - ancho, cy - 2), (cx + ancho - 2, cy - 3), "e", "_cinto"); c.pon(cx - 1, cy - 2, "G", "_cinto")
    return t

def asta(c, culo, punta, col="W", som="w", pieza="arma"):
    c.linea(culo, punta, col, pieza); c.linea((culo[0], culo[1] + 1), (punta[0], punta[1] + 1), som, pieza)

def punta_acero(c, base, ang, largo=4, pieza="arma"):
    ux, uy = math.cos(ang), math.sin(ang)
    for k in range(largo): c.pon(base[0] + ux * k, base[1] + uy * k, "H" if k < largo - 1 else "S", pieza)

# ataques de estocada y de golpe de arriba abajo: el cuerpo en cada fotograma
CUERPO_ESTOCADA = {"w1": zancada("d"), "w2": zancada("t"),
                   "a0": dict(cadera=(19, 27), cuello=(18, 17), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(16, 32), pie_t=(13, 37)),
                   "a1": dict(cadera=(21, 28), cuello=(24, 18), rodilla_d=(26, 31), pie_d=(29, 37), rodilla_t=(16, 33), pie_t=(11, 37)),
                   "a2": dict(cadera=(22, 28), cuello=(25, 18), rodilla_d=(27, 31), pie_d=(30, 37), rodilla_t=(17, 33), pie_t=(12, 37))}
CUERPO_GOLPE = {"w1": zancada("d"), "w2": zancada("t"),
                "a0": dict(cadera=(19, 27), cuello=(18, 16), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(16, 32), pie_t=(13, 37)),
                "a1": dict(cadera=(21, 27), cuello=(23, 17), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(16, 33), pie_t=(12, 37)),
                "a2": dict(cadera=(21, 28), cuello=(25, 19), rodilla_d=(26, 31), pie_d=(29, 37), rodilla_t=(16, 33), pie_t=(12, 37))}

# --------------------------------------------------------------------------------------------- Brurland: Piquero
YELMO_CAPELINA = ["...kkkkk...",
                  "..kHHSSsk..",
                  ".kHSSSSssk.",
                  "kkkkkkkkkkk",
                  "kSSSSSsssdk",
                  ".kkcccccck.",
                  "..kcffofok.",
                  "..kccffffk.",
                  "...kccccck."]

def piquero():
    """Piquero del Reino: capelina de acero, gambesón; la pica larga, casi horizontal, con la borla del bando; estocada a
    fondo con la mano de atrás empujando desde la cadera."""
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 14, mt[1] - uy * 14); punta = (md[0] + ux * 6, md[1] + uy * 6)
        asta(c, culo, punta); punta_acero(c, punta, a, 5)
        bx, by = md[0] + ux * 4, md[1] + uy * 4
        for (dx, dy) in ((0, 1), (0, 2), (1, 1), (-1, 3)): c.pon(bx + dx, by + dy, "T", "borla")
        tip = (punta[0] + ux * 5, punta[1] + uy * 5)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
    # el piquero del Reino aguanta la carga: agazapado, el regatón clavado en el suelo detrás del pie y la pica hacia
    # arriba; luego la levanta de golpe contra el pecho del caballo
    AGAZAPADO = dict(cadera=(20, 29), cuello=(22, 20), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(16, 33), pie_t=(12, 37))
    POS = dict(CUERPO_ESTOCADA); POS.update({"a0": AGAZAPADO, "a1": dict(AGAZAPADO, cuello=(23, 19)), "a2": dict(AGAZAPADO, cuello=(24, 19), cadera=(21, 29))})
    return a_pie({"ojo": (255, 200, 106), "pierna": ("y", "u"), "brazo": ("B", "y"), "cabeza": YELMO_CAPELINA, "ancla": (-4, -11),
                  "torso": torso_simple("B", "y"), "arma": arma, "poses": POS,
                  "manos": {"idle": ((21, 26), (26, 21)), "w1": ((21, 27), (26, 22)), "w2": ((20, 26), (25, 22)),
                            "a0": ((19, 29), (24, 26)), "a1": ((22, 27), (28, 23)), "a2": ((24, 26), (30, 22))}})

# --------------------------------------------------------------------------------------------- Brurland: Escudero de Hierro
YELMO_ESCUDERO = ["...kkk...",
                  "..kXXXk..",
                  "..kXXXk..",
                  ".k1112k..",
                  ".k1222k..",
                  ".k1kkkk..",
                  ".k1kok3k.",
                  ".k12k23k.",
                  ".k12k23k.",
                  "..k223k..",
                  "...knk..."]

def escudo_redondo(c, cx, cy, r=6.8):
    for y in range(int(cy - r) - 1, int(cy + r) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            d = math.hypot(x - cx, y - cy)
            if d <= r:
                k = "2" if d > r - 1.2 else ("N" if (x + y // 2) % 4 else "l")
                if d <= r - 1.2 and (abs(x - cx) < 1.1 or abs(y - cy) < 1.1): k = "T" if d > 1.5 else "1"
                if r - 1.2 < d and x < cx - 2 and y < cy - 1: k = "1"
                c.pon(x, y, k, "escudo")

def escudo_perfil(c, cx, cy, rx=3.4, ry=7.4):
    """escudo redondo visto de lado (la figura está de perfil): un óvalo estrecho, con el canto de madera por el lado de
    fuera, el aro de oro, el emblema del bando comprimido y el umbo que asoma hacia delante"""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 3):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1:
                borde = ((x - cx) / (rx - 1)) ** 2 + ((y - cy) / (ry - 1.2)) ** 2 > 1
                k = "2" if borde else ("N" if (y // 2) % 3 else "l")
                if not borde and (abs(x - cx) < 0.6 or abs(y - cy) < 1.1): k = "T"
                if borde and x < cx and y < cy: k = "1"
                c.pon(x, y, k, "escudo")
            elif ((x - cx - 1.2) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                c.pon(x, y, "e", "escudo")                      # el canto, del lado de fuera
    c.pon(cx + 1, cy, "1", "escudo"); c.pon(cx + 1, cy - 1, "1", "escudo")    # el umbo

def maza(c, mano, ang, pieza="maza"):
    ux, uy = math.cos(ang), math.sin(ang)
    cab = (mano[0] + ux * 7, mano[1] + uy * 7)
    c.linea(mano, cab, "w", pieza)
    c.rejilla(int(cab[0]) - 2, int(cab[1]) - 2, [".s.s.", "sSSSs", "kSHSk", "sSSSs", ".s.s."], pieza)

def escudero():
    """Escudero de Hierro: peto y yelmo de latón dorado, mangas y calzas de malla gris, rodilleras de latón y faldón
    oscuro (cada parte del cuerpo con su material, para que se lea); escudo redondo con el emblema del bando, bajo y
    adelantado, y la maza: la alza por encima del hombro, golpea de arriba abajo y en el remate aparta el escudo."""
    # al paso, la maza cuelga junto a la pierna (antes iba alzada por detrás y hacía joroba); para atacar la alza atrás,
    # embiste con el escudo y descarga la maza con la luz de la fe
    ANG = {"idle": 1.25, "w1": 1.2, "w2": 1.3, "a0": -2.5, "a1": -2.4, "a2": 0.5}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 5, cy - 1), (cx + 6, cy + 4), (cx - 6, cy + 4)], "e", "faldon", lambda x, y: "l" if (x + y) % 3 == 0 else "e")
        c.poli([(nx - 6, ny + 1), (nx + 5, ny + 1), (nx + 5, ny + 7), (cx + 5, cy), (cx - 4, cy), (nx - 6, ny + 7)], "2", "peto",
               lambda x, y: "1" if x < nx - 1 else "2" if x < nx + 3 else "3")
        c.linea((nx, ny + 2), (nx, cy - 1), "1", "_arista")
        c.linea((cx - 4, cy - 1), (cx + 5, cy - 1), "e", "_cinto"); c.pon(cx, cy - 1, "G", "_cinto")
    def arma(c, p, f, mt, md):
        maza(c, mt, ANG[f])
        cab = (mt[0] + math.cos(ANG[f]) * 7, mt[1] + math.sin(ANG[f]) * 7)
        if f == "a2":                                                              # el mazazo, con la luz de la fe
            EF.media_luna(c, mt, 9, ANG[f] - 1.4, ANG[f], 3, cols=EF.ORO); EF.impacto(c, cab[0] + 1, cab[1] + 1, 5, cols=EF.ORO)
    def encima(c, p, f):
        for k in ("rodilla_t", "rodilla_d"):
            x, y = p[k]; c.pon(x, y, "1", "_rodillera" + k); c.pon(x + 1, y, "2", "_rodillera" + k); c.pon(x, y - 1, "2", "_rodillera" + k)
        nx, ny = p["cuello"]
        c.poli([(nx - 6, ny), (nx - 2, ny - 1), (nx - 1, ny + 3), (nx - 5, ny + 4)], "1", "hombrera", lambda x, y: "1" if y < ny + 2 else "2")
        ade = {"a2": -2, "a1": 4, "a0": -1}.get(f, 0)
        escudo_perfil(c, nx + 10 + ade, ny + 12)
        if f == "a1": EF.velocidad(c, (nx + 12 + ade, ny + 10), 0, 7, 3); EF.impacto(c, nx + 15 + ade, ny + 12, 4)   # el escudo embiste
    return a_pie({"ojo": (255, 210, 122), "pierna": ("m", "n"), "brazo": ("m", "n"), "cabeza": YELMO_ESCUDERO, "ancla": (-3, -11), "bota": "3333",
                  "lienzo": (44, 44), "desplaza": (2, 5), "escala": 1.2, "grueso": 1,
                  "torso": torso, "arma": arma, "arma_detras": True, "arma_delante_en": ("a2",), "encima": encima, "poses": CUERPO_GOLPE, "puno": "e",
                  "manos": {"idle": ((19, 27), (27, 26)), "w1": ((20, 28), (27, 27)), "w2": ((19, 27), (26, 26)),
                            "a0": ((13, 11), (25, 26)), "a1": ((14, 12), (30, 27)), "a2": ((27, 23), (29, 27))}})

# --------------------------------------------------------------------------------------------- Brurland: Batidor
CAPUCHA_BATIDOR = ["..kkkkk..",
                   ".kVVVVvk.",
                   "kVVVvvvvk",
                   "kVvffffvk",
                   "kVvfofofk",
                   "kVvffffvk",
                   ".kvvvvvk."]

def batidor():
    """Batidor: capucha y capa verde oscuro, agachado y al acecho; la daga por delante. Se encoge y salta a apuñalar."""
    AGACHADO = dict(cadera=(19, 29), cuello=(22, 20), rodilla_t=(15, 33), pie_t=(11, 37), rodilla_d=(25, 31), pie_d=(27, 37))
    POS = {"idle": AGACHADO,
           "w1": dict(AGACHADO, rodilla_d=(26, 32), pie_d=(30, 37), rodilla_t=(15, 33), pie_t=(10, 36)),
           "w2": dict(AGACHADO, rodilla_t=(22, 32), pie_t=(25, 37), rodilla_d=(20, 33), pie_d=(15, 36)),
           "a0": dict(cadera=(18, 30), cuello=(19, 21), rodilla_t=(14, 33), pie_t=(10, 37), rodilla_d=(23, 32), pie_d=(25, 37)),
           "a1": dict(cadera=(22, 28), cuello=(27, 20), rodilla_t=(16, 32), pie_t=(11, 37), rodilla_d=(28, 31), pie_d=(31, 37)),
           "a2": dict(cadera=(23, 28), cuello=(28, 20), rodilla_t=(17, 32), pie_t=(12, 37), rodilla_d=(29, 31), pie_d=(32, 37))}
    def capa(c, p, f):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; vuelo = {"a1": 3, "a2": 4, "w1": 1, "w2": 1}.get(f, 0)
        c.poli([(nx - 4, ny), (nx + 2, ny - 1), (cx + 2, cy + 3), (cx - 4, cy + 6), (cx - 12 - vuelo, cy + 8 - vuelo), (cx - 8, cy)], "v", "capa",
               lambda x, y: "v" if (x + 2 * y) % 6 else "t2")
    def arma(c, p, f, mt, md):
        a = -0.15 if f != "a0" else -0.6
        for k in range(1, 5): c.pon(md[0] + 1 + math.cos(a) * k, md[1] + math.sin(a) * k, "H" if k < 4 else "S", "arma")
        if f == "a1": EF.media_luna(c, md, 7, -1.3, -0.1, 2.5)                     # la puñalada: un tajo corto y el destello
        if f == "a2": EF.impacto(c, md[0] + 6, md[1], 3)
    return a_pie({"ojo": (168, 240, 214), "pierna": ("v", "t2"), "brazo": ("v", "t2"), "cabeza": CAPUCHA_BATIDOR, "ancla": (-3, -8),
                  "torso": torso_simple("V", "v", cinto=False), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "f",
                  "manos": {"idle": ((20, 27), (28, 25)), "w1": ((21, 27), (29, 25)), "w2": ((20, 26), (28, 24)),
                            "a0": ((16, 27), (22, 26)), "a1": ((26, 25), (34, 23)), "a2": ((27, 25), (36, 23))}})

# --------------------------------------------------------------------------------------------- Brurland: Montaraz
CAPUCHA_MONTARAZ = ["....k.......",
                    "...kRk......",
                    "...kRRk.....",
                    "..kRRRrk....",
                    "..kRRRrrk...",
                    ".kRRqqqqrk..",
                    ".kRqffPPPkk.",
                    ".kRqfoPPPPPk",
                    ".kRqffPPkkk.",
                    ".kRRqfPk....",
                    "..kRRrrk...."]

def arco(c, mano, tirada, alto=10):
    """el arco vertical en la mano de delante; la cuerda va de las puntas a la mano que tira (o recta si no tira)"""
    hx, hy = mano; top, bot = (hx - 1, hy - alto), (hx - 1, hy + alto)
    for y in range(int(hy - alto), int(hy + alto) + 1):
        x = hx - 1 + round(2.4 * math.sin(math.pi * (y - (hy - alto)) / (2 * alto)))
        c.pon(x, y, "W", "arma"); c.pon(x + 1, y, "w", "arma")
    if tirada: c.linea(top, tirada, "p", "_cuerda"); c.linea(bot, tirada, "p", "_cuerda")
    else: c.linea(top, bot, "p", "_cuerda")

def montaraz():
    """Montaraz: esclavina roja con capucha de pico, carcaj a la espalda y el arco largo. De perfil, firme: encoca, tensa
    con el codo alto y atrás hasta la barbilla, y suelta (la mano sale hacia atrás y la flecha se va)."""
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(17, 32), pie_t=(14, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"a0": FIRME, "a1": dict(FIRME, cuello=(19, 17)), "a2": dict(FIRME, cuello=(19, 17))}
    def capa(c, p, f):
        nx, ny = p["cuello"]
        c.poli([(nx - 6, ny - 5), (nx - 3, ny - 6), (nx - 1, ny + 7), (nx - 4, ny + 8)], "L", "carcaj", lambda x, y: "L" if x < nx - 3 else "l")
        for (dx, dy) in ((-7, -6), (-6, -7), (-5, -6), (-4, -7), (-6, -5)): c.pon(nx + dx, ny + dy, "P", "plumas")
    def torso(c, p):
        torso_simple("y", "u")(c, p)
        nx, ny = p["cuello"]
        c.poli([(nx - 5, ny + 1), (nx + 5, ny + 1), (nx + 6, ny + 5), (nx + 3, ny + 7), (nx, ny + 6), (nx - 4, ny + 7), (nx - 6, ny + 5)], "R", "esclavina",
               lambda x, y: "R" if x < nx else "r")
    def arma(c, p, f, mt, md):
        tira = {"a0": (md[0] - 3, md[1]), "a1": mt}.get(f)
        arco(c, md, tira)
        if f in ("a0", "a1"):
            ini = tira; c.linea(ini, (md[0] + 4, md[1]), "W", "_flecha"); c.rejilla(md[0] + 4, md[1] - 1, ["H.", "HH", "H."], "_flecha")
        if f == "a0": EF.fx(c, md[0] + 5, md[1], EF.BLANCO, 160)
        if f == "a2": EF.flecha(c, 43, md[1] - 1, 0, pluma=(200, 64, 52))                  # la flecha ya suelta: plumas rojas, como la esclavina
    return a_pie({"ojo": (255, 207, 106), "pierna": ("y", "u"), "brazo": ("y", "u"), "cabeza": CAPUCHA_MONTARAZ, "ancla": (-5, -14),
                  "torso": torso, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "flex": (-1, 1), "puno": "u",
                  "manos": {"idle": ((19, 26), (28, 26)), "w1": ((20, 26), (29, 26)), "w2": ((19, 25), (29, 25)),
                            "a0": ((26, 18), (30, 18)), "a1": ((18, 15), (31, 17)), "a2": ((14, 13), (31, 17))}})

# --------------------------------------------------------------------------------------------- Brurland: Heraldo
YELMO_HERALDO = ["...kkkkk...",
                 "..kHHSSsk..",
                 ".kHSSSSssk.",
                 "kkkkkkkkkkk",
                 "kSSSSSsssdk",
                 ".kknnnnnnk.",
                 "..knffofok.",
                 "..knnffffk.",
                 "...knnnnnk."]

def heraldo():
    """Heraldo del Reino: tabardo blanco con el sol del bando, capelina; el estandarte a dos manos. Marcha con él en alto
    y ataca de verdad con el asta: la echa atrás, la baja en arco y golpea con el regatón por delante."""
    ANG = {"idle": -1.35, "w1": -1.3, "w2": -1.4, "a0": -1.57, "a1": -1.57, "a2": -1.57}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 4, ny + 1), (nx + 4, ny + 1), (cx + 5, cy + 1), (cx - 4, cy + 1)], "S", "torso", lambda x, y: "S" if x < nx else "s")
        c.poli([(nx - 3, ny + 2), (nx + 3, ny + 2), (cx + 4, cy + 4), (cx - 3, cy + 4)], "9", "tabardo", lambda x, y: "9" if x < nx else "0")
        sx, sy = (nx + cx) // 2, (ny + cy) // 2 + 1
        for (dx, dy) in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1), (-2, 0), (2, 0), (0, -2), (0, 2)): c.pon(sx + dx, sy + dy, "T", "_sol")
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a)
        # el Heraldo no golpea: planta el estandarte del Reino delante y la luz de la fe corre por el suelo hacia el enemigo
        sube = {"a0": -3, "a1": 0, "a2": 0}.get(f, 0)
        abajo = (mt[0] - ux * 8, mt[1] - uy * 8 + sube); arriba = (md[0] + ux * 17, md[1] + uy * 17 + sube)
        if f in ("a1", "a2"): abajo = (abajo[0], 37)
        asta(c, abajo, arriba, pieza="asta")
        if f == "a1":
            EF.impacto(c, abajo[0], 36, 4, cols=EF.ORO); EF.ondas(c, (abajo[0] + 1, 36), (3, 5), 0.9, cols=EF.ORO)
            for (dx, s_) in ((-3, 2), (3, 3)): EF.humo(c, (abajo[0] + dx, 36), 2, semilla=s_, fuerza=150)
        if f == "a2":
            for k, r in enumerate((3, 5, 7)): EF.ondas(c, (abajo[0] + 3 + k * 3, 36), (r,), 0.8, cols=EF.ORO)
            EF.brillo(c, (abajo[0] + 14, 35), 3, EF.ORO[0], 210)
        # la bandera cuelga del extremo de arriba: al paso hacia atrás; plantado, ondea hacia delante con el golpe
        bx, by = arriba; vu = {"a1": 2, "a2": 3}.get(f, 0)
        alto = 5 if f in ("idle", "w1", "w2") else 7                 # en alto, la bandera no tapa el yelmo
        if f in ("a0", "a1", "a2"):
            pts = [(bx, by), (bx + 10 + vu, by + 1 - vu // 2), (bx + 7 + vu, by + alto // 2 + 1), (bx + 10 + vu, by + alto), (bx, by + alto)]
        else:
            pts = [(bx, by), (bx - 10 - vu, by + 1 + vu), (bx - 7 - vu, by + alto // 2 + 1 + vu), (bx - 10 - vu, by + alto + vu), (bx - ux * alto, by - uy * alto + 1)]
        c.poli(pts, "T", "bandera", lambda x, y: "t" if (x + y) % 6 == 0 else "T")
        gx = bx + (5 if f in ("a0", "a1", "a2") else -5); c.pon(gx, by + 3, "g", "bandera"); c.pon(gx + 1, by + 3, "g", "bandera")
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(16, 32), pie_t=(13, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = dict(CUERPO_GOLPE); POS.update({"a0": dict(FIRME, cuello=(19, 16)), "a1": FIRME, "a2": FIRME})
    return a_pie({"ojo": (255, 200, 106), "pierna": ("s", "d"), "brazo": ("S", "s"), "cabeza": YELMO_HERALDO, "ancla": (-4, -11), "bota": "ddd",
                  "torso": torso, "arma": arma, "arma_detras": True, "arma_delante_en": ("a0", "a1", "a2"), "poses": POS, "puno": "d",
                  "manos": {"idle": ((26, 27), (29, 18)), "w1": ((26, 28), (29, 19)), "w2": ((25, 27), (28, 18)),
                            "a0": ((28, 25), (28, 19)), "a1": ((29, 27), (29, 21)), "a2": ((29, 27), (29, 21))}})

# --------------------------------------------------------------------------------------------- Brurland: Mariscal
CORONA_MARISCAL = ["k..k.k.k..k.",
                   "4k.4k4k4.k4.",
                   "44k4444k44k.",
                   ".k44444444k.",
                   ".kkkkkkkkkk.",
                   ".kssssssddk.",
                   ".ksoksokddk.",
                   ".kskkkkkdk..",
                   "..ksssssk...",
                   "...kdddk...."]

def mandoble(c, puno, ang, largo=17):
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    pomo = (puno[0] - ux * 3, puno[1] - uy * 3); cruz = (puno[0] + ux * 2, puno[1] + uy * 2); punta = (cruz[0] + ux * largo, cruz[1] + uy * largo)
    c.linea(pomo, cruz, "e", "espada"); c.pon(pomo[0], pomo[1], "G", "espada")
    c.linea((cruz[0] - vx * 3, cruz[1] - vy * 3), (cruz[0] + vx * 3, cruz[1] + vy * 3), "j", "espada")
    c.linea(cruz, punta, "H", "espada"); c.linea((cruz[0] + vx * 0.8, cruz[1] + vy * 0.8), (punta[0] + vx * 0.4, punta[1] + vy * 0.4), "S", "espada")

def mariscal():
    """Mariscal del Reino: armadura de acero, corona sobre el yelmo, cuello de piel y capa del bando; el mandoble a dos
    manos. Guardia alta y serena; carga el golpe por encima del hombro, tajo en diagonal y remate abajo."""
    # el Mariscal barre: lleva el mandoble atrás a la cadera y lo pasa a ras de cintura de lado a lado
    ANG = {"idle": -1.15, "w1": -1.1, "w2": -1.2, "a0": 2.75, "a1": 0.35, "a2": 0.1}
    def capa(c, p, f):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; vu = {"w1": 1, "w2": 2, "a1": 3, "a2": 4}.get(f, 0)
        c.poli([(nx - 3, ny + 1), (nx + 2, ny + 1), (cx - 1, cy + 6), (cx - 5, cy + 13), (cx - 11 - vu, cy + 13), (cx - 8 - vu, cy + 3)], "T", "capa",
               lambda x, y: "t" if x % 4 == 1 or x < cx - 9 else "T")
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 5, ny + 1), (nx + 6, ny + 1), (nx + 7, ny + 7), (cx + 5, cy + 2), (cx - 3, cy + 2), (nx - 6, ny + 7)], "s", "peto",
               lambda x, y: "S" if x < nx - 1 else "s" if x < nx + 4 else "d")
        c.linea((cx - 3, cy + 1), (cx + 5, cy + 1), "e", "_cinto"); c.pon(cx + 1, cy + 1, "G", "_cinto")
        c.poli([(nx - 6, ny), (nx - 2, ny - 2), (nx + 4, ny - 2), (nx + 8, ny), (nx + 7, ny + 2), (nx - 5, ny + 2)], "9", "piel", lambda x, y: "9" if y < ny + 1 else "0")
    def arma(c, p, f, mt, md):
        mandoble(c, md, ANG[f]); a = ANG[f]
        tip = (md[0] + math.cos(a) * 19, md[1] + math.sin(a) * 19)
        if f == "a1": EF.media_luna(c, md, 16, 2.5, a, 4)                           # el barrido por abajo, de atrás adelante
        if f == "a2": EF.media_luna(c, md, 16, 1.6, a, 5, alfa=200); EF.impacto(c, tip[0], tip[1], 4)
    return a_pie({"ojo": (255, 90, 58), "pierna": ("s", "d"), "brazo": ("s", "d"), "cabeza": CORONA_MARISCAL, "ancla": (-4, -12), "bota": "dddd",
                  "torso": torso, "capa": capa, "arma": arma, "arma_detras": True, "arma_delante_en": ("idle", "w1", "w2", "a1", "a2"), "poses": CUERPO_GOLPE, "puno": "d",
                  "lienzo": (44, 44), "desplaza": (2, 4),
                  "manos": {"idle": ((25, 23), (27, 22)), "w1": ((25, 24), (27, 23)), "w2": ((25, 23), (27, 22)),
                            "a0": ((17, 26), (18, 26)), "a1": ((27, 25), (29, 25)), "a2": ((29, 25), (31, 25))}})

# --------------------------------------------------------------------------------------------- túnicas: Hechicero, Capellán
def tunica(col, sombra, oscuro, raya=None):
    """una túnica larga que tapa las piernas; el bajo se mece con el paso (las piernas dicen hacia dónde)"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; pd, pt = p["pie_d"], p["pie_t"]
        def tela(x, y):
            if y > 34: return oscuro
            if raya and x in raya(nx) and y > ny + 8: return sombra
            return col if x < (nx + cx) / 2 else sombra
        mece = max(-1, min(1, round((pd[0] - 25) / 2)))               # lo que se mueve debajo: un píxel, no un pie
        c.poli([(nx - 4, ny), (nx + 4, ny), (cx + 6, cy - 2), (cx + 7 + mece, 37), (cx + mece, 38), (cx - 7 + mece, 37), (cx - 6, cy - 2)], col, "tunica", tela)
        c.pon(cx + 3 + mece * 2, 37, sombra, "tunica")
    return t

CAPUCHA_HECHICERO = ["...kkkkk....",
                     ".kkCCCCCkk..",
                     "kCCCCCCxxxk.",
                     "kCCCCxxxxxk.",
                     ".kCxfffffxk.",
                     ".kCxffofoxk.",
                     ".kCxfffffxk.",
                     "..kxxfffxk..",
                     "...kxxxxk..."]

def chispas(c, x, y, n, pieza="_chispa"):
    for k, (dx, dy, col) in enumerate(((0, 0, "E"), (-1, -1, "o"), (1, -1, "o"), (0, -2, "o"), (1, 1, "o"), (2, -2, "E"), (-2, -2, "E"), (3, 0, "E"), (2, 2, "o"), (-1, 2, "E"))):
        if k < n: c.pon(x + dx, y + dy, col, pieza)

def hechicero():
    """Hechicero de armas: túnica y capucha carmesí, colgante de oro; la varita con chispas. Camina recogido; alza la
    varita, apunta y lanza el conjuro."""
    def arma(c, p, f, mt, md):
        ang = {"a0": -1.35, "a1": -0.35, "a2": -0.2}.get(f, -0.9)
        tip = (md[0] + math.cos(ang) * 5, md[1] + math.sin(ang) * 5)
        c.linea(md, tip, "d", "arma")
        punta_v = (tip[0] + 1, tip[1] - 1)
        if f in ("idle", "w1", "w2"): EF.fx(c, punta_v[0], punta_v[1], (196, 236, 255), 200)
        if f == "a0": EF.brillo(c, punta_v, 2.5, (196, 236, 255), 220); EF.chispas(c, punta_v, 4, 3, semilla=2)   # la varita se carga
        if f == "a1": EF.brillo(c, punta_v, 3.5, EF.BLANCO, 255); EF.chispas(c, punta_v, 7, 5, semilla=3)
        if f == "a2":                                                                # y suelta el conjuro: un rayo que estalla
            EF.rayo_q(c, punta_v, (punta_v[0] + 15, punta_v[1] + 1), semilla=7, ramas=2, salto=3)
            EF.impacto(c, punta_v[0] + 15, punta_v[1] + 1, 4, cols=(EF.BLANCO, (196, 236, 255), (120, 200, 240)))
    def encima(c, p, f):
        nx, ny = p["cuello"]; c.pon(nx + 1, ny + 3, "g", "_colgante"); c.pon(nx + 1, ny + 2, "j", "_colgante")
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27))}
    POS.update({"w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
                "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))})
    return a_pie({"ojo": (143, 232, 255), "pierna": ("C", "x"), "brazo": ("C", "x"), "cabeza": CAPUCHA_HECHICERO, "ancla": (-5, -11),
                  "torso": tunica("C", "x", "z"), "sin_piernas": True, "arma": arma, "encima": encima, "poses": POS, "puno": "f",
                  "manos": {"idle": ((17, 24), (27, 22)), "w1": ((18, 25), (27, 23)), "w2": ((17, 24), (26, 22)),
                            "a0": ((16, 23), (30, 16)), "a1": ((17, 22), (30, 18)), "a2": ((16, 21), (31, 18))}})

CAPUCHA_CAPELLAN = ["....k....",
                    "...kPk...",
                    "..kPPpk..",
                    ".kPPPppk.",
                    ".kPPfffpk",
                    "kPPfofofk",
                    "kPpffpffk",
                    "kPppfffpk",
                    ".kpppppk."]

def capellan():
    """Capellán del Reino: hábito blanco, capucha de pico y la bolsa con la cruz. Es sanador y no ataca: sus tres
    fotogramas de acción son los de curar o revivir: alza el frasco, rocía el agua bendita hacia abajo, por delante, y
    suben motas de luz."""
    def arma(c, p, f, mt, md):
        c.rejilla(md[0] - 1, md[1] - 4, [".l.", "khk", "hEh", "hhk"], "frasco")
        # el agua bendita: gotas brillantes que caen por delante; al curar suben motas doradas
        gotas = {"a1": [(1, 3), (2, 6), (0, 9)], "a2": [(1, 4), (3, 8), (0, 11), (4, 13)]}.get(f, [])
        for (dx, dy) in gotas:
            EF.fx(c, md[0] + dx, md[1] + dy, EF.BLANCO); EF.fx(c, md[0] + dx, md[1] + dy - 1, (196, 230, 250), 200); EF.fx(c, md[0] + dx, md[1] + dy - 2, (150, 200, 236), 110)
        if f == "a2":
            for (dx, dy) in ((5, 10), (7, 6), (3, 3), (8, 12), (10, 8)):
                EF.fx(c, md[0] + dx, md[1] + dy, EF.ORO[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, md[0] + dx + ex, md[1] + dy + ey, EF.ORO[1], 170)
    def capa(c, p, f):
        cx, cy = p["cadera"]
        c.poli([(cx - 9, cy - 3), (cx - 5, cy - 3), (cx - 5, cy + 3), (cx - 9, cy + 3)], "L", "bolsa", lambda x, y: "L" if x < cx - 7 else "l")
        for (dx, dy) in ((-7, -2), (-7, -1), (-7, 0), (-8, -1), (-6, -1)): c.pon(cx + dx, cy + dy, "P", "_cruz")
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": (255, 240, 176), "pierna": ("P", "p"), "brazo": ("P", "p"), "cabeza": CAPUCHA_CAPELLAN, "ancla": (-4, -11),
                  "torso": tunica("P", "p", "i", raya=lambda nx: (nx - 2, nx + 3)), "sin_piernas": True, "capa": capa, "arma": arma, "poses": POS, "puno": "p",
                  "manos": {"idle": ((18, 24), (27, 20)), "w1": ((19, 25), (27, 21)), "w2": ((18, 24), (27, 21)),
                            "a0": ((17, 23), (31, 15)), "a1": ((18, 22), (29, 16)), "a2": ((17, 22), (29, 18))}})

# --------------------------------------------------------------------------------------------- Brurland: Eco de armas
CAPUCHA_ECO = [".....kk.....",
               "....kUUk....",
               "...kUUUYk...",
               "..kUUYYYYk..",
               "..kUYDDDYk..",
               ".kUYDDFDDYk.",
               ".kUYDFFFDYk.",
               ".kUYFDFDoYk.",
               ".kUYDDFDDYk.",
               ".kUYDFFFDYk.",
               ".kUYFDFDFYk.",
               ".kUUYDFDYYk.",
               "..kUYYYYYk.."]

def eco():
    """Eco de armas: espectro de capucha alta y cuello de escarcha, sin piernas: flota, se mece y deja jirones detrás.
    Ataca en estocada: retrocede flotando y se lanza con la espada de escarcha."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-2, 0), "a1": (2, 0), "a2": (3, 0)}
    MANO = {"idle": (30, 22), "w1": (30, 21), "w2": (30, 23), "a0": (26, 21), "a1": (33, 21), "a2": (34, 21)}
    for f in FOTOS:
        dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, (233, 251, 255), EQ); c.fuerte = ("brazo", "espada")
        cola = {"w1": 2, "w2": -1, "a1": 3, "a2": 4}.get(f, 0)
        c.poli([d(16, 19), d(25, 19), d(28, 25), d(27, 31), d(22, 34), d(16, 36), d(8 - cola, 33 + (cola > 2)), d(12, 28), d(13, 23)], "Y", "tunica",
               lambda x, y: "U" if x < 16 + dx and y < 27 + dy else ("I" if y > 30 + dy or x > 25 + dx else "Y"))
        for (x, y) in [(9 - cola, 34), (6 - cola, 33), (12, 36), (4 - cola, 32), (15, 36)]: c.pon(*d(x, y), "I", "tunica")
        c.tramo(d(18, 21), d(15, 24), 3, "Y", "I", "brazo_t")
        c.rejilla(15 + dx, 4 + dy, CAPUCHA_ECO, "cabeza")
        c.poli([d(14, 16), d(27, 16), d(28, 20), d(13, 20)], "Y", "tunica")
        for x in range(14, 28):
            c.pon(*d(x, 17), "E", "_escarcha"); c.pon(*d(x, 18), "E" if x % 3 else "U", "_escarcha")
            if x % 4 == 1: c.pon(*d(x, 19), "E", "_escarcha")
        mx, my = MANO[f]
        brazo(c, d(24, 20), ik(d(24, 20), (mx, my), 4, 4, 1), (mx, my), "Y", "I", "brazo_d", "I")
        L = 9 if f != "a0" else 7
        c.linea((mx + 1, my), (mx + L, my - 2), "E", "espada"); c.linea((mx + 1, my + 1), (mx + L, my - 1), "h", "espada"); c.linea((mx, my - 2), (mx, my + 2), "I", "espada")
        HIELO_E = (EF.BLANCO, (214, 240, 255), (150, 210, 240))
        if f == "a1": EF.velocidad(c, (mx + L - 1, my - 2), -0.2, 11, 2, col=(214, 240, 255))   # la estocada de escarcha
        if f == "a2":
            EF.impacto(c, mx + L + 1, my - 2, 4, cols=HIELO_E)
            for (ex, ey) in ((3, -4), (5, 2), (7, -1)): EF.fx(c, mx + L + ex, my + ey, (214, 240, 255), 200)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- montados
from brurland_tablero import pata
# patas del caballo por fotograma: (trasera lejana, delantera lejana, trasera cercana, delantera cercana)
PATAS = {
    "quieto": ([(17, 27), (16, 33), (17, 38), (16, 43)], [(37, 28), (38, 34), (38, 39), (38, 43)],
               [(20, 29), (20, 35), (21, 39), (20, 43)], [(34, 30), (34, 36), (34, 40), (34, 43)]),
    "tendido": ([(17, 26), (12, 31), (8, 35), (5, 39), (3, 41)], [(36, 27), (41, 32), (45, 37), (47, 40)],
                [(20, 29), (17, 34), (12, 37), (9, 41)], [(35, 30), (41, 34), (46, 36), (49, 39)]),
    "recogido": ([(17, 27), (21, 33), (24, 37), (27, 40)], [(37, 28), (33, 33), (30, 37), (29, 41)],
                 [(20, 29), (25, 34), (28, 38), (31, 42)], [(35, 30), (31, 35), (28, 38), (26, 41)]),
    "encabritado": ([(17, 27), (15, 33), (16, 38), (15, 43)], [(37, 26), (42, 25), (44, 30), (42, 33)],
                    [(20, 29), (19, 35), (20, 39), (19, 43)], [(35, 27), (40, 24), (43, 28), (41, 31)])}
TRANCO = {"idle": "quieto", "w1": "tendido", "w2": "recogido", "a0": "encabritado", "a1": "tendido", "a2": "tendido"}

def caballo(c, f, col, som, osc, cola_col, testera=None, dy=0, cabeza_baja=0):
    """caballo de perfil mirando a la derecha: patas por fotograma (galope tendido y recogido, quieto, encabritado)"""
    d = lambda pts: [(x, y + dy) for x, y in pts]
    tl, dl, tc, dc = PATAS[TRANCO[f]]
    sube = -2 if TRANCO[f] == "encabritado" else 0
    pata(c, d(tl), [5, 3, 2, 2], som, osc, "e", "pata_t1"); pata(c, d(dl), [4, 3, 2], som, osc, "e", "pata_d1")
    cl = {"tendido": [(13, 23), (5, 22), (2, 26), (8, 27)], "recogido": [(13, 23), (8, 27), (6, 32), (11, 29)]}.get(TRANCO[f], [(13, 23), (8, 26), (7, 32), (11, 30)])
    c.poli(d(cl), cola_col, "cola")
    c.poli(d([(14, 21 + sube), (37, 20 + sube), (41, 25), (39, 31), (17, 32), (12, 28), (12, 23)]), col, "cuerpo", lambda x, y: col if y < 25 + dy else som)
    cb = cabeza_baja
    c.poli(d([(35, 21 + sube), (41, 13 + sube + cb), (46, 14 + sube + cb), (45, 21 + sube), (40, 27)]), col, "cuello", lambda x, y: col if x < 43 else som)
    c.poli(d([(43, 12 + sube + cb), (48, 12 + sube + cb), (54, 18 + sube + cb), (54, 21 + sube + cb), (49, 21 + sube + cb), (44, 17 + sube + cb)]), testera or col, "cabeza_c",
           lambda x, y: (testera or col) if y < 17 + dy + sube + cb else ("s" if testera else som))
    c.pon(42, 10 + dy + sube + cb, osc, "orejas"); c.pon(43, 11 + dy + sube + cb, osc, "orejas"); c.pon(47, 15 + dy + sube + cb, "f", "cabeza_c")
    pata(c, d(tc), [5, 3, 2, 2], col, som, "e", "pata_t2"); pata(c, d(dc), [4, 3, 2], col, som, "e", "pata_d2")

YELMO_CABALLERO = ["..kkkk..",
                   ".kHHSsk.",
                   "kHSSSssk",
                   "kSkkkkdk",
                   "kSkoofdk",
                   "kSSsssdk",
                   ".kssssk."]

def caballero():
    """Caballero: a caballo con gualdrapa del bando, armadura con la franja roja y penacho; la lanza con su banderola.
    Al paso de galope con la lanza alta; para atacar se yergue, la baja en ristre y carga."""
    fotos = {}
    LANZA = {"idle": (-0.9, (31, 18)), "w1": (-0.75, (31, 18)), "w2": (-0.8, (31, 17)), "a0": (-1.25, (30, 16)), "a1": (-0.08, (32, 18)), "a2": (-0.04, (34, 18))}
    for f in FOTOS:
        c = Lienzo(58, 46, (255, 184, 74), EQ); c.fuerte = ("lanza", "brazo", "mano", "escudo")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "4", "5", "5", "e", testera="S", dy=dy, cabeza_baja=1 if f in ("a1", "a2") else 0)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(14, 20), (39, 19), (42, 26), (41, 35), (36, 34), (31, 36), (26, 34), (21, 36), (16, 34), (12, 35), (11, 26)]), "T", "gualdrapa",
               lambda x, y: "t" if y >= 33 + dy or (x + y) % 9 == 0 else "T")
        for (x, y) in [(28, 26), (27, 27), (29, 27), (28, 28)]: c.pon(x, y + dy, "g", "gualdrapa")
        ade = 2 if f in ("a1", "a2") else 0
        c.tramo((26, 21 + dy), (29, 27 + dy), 3, "s", "d", "pierna_j"); c.tramo((29, 27 + dy), (28, 31 + dy), 2, "s", "d", "pierna_j")
        c.poli(g([(23 + ade, 11), (30 + ade, 11), (31 + ade, 17), (29, 22), (24, 22), (22 + ade, 16)]), "S", "jinete", lambda x, y: "S" if x < 27 + ade else "s")
        c.linea((27 + ade, 13 + dy), (27, 21 + dy), "R", "_franja")
        c.poli(g([(22 + ade, 6), (17 + ade - ade * 2, 5), (13 + ade - ade * 2, 8), (18 + ade, 8), (21 + ade, 10)]), "R", "penacho", lambda x, y: "R" if y < 8 + dy else "r")
        c.rejilla(22 + ade, 5 + dy, YELMO_CABALLERO, "yelmo")
        c.poli(g([(20, 12), (25, 12), (25, 19), (22, 23), (20, 19)]), "T", "escudo", lambda x, y: "g" if x == 20 or y == 12 + dy else ("T" if x < 23 else "t"))
        ang, mano = LANZA[f]; mano = (mano[0] + ade, mano[1] + dy); ux, uy = math.cos(ang), math.sin(ang)
        culo = (mano[0] - ux * 12, mano[1] - uy * 12); punta = (mano[0] + ux * 24, mano[1] + uy * 24)
        asta(c, culo, punta, pieza="lanza"); punta_acero(c, punta, ang, 4, "lanza")
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 14)                # la carga en ristre
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5)
        bx, by = mano[0] + ux * 13, mano[1] + uy * 13
        c.poli([(bx, by), (bx + ux * 5, by + uy * 5), (bx + ux * 3 + 1, by + uy * 3 + 3), (bx + 1, by + 3)], "T", "banderola", lambda x, y: "T")
        brazo(c, (28 + ade, 14 + dy), ik((28 + ade, 14 + dy), mano, 3.5, 3.5, 1), mano, "S", "s", "brazo_d", "d")
        fotos[f] = c.imagen()
    return fotos

SOMBRERO_JINETE = ["...kkkkk...",
                   "..kHHSSsk..",
                   ".kHSSSSssk.",
                   "kkkkkkkkkkk",
                   "kSSSSSsssdk",
                   ".kkcccccck.",
                   "..kcffofok.",
                   "...kcccck.."]

def jinete():
    """Jinete ligero: caballo castaño con manta del bando, gambesón y capelina; jabalinas. Galopa echado sobre el cuello;
    para atacar arma el brazo atrás, lanza y la jabalina se va."""
    fotos = {}
    MANO = {"idle": (24, 9), "w1": (22, 7), "w2": (22, 8), "a0": (18, 6), "a1": (33, 8), "a2": (36, 12)}
    for f in FOTOS:
        c = Lienzo(58, 46, (255, 200, 106), EQ); c.fuerte = ("jabalina", "brazo", "mano")
        dy = {"w2": 1}.get(f, 0)
        caballo(c, f, "J", "K", "M", "e", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        for (x, y) in [(40, 14), (39, 16), (38, 18), (37, 20), (41, 13)]: c.pon(x, y + dy, "e", "_crin")
        c.poli(g([(22, 20), (32, 20), (33, 26), (21, 26)]), "T", "manta", lambda x, y: "T" if y < 24 + dy else "t")
        inc = 2 if f in ("w1", "w2", "a1", "a2") else 0                   # echado sobre el cuello al galope
        c.tramo((27, 21 + dy), (31, 26 + dy), 3, "y", "u", "pierna_j")
        c.poli(g([(25 + inc, 12), (31 + inc, 11), (35, 15), (33, 21), (26, 21)]), "B", "jinete", lambda x, y: "B" if x < 30 + inc else "y")
        c.linea((33 + inc, 12 + dy), (27, 20 + dy), "l", "_correa")
        mx, my = MANO[f]; my += dy; hombro = (27 + inc, 13 + dy)
        brazo(c, hombro, ik(hombro, (mx, my), 4, 4, -1 if f in ("a1", "a2") else 1), (mx, my), "B", "y", "brazo_t", "L")
        if f != "a2":
            ang = {"a0": -0.2, "a1": -0.25}.get(f, -0.45)
            ux, uy = math.cos(ang), math.sin(ang)
            c.linea((mx - ux * 12, my - uy * 12), (mx + ux * 12, my + uy * 12), "W", "jabalina"); punta_acero(c, (mx + ux * 12, my + uy * 12), ang, 3, "jabalina")
        else:
            EF.jabalina(c, 57, 3 + dy, -0.25, largo=13)                              # la jabalina vuela: madera y punta de hierro
        # el brazo que lanza es el de atrás: la cabeza va encima de él y de la jabalina
        c.rejilla(26 + inc, 4 + dy, SOMBRERO_JINETE, "cabeza")
        c.tramo((32 + inc, 14 + dy), (36, 18 + dy), 3, "B", "y", "brazo_d"); c.pon(37, 18 + dy, "L", "mano_d")
        fotos[f] = c.imagen()
    return fotos

def grifo():
    """Caballero grifo: grifo de plumas pardas y cabeza blanca de águila, el caballero de acero con la franja roja y la
    lanza. Aletea (alas arriba y abajo); para atacar alza las alas, se lanza con las garras por delante y clava la lanza."""
    fotos = {}
    ALA = {"idle": "media", "w1": "arriba", "w2": "abajo", "a0": "arriba", "a1": "abajo", "a2": "media", "v1": "arriba", "v2": "abajo"}
    for f in FOTOS + VUELO:
        c = Lienzo(58, 48, (230, 176, 74), EQ); c.fuerte = ("lanza", "brazo", "mano", "garra")
        dy = {"w1": -1, "w2": 1, "a0": -2, "a1": 0, "a2": 1, "v1": -1, "v2": 1}.get(f, 0); dx = {"a1": 1, "a2": 2}.get(f, 0)
        d = lambda pts: [(x + dx, y + dy) for x, y in pts]
        al = ALA[f]
        lejana = {"arriba": [(22, 20), (14, 2), (20, 1), (28, 14)], "media": [(22, 20), (10, 8), (16, 6), (28, 15)], "abajo": [(22, 21), (8, 30), (14, 32), (28, 19)]}[al]
        c.poli(d(lejana), "e", "ala_t", lambda x, y: "e" if (x + y) % 4 else "Z")
        pata(c, d([(16, 26), (11, 30), (6, 31), (2, 31)]), [5, 3, 2], "8", "5", "5", "pata_t1")
        c.poli(d([(12, 25), (5, 28), (2, 33), (6, 31)]), "8", "cola"); c.pon(1 + dx, 34 + dy, "e", "cola")
        # la pata delantera lejana: nace bajo el pecho, por detrás del cuerpo, y en sombra
        lej = {"a1": [(30, 28), (35, 31), (40, 32)], "a2": [(30, 28), (36, 30), (42, 30)]}.get(f, [(30, 28), (32, 33), (35, 36)])
        pata(c, d(lej), [4, 3], "8", "5", "j", "garra_lejana")
        lx, ly = d([lej[-1]])[0]; c.rejilla(int(lx), int(ly) - 1, ["jj", "j.", "j."], "garra_lejana")
        c.poli(d([(14, 22), (36, 20), (40, 25), (37, 31), (17, 32), (12, 28)]), "7", "cuerpo", lambda x, y: "6" if y < 24 + dy else "7" if y < 29 + dy else "8")
        pata(c, d([(19, 28), (14, 33), (9, 35), (5, 35)]), [5, 3, 2], "7", "8", "8", "pata_t2")
        c.poli(d([(34, 21), (39, 13), (45, 13), (44, 21), (39, 26)]), "P", "cuello", lambda x, y: "P" if x < 42 + dx else "p")
        c.rejilla(40 + dx, 9 + dy, ["..kkkk....", ".kPPPPk...", "kPPPPPPkk.", "kPPfoPPggk", "kpPPPPggjk", ".kppPPkjk.", "..kppk.k.."], "cabeza_g")
        garra = {"a1": [(35, 27), (41, 29), (46, 29)], "a2": [(35, 27), (42, 28), (48, 27)]}.get(f, [(35, 27), (39, 31), (43, 33)])
        pata(c, d(garra), [4, 3], "6", "7", "j", "garra")
        gx, gy = d([garra[-1]])[0]; c.rejilla(int(gx), int(gy) - 1, ["gg.", "g.g", "g.g"], "garra")
        c.tramo(*d([(26, 21), (28, 27)]), 3, "s", "d", "pierna_j")
        c.poli(d([(23, 11), (30, 11), (31, 17), (29, 22), (24, 22), (22, 16)]), "S", "jinete", lambda x, y: "S" if x < 27 + dx else "s")
        c.linea(*d([(27, 13), (27, 21)]), "R", "_franja")
        c.poli(d([(22, 6), (17, 5), (13, 8), (18, 8), (21, 10)]), "R", "penacho", lambda x, y: "R" if y < 8 + dy else "r")
        c.rejilla(22 + dx, 5 + dy, YELMO_CABALLERO, "yelmo")
        cercana = {"arriba": [(20, 21), (8, 8), (2, 0), (14, 1), (24, 8), (30, 16)], "media": [(20, 21), (6, 14), (0, 10), (12, 8), (24, 12), (30, 17)],
                   "abajo": [(20, 22), (6, 32), (2, 38), (14, 36), (26, 26), (30, 19)]}[al]
        c.poli(d(cercana), "l", "ala_d", lambda x, y: "L" if (x * 2 + y) % 9 == 0 else ("l" if (x + y) % 5 else "e"))
        ang = {"a0": -0.5, "a1": -0.12, "a2": -0.05}.get(f, -0.14)
        mano = d([(31, 16)])[0]; ux, uy = math.cos(ang), math.sin(ang)
        c.linea((mano[0] - ux * 17, mano[1] - uy * 17), (mano[0] + ux * 22, mano[1] + uy * 22), "W", "lanza")
        punta_acero(c, (mano[0] + ux * 22, mano[1] + uy * 22), ang, 4, "lanza")
        tip = (mano[0] + ux * 26, mano[1] + uy * 26)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 14)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5)
        brazo(c, d([(28, 14)])[0], ik(d([(28, 14)])[0], mano, 3, 3, 1), mano, "S", "s", "brazo_d", "d")
        fotos[f] = c.imagen()
    return fotos

from habilidades_lider import con_habilidad, HABILIDAD
FACCIONES = {"caballeros-del-reino": [("guerrero", "Miliciano", miliciano), ("piquero", "Piquero", piquero), ("paladin", "Escudero", escudero),
                                      ("picaro", "Batidor", batidor), ("cazador", "Montaraz", montaraz), ("heraldo", "Heraldo", heraldo),
                                      ("lider", "Mariscal", con_habilidad(mariscal, "caballeros-del-reino")), ("arcanista", "Hechicero", hechicero), ("capellan", "Capellán", capellan),
                                      ("eco", "Eco de armas", eco), ("caballero", "Caballero", caballero), ("jinete", "Jinete ligero", jinete),
                                      ("jinete_alado", "Caballero grifo", grifo)]}

# --------------------------------------------------------------------------------------------- salida
def hoja(fac, lista):
    E = 5; anchos = [max(im.width for im in fotos.values()) for _, _, fotos in lista]
    altos = [max(im.height for im in fotos.values()) for _, _, fotos in lista]; ys = [sum(a + 6 for a in altos[:k]) for k in range(len(altos))]
    Hh = Image.new("RGBA", ((max(anchos) + 4) * (len(FOTOS) + 2) * E, sum(a + 6 for a in altos) * E), (70, 84, 66, 255)); d = ImageDraw.Draw(Hh)
    for j, (clave, nombre, fotos) in enumerate(lista):
        for i, f in enumerate([k for k in FOTOS + VUELO if k in fotos]):
            im = fotos[f].resize((fotos[f].width * E, fotos[f].height * E), Image.NEAREST)
            Hh.alpha_composite(im, (i * (max(anchos) + 4) * E, ys[j] * E + (altos[j] - fotos[f].height) * E))
        d.text((2, ys[j] * E + 2), nombre, fill=(255, 255, 255))
    Hh.save(os.path.join(HOJAS, "anim_%s.png" % fac))
    # el gif: los pasos en bucle y luego el ataque
    for clave, nombre, fotos in lista:
        vuela = "v1" in fotos
        orden = (["idle", "v1", "idle", "v2"] * 2 if vuela else []) + ["w1", "w2"] * 4 + ["idle", "a0", "a1", "a2", "a2", "idle"] if vuela else \
                ["idle", "w1", "idle", "w2"] * 2 + ["idle", "a0", "a1", "a2", "a2", "idle"]
        dur = ([260] * 8 + [110] * 8 if vuela else [160] * 8) + [300, 220, 90, 260, 120, 300]
        cuadros = []
        for f in orden:
            im = fotos[f]; fondo = Image.new("RGBA", (im.width * 6, im.height * 6), (70, 84, 66, 255)); fondo.alpha_composite(im.resize((im.width * 6, im.height * 6), Image.NEAREST)); cuadros.append(fondo.convert("RGB"))
        cuadros[0].save(os.path.join(HOJAS, "anim_%s_%s.gif" % (fac, clave)), save_all=True, append_images=cuadros[1:], duration=dur, loop=0)

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    for fac, tropas in FACCIONES.items():
        lista = [(k, n, f()) for k, n, f in tropas if not pedidos or k in pedidos]
        if "--exportar" in sys.argv:
            dest = os.path.join(AQUI, "..", "..", "assets", "fractura", "figuras", fac); os.makedirs(dest, exist_ok=True)
            for clave, _, fotos in lista:
                orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
                tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
                for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
                tira.save(os.path.join(dest, clave + "_anim.png"))
        hoja(fac, lista); print("ok", fac, [k for k, _, _ in lista])
