"""Clanes de Okran, a mano. Mismo método que Nikaalia v2: esqueleto primero (cuello, hombros, codos, muñecas), torso en V,
brazos con codo, manos que agarran, luz de lado en planos y pocos colores.
Hay versión de mujer en las tropas cuya cara se ve (guerrero, cazador, chamán, berserker) y una variante goliath
(cosmética, por soldado) en el guerrero y en el bruto. El portador de colmillos es goliath.
Uso: python okran_retratos.py [clave ...]   (escribe en assets/fractura/retratos/okran/ y heroes/ebonrabia.png; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, spline, W, H
from nikaalia_retratos import cara, nariz, boca, cejas, cuello, volumen, luz_borde
from nikaalia_v2 import torso, pecho, brazo, mano
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio\assets\fractura\retratos"
OJOS = {"guerrero": "#ffd24a", "cazador": "#ffd24a", "arcanista": "#9af27a", "chaman": "#9af27a", "paladin": "#ffb03a", "picaro": "#ffd24a",
        "berserker": "#ff5a3a", "piquero": "#ffd24a", "jinete": "#ffd24a", "hostigador": "#ffd24a", "aguila": "#ffd27a", "eco": "#e9fbff",
        "lider": "#ffd24a", "heroe:ebonrabia": "#ff3a2a"}

PIEL = (176, 132, 100); GOL = (146, 152, 156); CUERO = (112, 82, 58); PELO_OSC = (58, 42, 32); PIEL_ANIMAL = (100, 78, 56)
HUESO = (214, 200, 170); AZUL = (70, 96, 150); OCRE = (170, 90, 50)

# ---------------- piezas ----------------
def pelaje(r, pts, color, pieza, claro=0.35, osc=0.35):
    """piel de animal: borde dentado (sin suavizar) y mechones sueltos más claros y más oscuros"""
    # vetas del pelo: rayas cortas en diagonal, oscuras, y alguna punta clara; nada de motas sueltas
    def tex(x, y, k, c):
        # planos lisos, como el pelo del Acechador del usuario: solo alguna veta diagonal suelta (2-3 px) y separada
        d = (x * 2 - y) % 11
        if d == 0 and (x * 5 + y * 3) % 7 < 3: return mezcla(c, (20, 14, 12), osc)
        if d == 6 and (x * 3 + y) % 13 == 0: return mezcla(c, (220, 200, 170), claro * 0.6)
        return None
    return r.forma(pts, color, pieza, suave=False, textura=tex)

def manto_piel(r, color, alto=44, ancho=1.0):
    """manto de piel sobre los hombros, con el borde de abajo en picos; 'ancho' lo estrecha o ensancha según el cuerpo"""
    pts = [(1, 66), (4, alto + 4), (14, alto - 2), (30, alto), (46, alto - 2), (56, alto + 4), (59, 66), (53, 60), (48, 66), (42, 58), (36, 62), (30, 56), (24, 62), (18, 58), (12, 66), (7, 60)]
    pts = [(30 + (x - 30) * ancho, y) for (x, y) in pts]
    return pelaje(r, pts, color, "manto")

def persona(r, sexo, piel, cx=30, top=22, goliath=False, barba=None, pelo=PELO_OSC, pintura=None, trenzas=True, ojo_y=None):
    """cabeza y cuello. Hombre: mandíbula ancha, cejas pesadas, barba opcional. Mujer: mandíbula más fina, labios, trenzas.
    Goliath: piel gris con manchas como piedra, frente y mandíbula grandes, calvo con tatuajes."""
    f = sexo == "f"
    cuello(r, cx, top + 18, top + 27, 5 if not goliath else 7, piel)
    if goliath:
        pts = [(cx - 7, top), (cx + 7, top), (cx + 9, top + 7), (cx + 8, top + 17), (cx + 4, top + 23), (cx - 4, top + 23), (cx - 8, top + 17), (cx - 9, top + 7)]
    elif f:
        pts = [(cx - 6, top + 1), (cx + 6, top + 1), (cx + 7, top + 8), (cx + 6, top + 15), (cx + 2, top + 21), (cx - 2, top + 21), (cx - 6, top + 15), (cx - 7, top + 8)]
    else:
        pts = [(cx - 6, top), (cx + 6, top), (cx + 8, top + 8), (cx + 7, top + 16), (cx + 3, top + 22), (cx - 3, top + 22), (cx - 7, top + 16), (cx - 8, top + 8)]
    cp = cara(r, pts, piel)
    if goliath:
        for (x, y) in cp:
            if azar(x * 3, y) < 0.09: r.pon(x, y, mezcla(piel, (40, 44, 50), 0.35), "_piedra")
        for (x, y) in [(cx - 1, top + 1), (cx - 1, top + 2), (cx, top + 3), (cx + 1, top + 4), (cx - 6, top + 6), (cx - 5, top + 7), (cx + 5, top + 6), (cx + 6, top + 7)]: r.pon(x, y, (70, 90, 110), "_tatuaje")
    oy = ojo_y or top + 9
    volumen(r, cp, piel, oy + 5, (cx - 4, cx + 3))
    if pintura:
        for (x, y) in cp:
            if oy - 1 <= y <= oy + 1 and abs(x - cx) <= 8: r.pon(x, y, mezcla(piel, pintura, 0.75), "_pintura")
    r.ojos([(cx - 4, oy), (cx + 2, oy)], 2)
    ccej = mezcla(pelo, (0, 0, 0), 0.2) if (pelo and not goliath) else mezcla(piel, (0, 0, 0), 0.5)
    if f: cejas(r, [(cx - 5, oy - 2), (cx - 4, oy - 2), (cx - 3, oy - 2), (cx + 2, oy - 2), (cx + 3, oy - 2), (cx + 4, oy - 2)], ccej)
    else: cejas(r, [(cx - 6, oy - 2), (cx - 5, oy - 2), (cx - 4, oy - 2), (cx - 3, oy - 1), (cx + 2, oy - 1), (cx + 3, oy - 2), (cx + 4, oy - 2), (cx + 5, oy - 2)], ccej)
    nariz(r, cx - 1, oy + 1, oy + 5, piel, ancha=not f)
    if f:   # boca como la de la Arquera del usuario: una línea corta de piel más oscura, sin labios pintados
        boca(r, [(cx - 2, oy + 9), (cx - 1, oy + 9), (cx, oy + 9), (cx + 1, oy + 9)], piel, 0.5)
    else: boca(r, [(cx - 3, oy + 9), (cx - 2, oy + 9), (cx - 1, oy + 9), (cx, oy + 9), (cx + 1, oy + 9), (cx + 2, oy + 9)], piel, 0.55)
    if barba and not f:
        r.forma([(cx - 7, top + 15), (cx - 3, top + 19), (cx + 3, top + 19), (cx + 7, top + 15), (cx + 6, top + 24), (cx + 2, top + 30), (cx - 2, top + 30), (cx - 6, top + 24)], barba, "barba",
                textura=lambda x, y, k, c: mezcla(c, (20, 14, 10), 0.35) if x % 2 == 0 and y > top + 21 else None)
        boca(r, [(cx - 2, oy + 9), (cx - 1, oy + 9), (cx, oy + 9), (cx + 1, oy + 9)], barba, 0.7)
    if not goliath and pelo:
        # pelo: echado atrás, con el nacimiento algo irregular
        r.forma([(cx - 8, top + 8), (cx - 8, top), (cx - 3, top - 4), (cx + 4, top - 4), (cx + 8, top), (cx + 8, top + 8), (cx + 6, top + 2), (cx + 1, top + 1), (cx - 4, top + 2), (cx - 6, top + 3)], pelo, "pelo",
                textura=lambda x, y, k, c: mezcla(c, (150, 120, 90), 0.3) if (x + y) % 5 == 0 and k <= 2 else None)
        if f:
            # el pelo con volumen redondo alrededor de la cabeza, como el de la Arquera, con algún mechón claro
            r.forma([(cx - 10, top + 14), (cx - 11, top + 4), (cx - 7, top - 4), (cx, top - 6), (cx + 7, top - 4), (cx + 11, top + 4), (cx + 10, top + 14),
                     (cx + 8, top + 8), (cx + 7, top + 2), (cx - 7, top + 2), (cx - 8, top + 8)], pelo, "pelo_volumen", suave=False,
                    textura=lambda x, y, k, c: mezcla(c, (170, 140, 110), 0.3) if (x * 3 + y * 5) % 13 == 0 else None)
        if f and trenzas:
            for lado in (-1, 1):
                r.trazo([(cx + lado * 8, top + 6), (cx + lado * 9, top + 18), (cx + lado * 8, top + 30), (cx + lado * 9, top + 38)], 3, pelo, "trenza%d" % lado)
                for yy in range(top + 10, top + 38, 4): r.pon(cx + lado * 8.5, yy, mezcla(pelo, (0, 0, 0), 0.4), "_trenza%d" % lado)
                r.pon(cx + lado * 9, top + 39, (190, 160, 90), "_cuenta%d" % lado)
    return cp

def hacha(r, mango_de, mango_a, cabeza, lado=1, metal=(156, 156, 160), madera=(110, 80, 52), pieza="hacha", grande=1.0, girar=False):
    """hacha de verdad: mango con el puño atado en cuero y un pomo, y una hoja grande con barba (el filo curvo y claro hacia
    fuera, el lomo recto pegado al mango)"""
    r.trazo([mango_de, mango_a], 3, madera, pieza + "_mango")
    r.bola(mango_de[0], mango_de[1], 1.6, 1.6, mezcla(madera, (0, 0, 0), 0.3), pieza + "_pomo", grano=0)
    hx, hy = cabeza; g = grande
    # girar=True: la hoja gira con el mango (si el mango va inclinado, la hoja también)
    vx, vy = mango_a[0] - mango_de[0], mango_a[1] - mango_de[1]
    th = math.atan2(vx, -vy) if girar else 0.0; co, si = math.cos(th), math.sin(th)
    P = lambda dx, dy: (hx + (lado * dx * g) * co - (dy * g) * si, hy + (lado * dx * g) * si + (dy * g) * co)
    r.forma([P(0, -6), P(4, -7), P(10, -12), P(14, -4), P(14, 4), P(11, 12), P(6, 8), P(3, 5), P(0, 5)], metal, pieza + "_hoja", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (60, 60, 66), 0.35) if abs(x - hx) <= 2 * g else None)
    for k in range(-11, 12):   # el filo, claro, siguiendo la curva de fuera
        t = k / 11.0
        q = P(14 - 3.5 * t * t, k * 0.75)
        r.pon(q[0], q[1], mezcla(metal, (255, 255, 255), 0.55), "_" + pieza + "_filo")
    r.pon(hx, hy - 1, (60, 44, 30), "_" + pieza + "_clavo")

def maza(r, puno, punta, w0=3, w1=8, madera=(104, 76, 50), pieza="tronco"):
    """un tronco por maza: fino donde se agarra y cada vez más gordo hacia la punta, con nudos, corteza y muñones de rama"""
    n = 10; rr = rampa(madera)
    pts = [(puno[0] + (punta[0] - puno[0]) * i / n, puno[1] + (punta[1] - puno[1]) * i / n) for i in range(n + 1)]
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        w = w0 + (w1 - w0) * ((i + 1) / n) ** 1.4
        r.tramo(a, b, w, rr[1], rr[3], pieza)
    dx, dy = punta[0] - puno[0], punta[1] - puno[1]; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L; vx, vy = -uy, ux
    for t, lado, l in [(0.55, 1, 4), (0.8, -1, 5), (0.92, 1, 3)]:   # muñones de rama
        bx, by = puno[0] + dx * t, puno[1] + dy * t
        wt = (w0 + (w1 - w0) * t ** 1.4) / 2
        r.trazo([(bx + vx * lado * wt, by + vy * lado * wt), (bx + vx * lado * (wt + l) + ux * 2, by + vy * lado * (wt + l) + uy * 2)], 2, madera, pieza + "_rama%d" % int(t * 10))
    for t in (0.35, 0.65, 0.85):   # nudos y vetas de la corteza
        bx, by = puno[0] + dx * t, puno[1] + dy * t
        r.pon(bx, by, mezcla(madera, (30, 20, 12), 0.5), "_" + pieza + "_nudo%d" % int(t * 100))
        r.pon(bx + vx, by + vy, mezcla(madera, (30, 20, 12), 0.4), "_" + pieza + "_nudo%d" % int(t * 100))
    for i in range(2, n): 
        q = pts[i]; r.pon(q[0] - vx * 1.2, q[1] - vy * 1.2, mezcla(madera, (220, 190, 150), 0.25), "_" + pieza + "_luz%d" % i)

def anatomia(r, t, cx, cuello_y, piel, ancho=8):
    """pecho al descubierto: clavículas, pectorales, la línea del esternón, abdominales insinuados y el ombligo"""
    osc = lambda f: mezcla(piel, (20, 14, 12), min(0.8, f * 1.4)); luz = mezcla(piel, (255, 240, 220), 0.28)
    dentro = lambda x, y: (round(x), round(y)) in t
    for lado in (-1, 1):
        for k in range(2, ancho):   # clavícula: una línea clara con su sombra debajo
            x, y = cx + lado * k, cuello_y + 3 + k * 0.25
            if dentro(x, y): r.pon(x, y, luz, "_anat"); r.pon(x, y + 1, osc(0.2), "_anat")
        for k in range(1, ancho + 1):   # la curva de abajo del pectoral
            x, y = cx + lado * k, cuello_y + 13 - (k / ancho) ** 2 * 3
            if dentro(x, y): r.pon(x, y, osc(0.35), "_anat")
    for y in range(cuello_y + 6, cuello_y + 13): 
        if dentro(cx, y): r.pon(cx, y, osc(0.25), "_anat")
    for dy in (17, 21, 25):
        for x in (cx - 3, cx - 2, cx + 2, cx + 3):
            if dentro(x, cuello_y + dy): r.pon(x, cuello_y + dy, osc(0.22), "_anat")
        if dentro(cx, cuello_y + dy): r.pon(cx, cuello_y + dy, osc(0.3), "_anat")
    if dentro(cx, cuello_y + 28): r.pon(cx, cuello_y + 28, osc(0.5), "_anat")

def torso_recto(r, cx, top, ancho, color, pieza, caida=4, cuello=5):
    """torso con esquinas, sin forma de huevo: la base del cuello, la pendiente del trapecio, la esquina del hombro y el costado
    que baja recto"""
    pts = [(cx - ancho - 1, 76), (cx - ancho - 1, top + caida + 7), (cx - ancho + 1, top + caida + 2), (cx - ancho + 5, top + caida),
           (cx - cuello, top), (cx + cuello, top), (cx + ancho - 5, top + caida), (cx + ancho - 1, top + caida + 2), (cx + ancho + 1, top + caida + 7), (cx + ancho + 1, 76)]
    return r.forma(pts, color, pieza, suave=False)

# ---------------- las tropas ----------------
def guerrero(sexo="m", goliath=False):
    """Guerrero de clan: manto de pieles, pintura de guerra azul en los ojos y el hacha a dos manos apoyada en el hombro.
    Las dos manos agarran el mango: cada puño va centrado en la línea del mango, que asoma por encima y por debajo."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("hacha",)
    f = sexo == "f"
    piel = GOL if goliath else PIEL
    an = 20 if goliath else (15 if f else 18)            # la guerrera, más estrecha de hombros; el goliath, más ancho
    torso_recto(r, 30, 45, an, CUERO, "torso", caida=3 if f else 4, cuello=4 if f else 5)
    manto_piel(r, (94, 86, 76), ancho=1.06 if goliath else (0.84 if f else 1.0))      # piel de lobo, gris pardo
    persona(r, sexo, piel, goliath=goliath, barba=(86, 60, 40) if not (goliath or f) else None, pintura=AZUL)
    # el mango cruza en diagonal; la hoja queda junto a la cabeza, sobre el hombro derecho
    A, B = (16.0, 76.0), (50.0, 16.0)
    en = lambda y: (A[0] + (B[0] - A[0]) * (A[1] - y) / (A[1] - B[1]), y)      # el punto del mango a la altura y
    hacha(r, A, B, (47, 20), lado=1, grande=0.95)
    hi = en(66); hd = en(45)
    ai = 6 if f else 7
    brazo(r, (30 - an + 2, 53), (30 - an + 3, 70), hi, piel, "brazo_i", ancho=ai)
    mano(r, hi, (30 - an + 3, 70), piel, "mano_i")
    brazo(r, (30 + an - 2, 53), (30 + an + 3, 66), hd, piel, "brazo_d", ancho=ai)
    mano(r, hd, (30 + an + 3, 66), piel, "mano_d")
    # el mango vuelve a verse entre los dedos: un píxel por encima y otro por debajo de cada puño
    for (x, y) in (hi, hd):
        for dy in (-4, 4):
            q = en(y + dy); r.pon(q[0], q[1], (110, 80, 52), "hacha_mango")
    # brazaletes de cuero en los antebrazos
    r.trazo([(hi[0] - 5, hi[1] + 1), (hi[0] - 4, hi[1] + 4)], 2, CUERO, "_brazalete_i")
    r.trazo([(hd[0] + 7, hd[1] + 6), (hd[0] + 9, hd[1] + 9)], 2, CUERO, "_brazalete_d")
    return r

def cazador(sexo="m"):
    """Lanzador de huesos: chaleco de cuero, collar de dientes, una jabalina de hueso alzada para lanzar y otras a la espalda."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("jabalina",)
    # las jabalinas de la espalda asoman por el hombro izquierdo
    for i, x in enumerate((8, 11, 14)): r.trazo([(x + 4, 56), (x, 26 + i * 3)], 1, HUESO, "_aljaba%d" % i); r.pon(x, 25 + i * 3, (240, 232, 210), "_aljaba%d" % i)
    f = sexo == "f"
    an = 13 if f else 15                     # delgado y fibroso; ella, más estrecha todavía
    torso_recto(r, 30, 46, an, PIEL, "torso", caida=3, cuello=4)
    if f:
        # chaleco cerrado y cruzado, atado con una tira
        r.forma([(30 - an + 2, 76), (30 - an + 2, 54), (24, 49), (36, 49), (30 + an - 2, 54), (30 + an - 2, 76)], (66, 46, 34), "chaleco", suave=False,
                textura=lambda x, y, k, c: mezcla(c, (60, 40, 28), 0.45) if x - y // 2 in (5, 6) else None)
        r.trazo([(20, 64), (40, 62)], 1, (150, 110, 70), "_tira")
    else:
        # chaleco abierto: dos paños de cuero a los lados y el pecho al aire con puntos de pintura ocre
        anatomia(r, set((x, y) for x in range(18, 43) for y in range(46, 77)), 30, 46, PIEL, ancho=7)
        for (x, y) in ((27, 58), (29, 59), (31, 59), (33, 58), (28, 62), (32, 62), (30, 64), (26, 66), (34, 66)): r.pon(x, y, OCRE, "_puntos")
        for lado in (-1, 1):
            X = lambda d: 30 + lado * d
            r.forma([(X(an - 1), 76), (X(an - 1), 54), (X(an - 5), 49), (X(7), 50), (X(8), 62), (X(9), 76)], (66, 46, 34), "chaleco%d" % lado, suave=False,
                    textura=lambda x, y, k, c: mezcla(c, (60, 40, 28), 0.4) if y % 6 == 0 else None)
    for i in range(9):
        x = 23 + i * 1.75; y = 50 + abs(i - 4) * -0.5 + 4
        r.pon(x, y, (232, 224, 200), "_diente"); r.pon(x, y + 1, (200, 190, 168), "_diente")
    persona(r, sexo, PIEL, barba=None, pintura=OCRE)
    if sexo != "f":
        for (x, y) in [(36, 18), (37, 16), (38, 14)]: r.pon(x, y, (170, 60, 40), "_pluma")
    else:
        for (x, y) in [(23, 17), (22, 15), (21, 13)]: r.pon(x, y, (170, 60, 40), "_pluma")
    # el brazo de lanzar, con el codo alto, y la jabalina por encima de la cabeza
    brazo(r, (30 + an + 1, 52), (56, 40), (48, 30), PIEL, "brazo_d", ancho=5 if f else 6)
    r.trazo([(58, 34), (26, 14)], 2, HUESO, "jabalina")
    r.forma([(20, 11), (25, 9), (30, 13), (26, 16)], (240, 232, 210), "jabalina_punta", suave=False)
    r.trazo([(53, 32), (56, 33)], 2, CUERO, "_atadura_j")
    mano(r, (47.5, 28.5), (56, 40), PIEL, "mano_d")
    r.trazo([(53.5, 38), (51.5, 34)], 3, CUERO, "_brazal_d")           # brazal de cuero en el antebrazo
    brazo(r, (30 - an - 1, 53), (30 - an - 3, 70), (30 - an, 84), PIEL, "brazo_i", ancho=5 if f else 6)
    r.trazo([(30 - an - 3, 72), (30 - an - 2, 76)], 3, CUERO, "_brazal_i")
    return r

def arcanista():
    """Chamán de huesos: la mandíbula superior de un oso le tapa la frente y los ojos, con los dientes hacia abajo; collar de
    huesos, manto oscuro y un bastón con sonajas."""
    r = Retrato(hexc(OJOS["arcanista"]))
    MANTO = (62, 50, 44)
    torso(r, 30, 46, 49, 49, 18, 18, MANTO, "torso")
    pelaje(r, [(2, 76), (5, 54), (16, 46), (30, 48), (44, 46), (55, 54), (58, 76)], MANTO, "manto")
    cuello(r, 30, 40, 50, 5, PIEL)
    cp = cara(r, [(24, 30), (36, 30), (37, 36), (34, 42), (30, 45), (26, 42), (23, 36)], PIEL)
    for (x, y) in cp:
        if y >= 39: r.pon(x, y, mezcla(PIEL, (20, 16, 16), 0.7), "_pintura")      # la barbilla pintada de negro
    boca(r, [(28, 40), (29, 40), (30, 40), (31, 40), (32, 40)], PIEL, 0.3)
    # la mandíbula de oso como máscara
    m = r.forma([(18, 22), (24, 15), (30, 14), (36, 15), (42, 22), (40, 32), (35, 34), (30, 33), (25, 34), (20, 32)], HUESO, "mascara",
                textura=lambda x, y, k, c: mezcla(c, (120, 108, 90), 0.4) if (x * 5 + y * 3) % 11 == 0 else None)
    for cx in (25, 35): r.bola(cx, 26, 2.5, 2.5, (30, 26, 24), "cuenca%d" % cx, grano=0)
    r.ojos([(24, 26), (34, 26)], 2, gesto=False)
    r.forma([(28, 28), (32, 28), (31, 32), (29, 32)], (40, 34, 30), "nariz_oso", suave=False)
    for lado in (-1, 1): r.trazo([(30 + lado * 5, 33), (30 + lado * 5, 38), (30 + lado * 4, 40)], 1, (240, 232, 210), "colmillo%d" % lado)
    for x in (22, 25, 28, 32, 35, 38):   # los dientes del oso, hacia abajo
        r.pon(x, 34, (240, 232, 210), "_diente"); r.pon(x, 35, (240, 232, 210), "_diente")
        if x in (25, 35): r.pon(x, 36, (240, 232, 210), "_diente")
    # collar de huesos
    for i in range(7): r.trazo([(22 + i * 2.6, 52 + abs(i - 3) * -0.6 + 2), (22 + i * 2.6, 55 + abs(i - 3) * -0.6 + 2)], 1, HUESO, "_hueso%d" % i)
    # el bastón con sonajas, a la izquierda
    r.trazo([(10, 76), (11, 18)], 2, (96, 70, 46), "baston")
    for (x, y) in [(8, 20), (14, 22), (9, 26), (13, 28)]: r.bola(x, y, 1.3, 1.6, HUESO, "_sonaja%d" % y, grano=0)
    r.trazo([(11, 18), (8, 14)], 1, HUESO, "_cuerno_b"); r.trazo([(11, 18), (14, 14)], 1, HUESO, "_cuerno_b2")
    brazo(r, (12, 53), (8, 68), (12, 56), MANTO, "brazo_i", ancho=6)
    mano(r, (11, 54), (8, 68), PIEL, "mano_i")
    brazo(r, (48, 53), (52, 70), (40, 64), MANTO, "brazo_d", ancho=6)
    mano(r, (38.5, 63.5), (52, 70), PIEL, "mano_d")
    return r

def chaman(sexo="m"):
    """Chamán del clan: la cara pintada con rayas blancas, una corona de plumas, collar de cuentas y un bastón con amuletos."""
    r = Retrato(hexc(OJOS["chaman"]))
    PIELES = (86, 78, 70)          # piel gris parda, más oscura que la cara y las manos
    # corona de plumas detrás de la cabeza
    for i, ang in enumerate((-125, -105, -90, -75, -55)):
        a = math.radians(ang); x0, y0 = 30 + math.cos(a) * 6, 20 + math.sin(a) * 4
        col = [(200, 190, 170), (150, 60, 44), (200, 190, 170), (60, 60, 70), (200, 190, 170)][i]
        r.trazo([(x0, y0), (30 + math.cos(a) * 18, 22 + math.sin(a) * 16)], 2, col, "pluma%d" % i)
    f = sexo == "f"
    an = 14 if f else 16; esc = 0.86 if f else 1.0
    # el cuerpo viejo: hombros caídos y estrechos
    torso_recto(r, 30, 46, an, PIELES, "torso", caida=7, cuello=4)
    # el manto de pieles, ceñido a los hombros caídos, con mechones en el borde de los hombros y abajo
    X = lambda x: 30 + (x - 30) * esc
    pelaje(r, [(X(6), 76), (X(7), 62), (X(9), 57), (X(7), 55), (X(12), 53), (X(11), 51), (X(17), 50), (X(22), 47), (X(30), 49), (X(38), 47),
               (X(43), 50), (X(49), 51), (X(48), 53), (X(53), 55), (X(51), 57), (X(53), 62), (X(54), 76)], PIELES, "manto", claro=0.25)
    cp = persona(r, sexo, PIEL, barba=(80, 62, 48), pelo=(48, 36, 30))
    for (x, y) in cp:   # rayas blancas verticales en las mejillas
        if x in (24, 25, 35, 36) and 30 <= y <= 38: r.pon(x, y, (226, 220, 206), "_raya")
    for i in range(8):   # collar de cuentas de colores
        r.pon(23 + i * 2, 52 + (1 if i in (0, 7) else 0), [(190, 70, 50), (70, 150, 120), (230, 196, 100)][i % 3], "_cuenta")
    r.trazo([(50, 76), (49, 16)], 2, (96, 70, 46), "baston")
    for (x, y, c) in [(46, 20, (200, 190, 170)), (53, 22, (150, 60, 44)), (47, 26, (90, 120, 90)), (52, 28, (200, 190, 170))]:
        r.trazo([(49, y - 3), (x, y)], 1, (90, 70, 50), "_cuerda%d" % y); r.pon(x, y + 1, c, "_amuleto%d" % y); r.pon(x, y + 2, c, "_amuleto%d" % y)
    brazo(r, (X(47), 55), (X(53), 68), (50, 56), PIELES, "brazo_d", ancho=5 if f else 6)
    mano(r, (49.5, 54), (X(53), 68), PIEL, "mano_d")
    brazo(r, (X(13), 55), (X(9), 70), (X(12), 84), PIELES, "brazo_i", ancho=5 if f else 6)
    return r

def paladin(goliath=False):
    """Bruto de las Tierras Altas: un hombre bestia con cabeza de bisonte o un goliath de piel gris; hombros enormes y un
    tronco por maza apoyado en el hombro."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("tronco",)
    if goliath:
        tg = torso_recto(r, 30, 44, 20, GOL, "torso", caida=5, cuello=6)
        anatomia(r, tg, 30, 44, GOL, 9)
        r.trazo([(16, 48), (40, 76)], 2, CUERO, "_correa_g")
        pelaje(r, [(12, 76), (14, 71), (30, 69), (46, 71), (48, 76)], PIEL_ANIMAL, "cinto")
        pelaje(r, [(3, 60), (8, 44), (22, 40), (16, 52), (10, 62)], PIEL_ANIMAL, "piel_hombro")
        persona(r, "m", GOL, top=18, goliath=True)
        maza(r, (40, 52), (60, 26), 3, 9)
        r.trazo([(12, 78), (40, 52)], 3, (104, 76, 50), "tronco_mango")
        brazo(r, (52, 49), (57, 64), (44, 50), GOL, "brazo_d", ancho=9)
        mano(r, (41, 51), (57, 64), GOL, "mano_d", ancho=3.2)
        brazo(r, (8, 49), (6, 68), (22, 66), GOL, "brazo_i", ancho=9)
        mano(r, (24, 66), (6, 68), GOL, "mano_i", ancho=3.2)
        return r
    BIS = (78, 58, 42); MELENA = (52, 38, 28)
    torso_recto(r, 30, 44, 24, BIS, "torso", caida=2, cuello=8)      # la joroba: hombros altos y casi sin cuello
    # melena encrespada sobre los hombros y la nuca
    pelaje(r, [(2, 60), (6, 38), (18, 26), (30, 24), (42, 26), (54, 38), (58, 60), (48, 52), (40, 58), (30, 50), (20, 58), (12, 52)], MELENA, "melena", claro=0.2)
    # cuernos que salen de los lados y suben
    for lado in (-1, 1): r.trazo([(30 + lado * 9, 24), (30 + lado * 17, 22), (30 + lado * 20, 14), (30 + lado * 18, 9)], lambda t: 4 if t < 0.4 else 3 if t < 0.8 else 2, HUESO, "cuerno%d" % lado)
    # la cabeza de bisonte: frente ancha, hocico corto y ancho
    r.forma([(22, 22), (30, 19), (38, 22), (40, 32), (37, 42), (30, 46), (23, 42), (20, 32)], BIS, "cabeza", textura=lambda x, y, k, c: mezcla(c, MELENA, 0.5) if y < 27 and azar(x, y) < 0.4 else None)
    r.forma([(24, 36), (36, 36), (37, 44), (30, 48), (23, 44)], (150, 128, 106), "hocico")      # el morro claro: la cabeza se lee sobre la melena
    for (x, y) in [(26, 41), (27, 41), (33, 41), (34, 41)]: r.pon(x, y, (28, 20, 16), "_ollar")
    r.ojos([(24, 31), (34, 31)], 2, gesto=True)
    maza(r, (40, 52), (60, 26), 3, 9)
    r.trazo([(12, 78), (40, 52)], 3, (104, 76, 50), "tronco_mango")
    brazo(r, (52, 49), (57, 64), (44, 50), BIS, "brazo_d", ancho=9)
    mano(r, (41, 51), (57, 64), (120, 96, 76), "mano_d", ancho=3.2)
    brazo(r, (8, 49), (6, 68), (22, 66), BIS, "brazo_i", ancho=9)
    mano(r, (24, 66), (6, 68), (120, 96, 76), "mano_i", ancho=3.2)
    return r

def zarpa(r, cx, cy, color, pieza, abierta=True, lado=1):
    """mano de hombre lobo: palma, cuatro dedos largos y las garras claras en la punta"""
    r.bola(cx, cy, 3, 2.6, color, pieza)
    for k in range(4):
        dx = (k - 1.5) * 1.6
        tip = (cx + dx * (1.6 if abierta else 1.0), cy - 5 - (1 if k in (1, 2) else 0))
        r.trazo([(cx + dx, cy - 1), tip], 1, color, pieza + "_dedo%d" % k)
        r.pon(tip[0], tip[1] - 1, (232, 224, 204), "_" + pieza + "_garra%d" % k)
    r.trazo([(cx - lado * 3, cy), (cx - lado * 5, cy - 3)], 1, color, pieza + "_pulgar")

def picaro():
    """Acechador de estepa: hombre lobo erguido, cuerpo de hombre cubierto de pelo, con la pose de enseñar las garras: el
    antebrazo cruzado ante el pecho, el puño a la altura del hombro contrario y tres garras largas que salen de los nudillos
    en diagonal hacia arriba; la otra mano abajo, también con las garras fuera. Gruñe: cejas hundidas, morro arrugado y dientes."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("garras_d", "garras_i")
    GRIS = (112, 104, 96); BRAZO = (82, 76, 72); OSC = (58, 52, 50); CREMA = (214, 204, 184); TOSTADO = (164, 126, 88)
    HIERBA = (170, 150, 92); PECHO = (164, 156, 142); HUESO = (232, 224, 204); HUESO_S = (176, 166, 148)
    pelo = lambda x, y, k, c: mezcla(c, OSC, 0.45) if azar(x, y) < 0.1 else None
    r.forma([(8, 76), (8, 60), (10, 54), (15, 51), (23, 48), (37, 48), (45, 51), (50, 54), (52, 60), (52, 76)], GRIS, "torso", textura=pelo, suave=False)
    r.forma([(20, 53), (30, 52), (40, 53), (41, 62), (37, 76), (23, 76), (19, 62)], PECHO, "pecho", suave=False,
            textura=lambda x, y, k, c: mezcla(c, GRIS, 0.5) if azar(x + 3, y) < 0.18 else None)
    for y in (66, 70, 74): r.pon(28, y, mezcla(PECHO, (30, 24, 22), 0.35), "_abd"); r.pon(32, y, mezcla(PECHO, (30, 24, 22), 0.35), "_abd")
    # la otra mano, abajo a la izquierda, con las garras hacia abajo
    brazo(r, (12, 56), (7, 67), (9, 76), BRAZO, "brazo_i", ancho=6)
    for k in range(3):
        r.trazo([(6 + k * 2, 74), (1 + k * 2.5, 76 + 0)], 1, HUESO, "garras_i")
    # esclavina de hierba
    r.forma([(11, 55), (15, 49), (24, 46), (36, 46), (45, 49), (49, 55), (44, 57), (38, 54), (22, 54), (16, 57)], HIERBA, "esclavina", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (100, 86, 50), 0.5) if (x * 3 + y) % 4 == 0 else None)
    for x in (13, 16, 41, 44, 47):
        r.trazo([(x, 54), (x + (0.5 if x > 30 else -0.5), 60 + x % 3)], 1, mezcla(HIERBA, (240, 226, 180), 0.25), "_brizna%d" % x)
    # el brazo de las garras: del hombro derecho al codo, y el antebrazo sube cruzando el pecho
    brazo(r, (48, 56), (47, 71), (25, 60), BRAZO, "brazo_d", ancho=7)
    # el puño cerrado, con los nudillos marcados
    r.forma([(19, 56), (25, 54), (29, 57), (28, 63), (22, 64), (18, 61)], BRAZO, "puno")
    for (x, y) in ((20, 57), (22, 56), (24, 55)): r.pon(x, y, mezcla(BRAZO, (200, 190, 176), 0.35), "_nudillo")
    # tres garras largas de los nudillos, en diagonal hacia arriba a la izquierda, algo curvas
    for k, (x0, y0) in enumerate(((19, 57), (21, 56), (23, 55))):
        pts = [(x0, y0), (x0 - 7, y0 - 7 - k), (x0 - 13, y0 - 15 - k * 1.5)]
        r.trazo(pts, lambda t: 2 if t < 0.35 else 1, HUESO, "garras_d")
        q = spline(pts, 6, False)
        for (x, y) in q[len(q) // 3::3]: r.pon(x + 1, y, HUESO_S, "_garra_sombra")
    # gorguera
    r.forma([(20, 44), (30, 40), (40, 44), (38, 50), (30, 53), (22, 50)], CREMA, "gorguera", textura=lambda x, y, k, c: mezcla(c, GRIS, 0.5) if azar(x, y) < 0.3 else None)
    # orejas echadas un poco hacia atrás (enfado)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(6), 20), (X(15), 8), (X(15), 23)], OSC, "oreja%d" % lado)
        r.forma([(X(9), 19), (X(13.5), 12), (X(13.5), 21)], CREMA, "oreja_in%d" % lado, suave=False)
    # la cabeza, con el hocico más largo para abrir la boca
    r.forma([(30, 16), (39, 19), (44, 27), (42, 36), (37, 45), (30, 50), (23, 45), (18, 36), (16, 27), (21, 19)], GRIS, "cabeza",
            textura=lambda x, y, k, c: OSC if (abs(x - 30) <= 2 and y < 34) else (CREMA if (abs(x - 30) >= 6 and 31 <= y <= 42) else None))
    r.forma([(26, 33), (34, 33), (35, 40), (30, 42), (25, 40)], TOSTADO, "hocico")
    # morro arrugado por el gruñido
    for (x, y) in ((27, 35), (28, 36), (32, 36), (33, 35), (27, 38), (33, 38)): r.pon(x, y, mezcla(TOSTADO, (40, 26, 20), 0.55), "_arruga")
    r.forma([(27, 39), (33, 39), (32, 42), (28, 42)], (30, 26, 28), "trufa"); r.pon(28, 39, (110, 104, 110), "trufa")
    # la boca abierta: encía, dientes de arriba y abajo y los cuatro colmillos
    r.forma([(25, 43), (35, 43), (34, 49), (30, 51), (26, 49)], (70, 26, 32), "boca")
    for x in range(26, 35): r.pon(x, 43, (156, 70, 80), "_encia"); r.pon(x, 44, HUESO if x % 2 else HUESO_S, "_dientes")
    for x in range(27, 34): r.pon(x, 49, HUESO if x % 2 else HUESO_S, "_dientes")
    for x in (26, 34): r.pon(x, 45, HUESO, "_colmillo"); r.pon(x, 46, HUESO, "_colmillo")
    for x in (27, 33): r.pon(x, 48, HUESO, "_colmillo"); r.pon(x, 47, HUESO, "_colmillo")
    # ojos y cejas hundidas hacia el centro
    r.ojos([(23, 28), (35, 28)], 2)
    for lado in (-1, 1):
        for k in range(6): r.pon(30 + lado * (9 - k), 25 + k * 0.5, (28, 22, 22), "_ceja")
        r.pon(30 + lado * 3, 27, (28, 22, 22), "_ceja")
    return r

def berserker(sexo="m"):
    """Berserker: torso desnudo lleno de cicatrices, pelo salvaje, los dientes apretados y un hacha en cada mano, alzadas."""
    r = Retrato(hexc(OJOS["berserker"])); r.fuerte += ("hacha",)
    PB = (166, 120, 92); PELO = (122, 52, 30)
    f = sexo == "f"; an = 13 if f else 15; ab = 6 if f else 7
    t = torso_recto(r, 30, 46, an, PB, "torso", caida=1, cuello=4 if f else 5)      # brazos en alto: el hombro sube y el trapecio se recoge
    anatomia(r, t, 30, 46, PB, 7)
    # arnés de cuero en diagonal y el cinturón de piel: rompen el torso desnudo
    r.trazo([(18, 52), (42, 74)], 2, CUERO, "arnes"); r.bola(30, 63, 1.5, 1.5, (170, 140, 80), "_hebilla", grano=0)
    pelaje(r, [(14, 76), (16, 70), (30, 68), (44, 70), (46, 76)], PIEL_ANIMAL, "cinto")
    for pts in ([(22, 56), (26, 60), (25, 64)], [(34, 62), (38, 58)], [(18, 66), (24, 70)], [(36, 68), (40, 72), (39, 75)]):
        r.trazo(pts, 1, (210, 150, 140), "_cicatriz%d" % pts[0][0])
    if sexo == "f": r.forma([(17, 58), (43, 58), (43, 65), (17, 65)], (90, 66, 48), "venda", suave=False, textura=lambda x, y, k, c: mezcla(c, (40, 28, 20), 0.4) if y == 63 else None)
    cp = persona(r, sexo, PB, pelo=None, barba=None)
    # dientes apretados
    for x in range(27, 33): r.pon(x, 31 + 9, (214, 204, 182) if x % 2 else (180, 170, 150), "_dientes")      # color hueso, con la separación
    r.pon(26, 40, (60, 30, 30), "_dientes"); r.pon(33, 40, (60, 30, 30), "_dientes")
    # pelo salvaje en mechones
    for i in range(9):
        a = math.radians(-170 + i * 20); x0, y0 = 30 + math.cos(a) * 7, 24 + math.sin(a) * 5
        r.trazo([(x0, y0), (30 + math.cos(a) * (14 + (i % 3) * 2), 24 + math.sin(a) * (11 + (i % 2) * 3))], 3 if sexo != "f" else 2, PELO, "mechon%d" % i)
    if sexo == "f":
        for lado in (-1, 1): r.trazo([(30 + lado * 8, 28), (30 + lado * 11, 42), (30 + lado * 10, 52)], 3, PELO, "melena%d" % lado)
    # las dos hachas alzadas, una a cada lado
    # las hachas: el mango atraviesa el puño (asoma por debajo con su pomo) e inclinado un poco hacia fuera; la hoja gira con él
    for lado, (hx, hy), codo, hom in ((-1, (9.5, 33), (4, 44), (30 - an, 49)), (1, (50.5, 33), (56, 44), (30 + an, 49))):    # el brazo nace en la esquina del hombro
        dx, dy = 0.6 * lado, -0.8          # el mango cruza el antebrazo en ángulo: el pomo asoma por dentro, la cabeza hacia fuera
        brazo(r, hom, codo, (hx + 0.5 * lado, hy + 1), PB, "brazo_%s" % ("i" if lado < 0 else "d"), ancho=ab)
        hacha(r, (hx - dx * 8, hy - dy * 8), (hx + dx * 17, hy + dy * 17), (hx + dx * 14, hy + dy * 14), lado=-lado,
              pieza="hacha_%s" % ("i" if lado < 0 else "d"), grande=0.8, girar=True)
        r.trazo([(hx - dx * 3.5, hy - dy * 3.5), (hx - dx * 5.5, hy - dy * 5.5)], 3, CUERO, "hacha_%s_puno" % ("i" if lado < 0 else "d"))   # el puño de cuero bajo la mano
        mano(r, (hx, hy), codo, PB, "mano_%s" % ("i" if lado < 0 else "d"))
    return r

def piquero():
    """Portador de colmillos: un goliath con una lanza rematada por un colmillo de mamut curvo; piel echada sobre un hombro.
    La piel va pegada a la piel del goliath: sigue el contorno del hombro y no lo levanta (la altura del hombro la da el cuerpo)."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("lanza",)
    tp = torso(r, 28, 46, 48, 49, 19, 19, GOL, "torso", estrecha=5)
    anatomia(r, tp, 28, 46, GOL, 8)
    brazo(r, (7, 52), (5, 70), (8, 84), GOL, "brazo_i", ancho=8)
    # el hombro izquierdo sube hasta donde llegaba la piel: trapecio y deltoides del propio cuerpo
    r.forma([(3, 60), (3, 52), (6, 46), (12, 43), (19, 42), (24, 45), (26, 51), (12, 56)], GOL, "torso_hombro")
    # la piel del hombro: la forma de siempre, pero recortada por arriba al contorno del cuerpo (torso y brazo)
    cuerpo = {p for p, (c, pz) in r.px.items() if pz.startswith("torso") or pz.startswith("brazo_i")}
    arriba = {}
    for (x, y) in cuerpo: arriba[x] = min(arriba.get(x, 99), y)
    zona = r.mascara([(2, 62), (6, 46), (20, 42), (26, 50), (18, 58), (10, 66)], suave=False)
    rr = rampa(PIEL_ANIMAL)
    for (x, y) in sorted(zona):
        if x not in arriba or y < arriba[x] - 1: continue          # una capa fina: como mucho un píxel por encima del cuerpo
        k = 1 if y - arriba[x] <= 1 else 2 if (x + y) % 9 else 3       # el borde de arriba con luz, vetas sueltas
        r.pon(x, y, rr[k], "piel_hombro")
    r.trazo([(8, 56), (44, 76)], 3, CUERO, "_correa")
    persona(r, "m", GOL, cx=28, top=20, goliath=True)
    # la lanza a la derecha, de pie, con el colmillo curvo arriba
    r.trazo([(52, 76), (52, 22)], 3, (104, 78, 52), "lanza")
    r.trazo([(52, 24), (54, 14), (52, 6), (47, 1)], lambda t: 4 if t < 0.4 else 3 if t < 0.8 else 2, (226, 214, 180), "lanza_colmillo")
    r.trazo([(50, 26), (55, 26)], 2, CUERO, "_atadura")
    brazo(r, (48, 52), (56, 64), (53, 48), GOL, "brazo_d", ancho=8)
    mano(r, (52.5, 46), (56, 64), GOL, "mano_d", ancho=3)
    return r

def jinete():
    """Jinete de lobo, con la composición del jinete de Brurland pero con el lobo como es: el jinete detrás, a la izquierda,
    con la cara a la vista; la cabeza del lobo baja, delante de su pecho, de perfil y gruñendo; detrás, un cuello corto y
    grueso cubierto de pelaje que se funde con los hombros del animal. Riendas de cuero que el jinete agarra con el puño."""
    r = Retrato(hexc(OJOS["jinete"])); r.fuerte += ("cabeza_lobo", "lomo_lobo")
    LOBO = (146, 138, 126); OSC = (58, 52, 50); CLARO = (214, 206, 192); CRIN = (60, 56, 58); LOMO = (98, 92, 86); CAPA = (98, 80, 60); CUEROJ = (120, 90, 62)
    # el jinete
    # torso con esquinas: el cuello, la pendiente del trapecio, la esquina del hombro y el brazo que cae recto
    r.forma([(0, 76), (0, 55), (3, 50), (10, 47), (17, 44), (26, 44), (33, 47), (38, 50), (40, 56), (40, 76)], CAPA, "cuerpo", suave=False)
    pelaje(r, [(0, 54), (3, 49), (10, 46), (17, 44), (16, 49), (9, 52), (2, 57)], (120, 96, 70), "piel_hombro", claro=0.2)
    r.trazo([(8, 50), (34, 76)], 2, CUEROJ, "_correa")
    cuello(r, 21, 36, 46, 4, PIEL)
    cara(r, [(12, 19), (28, 18), (30, 27), (28, 35), (22, 41), (15, 36), (11, 27)], PIEL, sombra_y=21)
    r.ojos([(15, 26), (23, 26)], 2)
    cejas(r, [(14, 24), (15, 24), (16, 24), (22, 24), (23, 24), (24, 24)], PELO_OSC)
    for (x, y) in [(14, 29), (15, 30), (16, 29)]: r.pon(x, y, AZUL, "_pintura")
    nariz(r, 19, 29, 32, PIEL)
    boca(r, [(17, 36), (18, 36), (19, 36), (20, 36), (21, 36)], PIEL)
    r.forma([(11, 26), (10, 17), (15, 12), (23, 11), (29, 14), (29, 19), (23, 16), (16, 18), (13, 24)], (36, 30, 30), "pelo",
            textura=lambda x, y, k, c: (84, 76, 76) if (x + y) % 4 == 0 and k <= 2 else None)
    r.bola(19, 9, 3, 3, (36, 30, 30), "mono", grano=0)
    r.trazo([(16, 12), (22, 12)], 1, CUEROJ, "_tira")
    r.trazo([(20, 7), (23, 0)], 1, (210, 200, 180), "pluma1"); r.trazo([(18, 7), (16, 0)], 1, (150, 60, 44), "pluma2")
    # el cuello del lobo: sale de la nuca y baja en diagonal; crin oscura erizada por arriba, garganta clara por abajo
    r.forma([(44, 30), (50, 32), (56, 38), (60, 44), (60, 76), (40, 76), (37, 66), (33, 56), (30, 50)], LOMO, "lomo_lobo", suave=False,
            textura=lambda x, y, k, c: mezcla(c, OSC, 0.5) if (x * 2 + y) % 7 == 0 else None)
    r.forma([(30, 50), (36, 50), (40, 58), (43, 76), (38, 76), (35, 66), (32, 58)], CLARO, "garganta", suave=False,
            textura=lambda x, y, k, c: mezcla(c, LOMO, 0.4) if (x + y * 2) % 5 == 0 else None)
    for (x, y) in ((31, 56), (34, 63), (37, 70)): r.forma([(x, y), (x - 3, y + 3), (x + 1, y + 2)], CLARO, "_mechon%d" % y, suave=False)
    for (x, y) in ((45, 30), (49, 32), (53, 35), (56, 38), (59, 42)):
        r.forma([(x - 2.5, y + 1.5), (x + 3, y - 6), (x + 2.5, y + 2.5)], CRIN, "crin%d" % x, suave=False)
    r.forma([(43, 31), (48, 31), (53, 34), (58, 40), (60, 44), (60, 50), (55, 44), (50, 38), (45, 35)], CRIN, "crin_base", suave=False)
    # la cabeza: eje de la nuca (48, 36) a la trufa (14, 53), casi horizontal
    A = (48.0, 36.0); B = (19.0, 51.0)
    ux, uy = B[0] - A[0], B[1] - A[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
    px, py = -uy, ux          # perpendicular hacia arriba (la frente)
    P = lambda t, o: (A[0] + ux * L * t + px * o, A[1] + uy * L * t + py * o)
    arriba = [(0.0, 7), (0.18, 8.5), (0.36, 8), (0.48, 5.5), (0.7, 4.2), (0.9, 3.2), (1.0, 2)]
    abajo = [(1.0, -2.5), (0.85, -4), (0.6, -5.5), (0.4, -7.5), (0.2, -8.5), (0.0, -7)]
    r.forma([P(t, o) for t, o in arriba] + [P(t, o) for t, o in abajo], LOBO, "cabeza_lobo",
            textura=lambda x, y, k, c: mezcla(c, OSC, 0.35) if azar(x, y) < 0.08 else None)
    r.forma([P(0.3, 7.8), P(0.5, 5.3), P(0.95, 3), P(0.95, 1.4), P(0.5, 3), P(0.3, 5)], mezcla(LOBO, OSC, 0.55), "_silla_morro")
    r.forma([P(0.25, -2), P(0.55, -1.5), P(0.95, -1.2), P(0.9, -3.6), P(0.6, -5.3), P(0.3, -7)], CLARO, "mandibula")
    for (t, d) in ((0.05, 0), (0.18, 1)):
        b0, b1 = P(t - 0.05, 7 + d), P(t + 0.07, 8 + d)
        punta = (b0[0] + 2 + d, b0[1] - 11)
        r.forma([b0, punta, b1], LOBO, "oreja%d" % d)
        r.forma([(b0[0] + 1.5, b0[1] - 1), (punta[0], punta[1] + 4), (b1[0] - 1.5, b1[1] - 1)], OSC, "oreja_in%d" % d, suave=False)
    for k in range(16):
        x, y = P(0.55 + k * 0.026, -1.2)
        r.pon(x, y, (150, 70, 80), "_encia"); r.pon(x, y + 1, (236, 228, 210) if k % 3 else (184, 176, 164), "_dientes")
    for t in (0.62, 0.9):
        x, y = P(t, -2.2); r.pon(x, y, (244, 238, 224), "_colmillo"); r.pon(x, y + 1, (244, 238, 224), "_colmillo")
    tx, ty = P(1.0, 0)
    r.forma([(tx - 1.5, ty - 1.5), (tx + 1.5, ty - 2), (tx + 1.5, ty + 1), (tx - 1, ty + 1.5)], (30, 26, 28), "trufa", suave=False); r.pon(tx - 1, ty - 1, (150, 144, 150), "trufa")
    for t in (0.66, 0.72, 0.78):
        x, y = P(t, 2.8); r.pon(x, y, OSC, "_arruga"); r.pon(x + 0.5, y + 1, OSC, "_arruga")
    ex, ey = P(0.32, 3)
    for (dx, dy, c) in ((-1, 1, (24, 20, 20)), (0, 0, (224, 156, 60)), (1, 0, (224, 156, 60)), (2, 0, (24, 20, 20))): r.pon(ex + dx, ey + dy, c, "_ojo_lobo")
    for k in range(4): r.pon(ex - 1 + k, ey - 1.5 + k * 0.3, (28, 22, 22), "_ceja_lobo")
    # riendas: de la comisura a la mano del jinete
    cx, cy = P(0.55, -2.5)
    r.trazo([(cx, cy), (18, 62), (12, 64)], 1, CUEROJ, "rienda")
    r.trazo([(2, 72), (6, 67)], 5, CAPA, "antebrazo")
    mano(r, (11, 64), (4, 70), PIEL, "mano")
    return r

def hostigador():
    """Arquero de estepa: delgado, de tres cuartos, con el arco tenso: el brazo del arco estirado a la izquierda y la mano de
    la cuerda junto a la barbilla. A su lado, el lobo asoma la cabeza de frente (como en las fotos)."""
    r = Retrato(hexc(OJOS["hostigador"]))
    CAPA = (92, 78, 62); CUERO2 = (126, 96, 66); LOBO = (124, 116, 106); OSC = (70, 64, 60); CREMA = (216, 206, 188); TOST = (160, 122, 86)
    # el arquero: torso fino y girado, el hombro del arco adelantado
    r.forma([(10, 76), (11, 60), (14, 54), (20, 51), (26, 48), (31, 49), (35, 53), (37, 60), (38, 76)], CAPA, "cuerpo", suave=False)
    r.trazo([(16, 54), (34, 72)], 2, CUERO2, "_correa")
    cuello(r, 26, 38, 49, 3, PIEL)
    cara(r, [(21, 24), (31, 23), (33, 30), (31, 38), (27, 42), (22, 38), (20, 30)], PIEL, sombra_y=27)
    r.ojos([(23, 31), (29, 31)], 2)
    boca(r, [(25, 38), (26, 38), (27, 38)], PIEL)
    # capucha de cuero lisa: un borde claro alrededor de la cara, la costura por el centro y la punta caída atrás
    CUEROC = (112, 86, 60)
    r.forma([(17, 38), (16, 24), (20, 16), (27, 13), (34, 15), (38, 22), (37, 30), (36, 40), (33, 30), (31, 23), (22, 23), (20, 31)], CUEROC, "capucha")
    r.forma([(36, 20), (42, 22), (40, 28), (37, 26)], CUEROC, "capucha_punta")
    for (x, y) in [(20, 25), (20, 29), (21, 32), (22, 23), (25, 22), (28, 22), (31, 23), (33, 26), (34, 30), (34, 34)]: r.pon(x, y, mezcla(CUEROC, (240, 220, 180), 0.35), "_borde")
    for y in range(14, 22): r.pon(27, y, mezcla(CUEROC, (30, 20, 12), 0.45), "_costura")
    # el arco, de pie a la izquierda, y el brazo que lo empuja estirado
    r.trazo([(5, 66), (2, 48), (5, 30)], 2, (138, 104, 66), "arco")
    r.trazo([(18, 54), (11, 51), (6, 49)], 4, CAPA, "brazo_arco")
    mano(r, (4.5, 48.5), (14, 52), PIEL, "mano_arco")
    # la flecha y la cuerda tensa hasta la mano de la barbilla
    r.linea((5, 30), (27, 44), (224, 216, 200), "_cuerda"); r.linea((5, 66), (27, 44), (224, 216, 200), "_cuerda")
    r.trazo([(27, 44), (2, 48)], 1, (170, 140, 96), "flecha"); r.pon(1, 48, (200, 200, 204), "flecha")
    r.trazo([(36, 56), (40, 48), (30, 44)], 4, CAPA, "brazo_cuerda")
    mano(r, (27.5, 44), (40, 48), PIEL, "mano_cuerda", ancho=2.4)
    # el lobo a su lado, la cabeza de frente
    r.forma([(38, 76), (40, 62), (48, 56), (58, 58), (60, 76)], LOBO, "lomo")
    for lado in (-1, 1):
        X = lambda d: 49 + lado * d
        r.forma([(X(3), 40), (X(8), 28), (X(10), 41)], OSC, "oreja_l%d" % lado)
        r.forma([(X(5), 39), (X(7.5), 31), (X(8.5), 39)], CREMA, "oreja_li%d" % lado, suave=False)
    r.forma([(49, 36), (55, 38), (58, 44), (56, 51), (52, 58), (49, 61), (46, 58), (42, 51), (40, 44), (43, 38)], LOBO, "cabeza_l",
            textura=lambda x, y, k, c: OSC if (abs(x - 49) <= 1 and y < 52) else (CREMA if (abs(x - 49) >= 4 and 48 <= y <= 56) else None))
    r.forma([(47, 50), (51, 50), (52, 56), (49, 60), (46, 56)], TOST, "hocico_l")
    r.forma([(47, 56), (51, 56), (50, 59), (48, 59)], (28, 24, 26), "trufa_l")
    for (x, y) in [(45, 45), (46, 45), (52, 45), (53, 45)]: r.pon(x, y, (210, 150, 60), "_ojo_lobo")
    return r

def aguila():
    """Halcón de las cumbres, de frente como en las fotos: cabeza ancha de copa plana, ojos grandes y redondos bajo una ceja
    clara, la cera amarilla en la base del pico gris oscuro que se curva hacia abajo, la garganta blanca, el pecho claro con
    rayas pardas y las alas pardas moteadas de blanco."""
    r = Retrato(hexc(OJOS["aguila"]))
    PARDO = (112, 76, 48); CARA = (150, 108, 70); BLANCO = (228, 218, 200); CREMA = (216, 194, 158); CERA = (230, 192, 70); PICO = (66, 68, 76)
    motas = lambda x, y, k, c: (BLANCO if azar(x, y) < 0.07 else (mezcla(c, (40, 26, 16), 0.4) if (x + y * 3) % 7 == 0 else None))
    # alas a los lados, pardas y moteadas
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(30), 76), (X(29), 54), (X(22), 44), (X(13), 46), (X(14), 76)], PARDO, "ala%d" % lado, textura=motas)
        for k in range(3): r.linea((X(18 + k * 4), 50 + k * 2), (X(17 + k * 4), 76), mezcla(PARDO, (30, 20, 12), 0.45), "_pluma%d%d" % (lado, k))
    # pecho claro con rayas
    r.forma([(15, 76), (16, 54), (24, 47), (36, 47), (44, 54), (45, 76)], CREMA, "pecho",
            textura=lambda x, y, k, c: mezcla(c, PARDO, 0.65) if (azar(x // 2, y // 3) < 0.25 and (y % 3) != 0) else None)
    # la cabeza
    r.forma([(17, 15), (30, 13), (43, 15), (47, 21), (48, 30), (45, 40), (38, 46), (30, 49), (22, 46), (15, 40), (12, 30), (13, 21)], PARDO, "cabeza",
            textura=lambda x, y, k, c: (BLANCO if (abs(x - 30) < 7 and y > 40) else (CARA if abs(x - 30) > 9 and y > 26 else (mezcla(c, (60, 40, 24), 0.4) if azar(x, y) < 0.15 and y < 24 else None))))
    # la ceja clara y la raya oscura detrás del ojo
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        for k in range(8): r.pon(X(6 + k), 27 + (k * k) / 28.0, BLANCO, "_ceja")
        for k in range(5): r.pon(X(13 + k * 0.6), 31 + k, (80, 52, 32), "_raya")
    # los ojos: grandes, redondos, con anillo oscuro, iris y pupila
    for (cx, cy, lado) in ((20, 29, -1), (39, 29, 1)):
        # el ojo: iris pardo con la pupila, sin anillo; la ceja le cae por encima y le da la mirada dura
        for (x, y) in [(cx, cy), (cx + 1, cy), (cx + 2, cy), (cx, cy + 1), (cx + 1, cy + 1), (cx + 2, cy + 1), (cx + 1, cy + 2)]: r.pon(x, y, (140, 90, 50), "iris%d" % cx)
        r.pon(cx + 1, cy, (18, 12, 10), "_pupila%d" % cx); r.pon(cx + 1, cy + 1, (18, 12, 10), "_pupila%d" % cx)
        for x in range(cx - 1, cx + 4): r.pon(x, cy - 1, (70, 48, 30), "_parpado%d" % cx)
        r.pon(cx + (2 if lado < 0 else 0), cy, hexc(OJOS["aguila"]), "_brillo%d" % cx)        # el destello: es lo que brilla en el juego
    # cera amarilla y pico curvo
    r.forma([(26, 30), (34, 30), (35, 34), (25, 34)], CERA, "cera")
    r.pon(28, 32, (110, 80, 30), "cera")
    r.forma([(26, 33), (34, 33), (33, 38), (31, 43), (30, 46), (29, 43), (27, 38)], PICO, "pico")
    for y in range(34, 41): r.pon(28, y, (118, 120, 128), "pico")
    for (a, b) in (((25, 34), (21, 36)), ((35, 34), (39, 36))): r.linea(a, b, CERA, "_comisura")
    return r

def eco():
    """Eco de los ancestros, con la fórmula de los Ecos del usuario (Brurland y Osses): mortaja alta con capucha en punta,
    colores pálidos, un vacío oscuro por cara con el detalle de la facción y algo en el cuello. Lo de Okran: la capucha es
    la cabeza de una gran bestia, con dos cuernos cortos de hueso, y el vacío lo enmarcan sus colmillos como una boca;
    al cuello, un collar de colmillos; abajo, la tela se deshace en humo."""
    r = Retrato(hexc(OJOS["eco"])); r.fuerte += ("vacio",)
    HUMO = (176, 186, 190); PLIEGUE = (138, 148, 154); CLARO = (204, 212, 212); HUESO_E = (226, 222, 206); VACIO = (26, 30, 32)
    # la mortaja: lados rectos que caen desde los hombros, con pliegues verticales
    r.forma([(5, 76), (8, 64), (14, 54), (21, 48), (30, 47), (39, 48), (46, 54), (52, 64), (55, 76)], HUMO, "mortaja", suave=False,
            textura=lambda x, y, k, c: PLIEGUE if (x in (16, 23, 37, 44) and y > 54) or (x in (11, 49) and y > 64) else None)
    # la tela se deshace en humo por abajo: huecos y jirones sueltos
    for (x, y) in ((6, 75), (7, 73), (12, 76), (19, 75), (26, 76), (35, 75), (41, 76), (48, 74), (53, 75), (54, 73)): r.pon(x, y, (0, 0, 0, 0) if False else (40, 36, 48), "_hueco")
    for (x, y) in ((3, 70), (2, 74), (57, 69), (58, 73), (8, 60), (52, 60)): r.pon(x, y, mezcla(HUMO, (255, 255, 255), 0.1), "_jiron")
    # cuernos cortos de hueso que salen de los lados de la capucha
    for lado in (-1, 1):
        r.trazo([(30 + lado * 9, 20), (30 + lado * 14, 16), (30 + lado * 16, 10), (30 + lado * 15, 6)], lambda t: 3 if t < 0.5 else 2 if t < 0.85 else 1, HUESO_E, "cuerno%d" % lado)
    # la capucha en punta
    r.forma([(17, 48), (17, 32), (19, 22), (24, 14), (30, 10), (36, 14), (41, 22), (43, 32), (43, 48), (30, 50)], CLARO, "capucha", suave=True,
            textura=lambda x, y, k, c: PLIEGUE if (x in (21, 39) and 28 < y < 46) else None)
    # el vacío de la cara
    r.forma([(24, 22), (30, 18), (36, 22), (37, 32), (35, 40), (25, 40), (23, 32)], VACIO, "vacio", suave=False)
    # colmillos de la bestia alrededor del vacío: bajan del borde de arriba y suben del de abajo
    for (x, y, l) in ((25, 22, 3), (27, 20, 4), (33, 20, 4), (35, 22, 3)):
        for k in range(l): r.pon(x, y + k, HUESO_E if k < l - 1 else mezcla(HUESO_E, VACIO, 0.4), "_colmillo")
    for (x, y, l) in ((26, 39, 3), (28, 39, 2), (32, 39, 2), (34, 39, 3)):
        for k in range(l): r.pon(x, y - k, HUESO_E if k < l - 1 else mezcla(HUESO_E, VACIO, 0.4), "_colmillo")
    r.ojos([(26, 29), (32, 29)], 2, gesto=False)
    # collar de colmillos colgando de una cuerda
    for i in range(11):
        x = 20 + i * 2; y = 50 + round(3 * (1 - ((i - 5) / 5.0) ** 2))
        r.pon(x, y, (90, 82, 74), "_cuerda"); r.pon(x + 1, y, (90, 82, 74), "_cuerda")
        if i % 2 == 0: r.pon(x, y + 1, HUESO_E, "_colmillo_collar"); r.pon(x, y + 2, mezcla(HUESO_E, HUMO, 0.4), "_colmillo_collar")
    return r

def lider():
    """Jefe de Vornhaal: la cabeza de un oso le hace de capucha (el hocico del oso sobre la frente), capa de oso sobre los
    hombros, la cara en sombra con pintura de guerra y una gran hacha de dos filos detrás del hombro."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("hacha",)
    OSO = (86, 66, 50)
    # el hacha de dos filos, de pie detrás del hombro derecho
    r.trazo([(50, 76), (50, 8)], 3, (100, 74, 50), "hacha_mango")
    for lado in (-1, 1):
        r.forma([(50, 10), (50 + lado * 4, 6), (50 + lado * 10, 4), (50 + lado * 11, 14), (50 + lado * 10, 24), (50 + lado * 4, 22), (50, 18)], (150, 150, 152), "hacha_hoja%d" % lado)
    torso_recto(r, 30, 46, 20, (70, 56, 46), "torso", caida=4, cuello=5)
    pelaje(r, [(0, 76), (2, 52), (12, 42), (22, 40), (30, 44), (38, 40), (48, 42), (58, 52), (60, 76), (52, 64), (46, 72), (40, 60), (30, 66), (20, 60), (14, 72), (8, 64)], OSO, "capa")
    cuello(r, 30, 40, 48, 5, PIEL)
    cp = cara(r, [(23, 26), (37, 26), (38, 33), (36, 40), (31, 45), (29, 45), (24, 40), (22, 33)], PIEL, sombra_y=31)
    for (x, y) in cp:
        if 36 <= y <= 38 and abs(x - 30) <= 7: r.pon(x, y, mezcla(PIEL, OCRE, 0.7), "_pintura")
    r.ojos([(25, 31), (32, 31)], 2)
    nariz(r, 29, 32, 36, PIEL, ancha=True)
    boca(r, [(27, 41), (28, 41), (29, 41), (30, 41), (31, 41), (32, 41)], PIEL, 0.6)
    # la cabeza del oso como capucha
    pelaje(r, [(16, 34), (17, 22), (22, 14), (30, 12), (38, 14), (43, 22), (44, 34), (39, 28), (30, 27), (21, 28)], OSO, "capucha_oso", claro=0.2)
    r.bola(18, 15, 3.5, 3.5, OSO, "oreja_oso_i"); r.bola(42, 15, 3.5, 3.5, OSO, "oreja_oso_d")
    r.forma([(24, 20), (36, 20), (37, 26), (30, 29), (23, 26)], (110, 86, 66), "hocico_oso")
    r.forma([(27, 21), (33, 21), (32, 24), (28, 24)], (28, 22, 20), "trufa_oso")
    for (x, y) in [(25, 27), (35, 27), (28, 28), (32, 28)]: r.pon(x, y, (236, 228, 210), "_diente_oso")
    for (x, y) in [(22, 18), (38, 18)]: r.pon(x, y, (30, 24, 20), "_ojo_oso")
    brazo(r, (49, 53), (55, 66), (51, 52), (70, 56, 46), "brazo_d", ancho=7)
    mano(r, (50.5, 50), (55, 66), PIEL, "mano_d")
    return r

def ebonrabia():
    """Ebonrabia, de la sangre del Behemoth (referencias: el Rajang y el Behemoth de las imágenes): cuernos largos y estriados
    que salen hacia los lados, una melena rubia en púas detrás de la cabeza, cara de simio gris oscuro con la frente pesada,
    nariz chata y colmillos de abajo; hombros enormes y alzados con el pelo gris rayado de negro, el pecho de piel malva
    con sus pliegues y los puños apoyados en el suelo."""
    r = Retrato(hexc(OJOS["heroe:ebonrabia"]))
    PELO = (70, 70, 74); RAYA = (28, 26, 30); PIELM = (128, 108, 120); CARA = (66, 62, 70); RUBIO = (226, 204, 146); CUERNO = (124, 128, 100)
    rayado = lambda x, y, k, c: mezcla(c, RAYA, 0.7) if ((x + y * 2) % 9 in (0, 1)) else (mezcla(c, (150, 150, 156), 0.3) if azar(x, y) < 0.08 else None)
    # melena rubia en púas, detrás
    for i in range(15):
        a = math.radians(-185 + i * 13.5); l = 18 + (i % 3) * 5
        r.trazo([(30 + math.cos(a) * 6, 24 + math.sin(a) * 5), (30 + math.cos(a) * l, 22 + math.sin(a) * l * 0.85)], lambda t: 4 if t < 0.4 else 2 if t < 0.8 else 1,
                RUBIO if i % 2 else mezcla(RUBIO, (170, 140, 80), 0.4), "melena%d" % i)
    # los hombros, alzados por encima de la barbilla: la cabeza queda hundida entre ellos
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(8), 44), (X(14), 32), (X(26), 30), (X(30), 40), (X(29), 56), (X(20), 60), (X(10), 54)], PELO, "hombro%d" % lado, textura=rayado)
        # el brazo baja hasta el suelo y apoya el puño
        r.forma([(X(20), 50), (X(29), 52), (X(28), 66), (X(24), 70), (X(16), 68), (X(17), 58)], PELO, "brazo%d" % lado, textura=rayado)
        r.forma([(X(14), 66), (X(26), 65), (X(27), 73), (X(23), 76), (X(15), 76), (X(13), 72)], PIELM, "puno%d" % lado)
        for k in range(4): r.pon(X(15 + k * 3), 69, mezcla(PIELM, (30, 20, 26), 0.5), "_nudillo%d%d" % (lado, k))
    # el pecho de piel malva, con los pliegues
    pe = r.forma([(20, 46), (30, 44), (40, 46), (42, 60), (38, 76), (22, 76), (18, 60)], PIELM, "pecho")
    for (y, a) in ((52, 9), (59, 8), (65, 7), (70, 6)):
        for x in range(30 - a, 31 + a):
            if (x, y + abs(x - 30) // 4) in pe: r.pon(x, y + abs(x - 30) // 4, mezcla(PIELM, (40, 26, 36), 0.45), "_pliegue")
    for y in range(47, 74): r.pon(30, y, mezcla(PIELM, (40, 26, 36), 0.3), "_linea")
    # cuernos estriados hacia los lados, que suben y acaban apuntando adelante
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        pts = [(X(7), 19), (X(15), 14), (X(23), 12), (X(29), 15), (X(30), 21)]
        r.trazo(pts, lambda t: 5 if t < 0.3 else 4 if t < 0.6 else 3 if t < 0.85 else 2, CUERNO, "cuerno%d" % lado)
        for k, (x, y) in enumerate(spline(pts, 6, False)[1:-2]):
            if k % 2 == 0: r.pon(x, y, mezcla(CUERNO, (40, 40, 30), 0.45), "_estria%d%d" % (lado, k))
    # la cara: ancha, la frente baja y pesada, el hocico de simio
    r.forma([(22, 18), (30, 16), (38, 18), (41, 26), (41, 34), (37, 43), (30, 46), (23, 43), (19, 34), (19, 26)], CARA, "cara")
    for x in range(20, 41): r.pon(x, 24 + (1 if x in (20, 21, 39, 40) else 0), mezcla(CARA, (10, 8, 12), 0.6), "_frente")
    r.ojos([(24, 26), (33, 26)], 2)
    r.forma([(25, 30), (35, 30), (36, 34), (24, 34)], mezcla(CARA, (160, 140, 150), 0.25), "nariz")
    for (x, y) in [(27, 32), (28, 32), (32, 32), (33, 32)]: r.pon(x, y, (20, 14, 18), "_ollar")
    r.forma([(23, 37), (37, 37), (35, 42), (25, 42)], (60, 24, 32), "boca", grano=0)
    for x in range(25, 36, 2): r.pon(x, 37, (226, 216, 196), "_diente")
    for lado in (-1, 1): r.trazo([(30 + lado * 5, 42), (30 + lado * 6, 37), (30 + lado * 6, 34)], lambda t: 2 if t < 0.5 else 1, (236, 226, 200), "colmillo%d" % lado)
    return r

# clave del PNG -> (nombre en la hoja, función)
TROPAS = [
    ("guerrero", "Guerrero", lambda: guerrero("m")), ("guerrero_f", "Guerrera", lambda: guerrero("f")), ("guerrero_goliath", "Guerr. goliath", lambda: guerrero("m", True)),
    ("cazador", "Lanzador", lambda: cazador("m")), ("cazador_f", "Lanzadora", lambda: cazador("f")),
    ("arcanista", "Cham. huesos", arcanista), ("chaman", "Chamán", lambda: chaman("m")), ("chaman_f", "Chamana", lambda: chaman("f")),
    ("paladin", "Bruto bisonte", lambda: paladin(False)), ("paladin_goliath", "Bruto goliath", lambda: paladin(True)),
    ("picaro", "Acechador", picaro), ("berserker", "Berserker", lambda: berserker("m")), ("berserker_f", "Berserker f", lambda: berserker("f")),
    ("piquero", "Colmillos", piquero), ("jinete", "Jinete lobo", jinete), ("hostigador", "Arquero", hostigador),
    ("aguila", "Águila", aguila), ("eco", "Eco", eco), ("lider", "Jefe", lider), ("heroe:ebonrabia", "Ebonrabia", ebonrabia)]

# retratos que ya son del usuario (retocados por él): el generador no los pisa salvo con --pisar-usuario y escribiendo
# fuera de assets. Los originales del usuario están en retoques-de-una-vez/okran/ y se pasan al juego con desde_imagen.py
DEL_USUARIO = {"picaro", "jinete", "hostigador", "heroe:ebonrabia"}   # Ebonrabia ya lo dibuja heroes_mano.py (16-dic-2026)
# 23-dic-2026: los 19 retratos de Okran salen de la hoja retocada por el usuario (okran_desde_hoja.py)
DEL_USUARIO |= {c for c, _, _ in TROPAS if not c.startswith("heroe:")}

if __name__ == "__main__":
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    pisar = "--pisar-usuario" in sys.argv and "DEST_RETRATOS" in os.environ
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave in DEL_USUARIO and not pisar:
            print("salto %s: es del usuario" % clave); continue
        ESCALA[0] = 1.0
        r = f()
        base = clave.split("_")[0] if not clave.startswith("heroe:") else clave
        ojo = hexc(OJOS[base] if base in OJOS else OJOS[clave])
        ruta = os.path.join(DEST, "heroes", "ebonrabia.png") if clave.startswith("heroe:") else os.path.join(DEST, "okran", clave + ".png")
        lista.append((nombre, guardar(r, ruta, ojo)))
    if lista: hoja(lista, os.path.join(SP, "okran_a_mano.png"), E=5 if solo else 4)
    print("ok", len(lista))
