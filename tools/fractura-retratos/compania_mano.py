"""Compañía Dorada, rehecha con volumen (volumen_px.Pintor) y el estándar de los héroes (Adam, Reinhardt): lansquenetes con
personalidad. Caras a la vista con su gesto (el que se tapa, se tapa por carácter: el antifaz del Cuchillo), jubones
acuchillados en franjas limpias (amarillo y negro con el forro rojo asomando por el corte, sin tramas de puntos), boinas
con plumas grandes, oro y acero con 3-4 tonos y un brillo, manos que agarran (el mango atraviesa el puño).
El aspecto dice las estadísticas: pesada la que aguanta, ágil la que corre, dinámica la que dispara, mística la que hechiza.
Uso: python compania_mano.py [clave ...]   (escribe en assets/fractura/retratos/compania-dorada/, o en DEST_RETRATOS;
hoja de contactos en hojas/compania_mano.png). Las versiones anteriores están en versiones/compania-dorada/."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from volumen_px import Pintor, mezcla
from retrato_px import hexc

AQUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.environ.get("DEST_RETRATOS", os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos"))
CARPETA = "compania-dorada"
OJO = hexc("#ffcf6a")

AMAR = (226, 180, 60); NEGRO = (54, 48, 54); ROJO = (180, 50, 44); ORO = (226, 178, 72); ACERO = (150, 156, 170)
CUERO = (120, 84, 56); MADERA = (114, 80, 50); BLANCO = (234, 228, 214); LABIO = (120, 60, 54)
PIELES = {"claro": (238, 198, 172), "rosado": (230, 182, 156), "oliva": (208, 166, 124), "tostado": (188, 140, 102),
          "moreno": (152, 106, 74), "oscuro": (110, 74, 54)}
PELO = {"negro": (46, 38, 40), "castano": (96, 62, 42), "rubio": (206, 170, 98), "rojo": (160, 74, 40), "cano": (190, 188, 186)}

# ------------------------------------------------------------------ piezas comunes
# formas de cabeza: (frente, pómulos, mandíbula, barbilla, largo, ojos desde la frente) en píxeles
FORMAS = {"oval": (18, 19, 14, 7, 24, 10), "cuadrada": (19, 20, 19, 10, 24, 10), "larga": (16, 17, 13, 6, 27, 11),
          "redonda": (19, 21, 18, 9, 23, 10), "triangular": (19, 18, 11, 3, 24, 10), "ancha": (20, 22, 21, 13, 24, 10),
          "enjuta": (17, 19, 12, 5, 26, 11), "maciza": (20, 21, 22, 14, 23, 10), "afilada": (17, 18, 10, 2, 25, 10)}

def cabeza(P, cx, y0, piel, gesto="firme", forma="oval", nariz="recta", pelo=PELO["negro"], orejas=True, boca=None, ojos="abiertos",
           sep=4.5, boca_ancho=3, cejas_gruesas=False, barba=None, arrugas=False, hundidas=False):
    """la cara, cada una con su forma (FORMAS), su nariz (recta, larga, ganchuda, chata, rota, respingona), sus cejas según
    el gesto, su boca y sus marcas (barba de varios días, arrugas, mejillas hundidas). y0 = la frente. Devuelve la altura
    de los ojos."""
    fw, cw, jw, bw, L, oy = FORMAS[forma]; ey = y0 + oy
    if orejas:
        P.bola("oreja_i", cx - cw / 2.0, ey + 2, 1.8, 3, piel, mat="piel"); P.bola("oreja_d", cx + cw / 2.0, ey + 2, 1.8, 3, piel, mat="piel")
    yj = ey + (L - oy) * 0.62
    der = [(cx + fw * 0.3, y0), (cx + fw / 2.0, y0 + 3), (cx + cw / 2.0, ey + 1), (cx + cw / 2.0 - 0.5, ey + 5), (cx + jw / 2.0, yj), (cx + bw / 2.0, y0 + L)]
    izq = [(2 * cx - x, y) for (x, y) in der[::-1]]
    P.forma("cara", der + izq, piel, mat="piel", R=7, suave=True)
    oscuro = mezcla(pelo, (0, 0, 0), 0.35)
    if barba in ("sombra", "perilla"):
        som = mezcla(piel, pelo, 0.45)
        if barba == "sombra":
            P.forma("barba", [(cx + cw / 2.0 - 1, ey + 5), (cx + jw / 2.0, yj), (cx + bw / 2.0, y0 + L), (cx - bw / 2.0, y0 + L), (cx - jw / 2.0, yj), (cx - cw / 2.0 + 1, ey + 5),
                              (cx - 4, ey + 8), (cx + 4, ey + 8)], som, mat="piel", R=3, linea=False)
        else:
            P.forma("barba", [(cx - 3, y0 + L - 4), (cx + 3, y0 + L - 4), (cx + 2, y0 + L + 2), (cx - 2, y0 + L + 2)], pelo, mat="pelo", R=2)
    # cejas
    a = 2 if not cejas_gruesas else 1
    CEJAS = {"firme": ([(cx - sep - 3, ey - 3), (cx - sep + 2, ey - 3)], [(cx + sep - 2, ey - 3), (cx + sep + 3, ey - 3)]),
             "fiero": ([(cx - sep - 3, ey - 4), (cx - sep + 2, ey - 2)], [(cx + sep - 2, ey - 2), (cx + sep + 3, ey - 4)]),
             "socarron": ([(cx - sep - 3, ey - 3), (cx - sep + 2, ey - 3)], [(cx + sep - 2, ey - 4), (cx + sep, ey - 5), (cx + sep + 3, ey - 4)]),
             "altivo": ([(cx - sep - 3, ey - 4), (cx - sep, ey - 5), (cx - sep + 2, ey - 4)], [(cx + sep - 2, ey - 4), (cx + sep, ey - 5), (cx + sep + 3, ey - 4)]),
             "cansado": ([(cx - sep - 3, ey - 2), (cx - sep + 2, ey - 3)], [(cx + sep - 2, ey - 3), (cx + sep + 3, ey - 2)])}
    for c in CEJAS[gesto]:
        P.linea(c, oscuro)
        if cejas_gruesas: P.linea([(x, y - 1) for (x, y) in c], oscuro)
    # ojos: párpado oscuro encima, el iris del color de la tropa, la sombra de la cuenca debajo
    for lado in (-1, 1):
        c0 = int(round(cx + lado * sep)) - 1
        P.linea([(c0 - 1, ey - 1), (c0 + 2, ey - 1)], -3)
        if ojos == "guiño" and lado < 0: P.linea([(c0 - 1, ey), (c0 + 2, ey)], -3); continue
        if ojos == "parche" and lado < 0: continue
        if ojos == "antifaz": P.ojos([(c0, ey), (c0 + 1, ey)]); continue
        if ojos == "entornados": P.linea([(c0 - 1, ey), (c0 + 2, ey)], -2); P.ojos([(c0, ey), (c0 + 1, ey)]); continue
        P.pon(c0 - 1, ey, -2); P.ojos([(c0, ey), (c0 + 1, ey)]); P.pon(c0 + 2, ey, -1)
        P.linea([(c0 - 1, ey + 1), (c0 + 2, ey + 1)], -1)
    # nariz
    fin = ey + 5
    if nariz == "recta":
        P.linea([(cx + 1, ey + 2), (cx + 1, ey + 5)], -1); P.pon(cx, ey + 5, 1); P.pon(cx - 1, ey + 6, -2); P.pon(cx + 2, ey + 6, -2)
    elif nariz == "larga":
        P.linea([(cx + 1, ey + 2), (cx + 1, ey + 7)], -1); P.pon(cx, ey + 7, 1); P.pon(cx - 1, ey + 8, -2); P.pon(cx + 2, ey + 8, -2); fin = ey + 7
    elif nariz == "ganchuda":
        P.pon(cx + 1, ey + 1, 1); P.linea([(cx + 2, ey + 2), (cx + 2, ey + 4)], -2); P.linea([(cx + 1, ey + 5), (cx + 1, ey + 6)], -1)
        P.pon(cx, ey + 6, 1); P.pon(cx - 1, ey + 7, -2); P.pon(cx + 2, ey + 7, -2); fin = ey + 6
    elif nariz == "chata":
        P.linea([(cx + 1, ey + 3), (cx + 1, ey + 4)], -1); P.linea([(cx - 1, ey + 4), (cx, ey + 4)], 1)
        P.pon(cx - 2, ey + 5, -2); P.pon(cx + 2, ey + 5, -2); P.pon(cx - 1, ey + 5, -1); P.pon(cx + 1, ey + 5, -1); fin = ey + 4
    elif nariz == "rota":
        P.linea([(cx, ey + 1), (cx + 1, ey + 3), (cx, ey + 5)], -2); P.pon(cx - 1, ey + 5, 1); P.pon(cx - 2, ey + 6, -2); P.pon(cx + 1, ey + 6, -2)
    elif nariz == "bulbosa":
        P.linea([(cx + 1, ey + 2), (cx + 1, ey + 3)], -1); P.linea([(cx - 1, ey + 4), (cx + 1, ey + 4)], 1); P.pon(cx, ey + 5, 1)
        P.pon(cx + 2, ey + 4, -2); P.pon(cx - 2, ey + 6, -2); P.pon(cx + 2, ey + 6, -2); P.pon(cx - 1, ey + 6, -1); P.pon(cx + 1, ey + 6, -1); fin = ey + 6
    elif nariz == "respingona":
        P.linea([(cx + 1, ey + 3), (cx + 1, ey + 4)], -1); P.pon(cx, ey + 4, 1); P.pon(cx - 1, ey + 5, -2); P.pon(cx + 1, ey + 5, -2); fin = ey + 4
    if hundidas:
        P.linea([(cx - cw / 2.0 + 2, ey + 3), (cx - cw / 2.0 + 3, ey + 7)], -1); P.linea([(cx + cw / 2.0 - 2, ey + 3), (cx + cw / 2.0 - 3, ey + 7)], -2)
    if arrugas:
        P.linea([(cx - 4, y0 + 3), (cx + 4, y0 + 3)], -1); P.linea([(cx - 3, fin + 2), (cx - 4, fin + 5)], -1); P.linea([(cx + 4, fin + 2), (cx + 5, fin + 5)], -1)
    m = fin + 4; b = boca_ancho
    BOCAS = {"recta": [(cx - b, m), (cx + b, m)],
             "torcida": [(cx - b, m), (cx + 1, m), (cx + b, m - 1), (cx + b + 1, m - 2)],
             "mueca": [(cx - b, m - 1), (cx - 1, m), (cx + 2, m), (cx + b + 1, m - 1)],
             "seria": [(cx - b, m + 1), (cx - 1, m), (cx + 2, m), (cx + b, m + 1)]}
    if boca in BOCAS or boca is None:
        P.linea(BOCAS[boca or "recta"], LABIO); P.linea([(cx - 1, m + 1), (cx + 1, m + 1)], 1)
    if barba == "bigote":
        P.forma("bigote", [(cx - b - 1, m - 1), (cx - 1, m - 3), (cx + 1, m - 3), (cx + b + 1, m - 1), (cx + b + 2, m + 1), (cx + 1, m - 1), (cx - 1, m - 1), (cx - b - 2, m + 1)], pelo, mat="pelo", R=1)
    P.boca_y = m
    return ey

def boina(P, cx, y, color, plumas=((BLANCO, 0), (ROJO, 1), (AMAR, 2)), lado=1, nombre="boina"):
    """boina ancha de lansquenete, ladeada, con el ala acuchillada y el penacho de plumas que cae hacia un lado"""
    P.forma(nombre, [(cx - 13 * lado, y + 3), (cx - 12 * lado, y - 2), (cx - 4 * lado, y - 6), (cx + 6 * lado, y - 6), (cx + 15 * lado, y - 2), (cx + 16 * lado, y + 2),
                     (cx + 8 * lado, y + 4), (cx - 2 * lado, y + 4)], color, R=3, suave=True)
    for k in range(3):
        x = cx - 6 * lado + k * 6 * lado; P.linea([(x, y - 2), (x + lado, y + 2)], ROJO)
    for (col, i) in plumas:
        x0, y0 = cx + 8 * lado, y - 4
        pluma(P, "pluma%d" % i, [(x0, y0), (x0 + (3 + i * 3) * lado, y0 - 8 + i * 2), (x0 + (10 + i * 3) * lado, y0 - 10 + i * 3), (x0 + (16 + i * 2) * lado, y0 - 6 + i * 4)], 7 - i, col)

def pluma(P, nombre, espina, ancho, col):
    """una pluma: la forma sale de la espina con el ancho que crece y se afina; el raquis en un tono más oscuro"""
    izq, der = [], []
    n = len(espina)
    for i, (x, y) in enumerate(espina):
        a, b = espina[max(0, i - 1)], espina[min(n - 1, i + 1)]
        ux, uy = b[0] - a[0], b[1] - a[1]; L = math.hypot(ux, uy) or 1; vx, vy = -uy / L, ux / L
        w = ancho * math.sin(math.pi * (i + 0.6) / (n + 0.2)) / 2.0
        izq.append((x + vx * w, y + vy * w)); der.append((x - vx * w, y - vy * w))
    P.forma(nombre, izq + der[::-1], col, mat="pelo", R=2, suave=True)
    P.linea(espina[:-1], -1)

def morrion(P, cx, y, color, nombre="morrion"):
    """morrión: el ala sube en punta por delante y por detrás, la copa y la cresta; remaches de oro"""
    P.forma(nombre + "_copa", [(cx - 9, y + 1), (cx - 8, y - 6), (cx - 4, y - 10), (cx + 4, y - 10), (cx + 8, y - 6), (cx + 9, y + 1)], color, mat="metal", R=4, suave=True)
    P.forma(nombre + "_cresta", [(cx - 6, y - 8), (cx - 3, y - 15), (cx + 3, y - 15), (cx + 6, y - 8)], color, mat="metal", R=2, suave=True)
    P.forma(nombre + "_ala", [(cx - 13, y - 6), (cx - 9, y - 1), (cx, y + 1), (cx + 9, y - 1), (cx + 13, y - 6), (cx + 12, y + 1), (cx, y + 4), (cx - 12, y + 1)], color, mat="metal", R=2)
    P.pon(cx - 6, y - 3, ORO); P.pon(cx + 6, y - 3, ORO); P.pon(cx, y - 4, ORO)

def jubon(P, nombre, pts, x0, x1, y0, y1, base=AMAR, franja=NEGRO, paso=7, ancho=3):
    """el jubón acuchillado: el paño de base y las franjas del otro color; por el centro de cada franja asoma el forro rojo"""
    P.forma(nombre, pts, base)
    x = x0 + 2
    while x < x1 - 2:
        P.forma(nombre + "_franja%d" % x, [(x, y0), (x + ancho, y0), (x + ancho + 0.5, y1), (x - 0.5, y1)], franja, R=1.5)
        P.linea([(x + ancho / 2.0, y0 + 3), (x + ancho / 2.0, y0 + 9)], ROJO)
        x += paso

def manga(P, nombre, pts, anchos, base=AMAR, raya=(150, 104, 30)):
    """manga abullonada: el tubo y, encima, los cortes oscuros con el forro rojo"""
    P.tubo(nombre, pts, anchos, base, R=4)
    for (a, b), w in zip(zip(pts, pts[1:]), anchos):
        ux, uy = b[0] - a[0], b[1] - a[1]; L = math.hypot(ux, uy) or 1; ux, uy = ux / L, uy / L
        for t in (0.5,):
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            P.linea([(x - uy * w * 0.42, y + ux * w * 0.42), (x + uy * w * 0.42, y - ux * w * 0.42)], raya)

def brazo(P, n, hombro, codo, mano, manga_col=AMAR, ante_col=None, raya=(150, 104, 30), ancho=10, ancho_ante=7, puff=True, mat="tela", mat_ante=None):
    """el brazo entero, en dos piezas que se leen: el brazo (de la sisa al codo; abullonado si puff) y el antebrazo, más
    estrecho, del codo a la muñeca, con su puño de manga; la mano (puno) la pone quien llama, en 'mano'"""
    if puff: manga(P, n + "_brazo", [hombro, codo], [ancho, ancho - 1], base=manga_col, raya=raya)
    else: P.tubo(n + "_brazo", [hombro, codo], [ancho, ancho - 1], manga_col, mat=mat, R=3)
    ux, uy = mano[0] - codo[0], mano[1] - codo[1]; L = math.hypot(ux, uy) or 1; ux, uy = ux / L, uy / L
    mu = (mano[0] - ux * 2.5, mano[1] - uy * 2.5)
    col = ante_col or manga_col
    P.tubo(n + "_ante", [codo, mu], [ancho_ante, ancho_ante - 1.5], col, mat=mat_ante or mat, R=3)
    c = (mu[0] - ux * 2, mu[1] - uy * 2); w = (ancho_ante - 1.5) / 2.0
    P.linea([(c[0] - uy * w, c[1] + ux * w), (c[0] + uy * w, c[1] - ux * w)], -2)

def agarre(P, nombre, centro, eje, piel, guante=None, largo=7, ancho=6, pulgar=-1):
    """la mano cerrada alrededor de un mango: un puño alargado a lo largo del mango ('eje' apunta hacia la cabeza del
    arma); los pliegues entre los dedos van de través, el pulgar cruza por encima junto a la cabeza del arma. El mango
    se dibuja antes y asoma por los dos lados del puño."""
    col = guante or piel
    L = math.hypot(*eje) or 1; ux, uy = eje[0] / L, eje[1] / L; vx, vy = -uy, ux
    cx, cy = centro; a = largo / 2.0; b = ancho / 2.0
    pts = [(cx + ux * a + vx * (b - 1), cy + uy * a + vy * (b - 1)), (cx + ux * (a - 1) + vx * b, cy + uy * (a - 1) + vy * b),
           (cx - ux * (a - 1) + vx * b, cy - uy * (a - 1) + vy * b), (cx - ux * a + vx * (b - 1), cy - uy * a + vy * (b - 1)),
           (cx - ux * a - vx * (b - 1), cy - uy * a - vy * (b - 1)), (cx - ux * (a - 1) - vx * b, cy - uy * (a - 1) - vy * b),
           (cx + ux * (a - 1) - vx * b, cy + uy * (a - 1) - vy * b), (cx + ux * a - vx * (b - 1), cy + uy * a - vy * (b - 1))]
    P.forma(nombre, pts, col, mat="tela" if guante else "piel", R=2)
    for t in (-1.6, 0.0, 1.6):                                            # los pliegues entre los dedos
        x, y = cx - ux * t, cy - uy * t
        P.linea([(x + vx * (b - 1) * pulgar * -1, y + vy * (b - 1) * pulgar * -1), (x - vx * 0.5 * pulgar * -1, y - vy * 0.5 * pulgar * -1)], -2)
    P.linea([(cx + ux * (a - 1) + vx * (b - 1) * -pulgar, cy + uy * (a - 1) + vy * (b - 1) * -pulgar), (cx - ux * (a - 1) + vx * (b - 1) * -pulgar, cy - uy * (a - 1) + vy * (b - 1) * -pulgar)], 1)
    tx, ty = cx + ux * (a - 1.5), cy + uy * (a - 1.5)                      # el pulgar, de través, junto a la cabeza del arma
    P.tubo(nombre + "_pulgar", [(tx + vx * b * pulgar, ty + vy * b * pulgar), (tx - vx * (b - 2) * pulgar, ty - vy * (b - 2) * pulgar)], 2.4, col, mat="tela" if guante else "piel", R=1)

def puno(P, nombre, x, y, piel, ancho=7, alto=6, guante=None, vertical=True):
    """el puño cerrado sobre un mango: los nudillos y las rayas de los dedos cruzan el mango (que asoma arriba y abajo)"""
    col = guante or piel
    P.forma(nombre, [(x - ancho / 2, y - alto / 2), (x + ancho / 2, y - alto / 2 - 0.5), (x + ancho / 2 + 0.5, y + alto / 2), (x - ancho / 2, y + alto / 2 + 0.5)],
            col, mat="piel" if not guante else "tela", R=2, suave=True)
    if vertical:
        for k in range(1, 3): P.linea([(x - ancho / 2 + 1, y - alto / 2 + k * 2), (x + ancho / 2 - 1, y - alto / 2 + k * 2)], -2)
    else:
        for k in range(1, 3): P.linea([(x - ancho / 2 + k * 2, y - alto / 2 + 1), (x - ancho / 2 + k * 2, y + alto / 2 - 1)], -2)

# ------------------------------------------------------------------ las tropas
# Anatomía común: la barbilla hacia y 41-44, los hombros en y 50-52 (la sisa en x 11 y 49 en los de constitución normal),
# el brazo de la sisa al codo, que queda en el borde de abajo (y 72-76), unos 22 px; el antebrazo, de 12 a 20 px.
def guerrero():
    """Alabardero a sueldo (12 de vida, 2 de defensa: firme y plantado): cara cuadrada con la nariz rota y barba de varios
    días, una cicatriz en la mejilla y media sonrisa de veterano; boina enorme con plumas; jubón acuchillado amarillo y
    negro. La alabarda de pie a su derecha, el puño a la altura del pecho; la otra mano descansa en el pomo de la espada."""
    P = Pintor(OJO); piel = PIELES["rosado"]; pelo = PELO["castano"]
    P.forma("hoja", [(52, 7), (57, 5), (60, 11), (59, 20), (55, 23), (52, 19), (54, 14)], ACERO, mat="metal", R=2, suave=True)
    P.linea([(58, 9), (59, 15), (57, 21)], 2)
    P.forma("punta", [(49.5, 7), (51, -3), (52.5, 7)], ACERO, mat="metal", R=1)
    P.forma("gancho", [(50, 11), (45, 9), (46, 13), (50, 15)], ACERO, mat="metal", R=1)
    P.tubo("borla", [(50, 24), (52, 24)], 3, ROJO)
    jubon(P, "jubon", [(7, 76), (7, 60), (11, 51), (23, 46), (37, 46), (49, 51), (53, 60), (53, 76)], 12, 48, 50, 76)
    P.tubo("cuello", [(30, 38), (30, 48)], 11, piel, mat="piel")
    P.forma("gola", [(19, 44), (41, 44), (39, 49), (21, 49)], BLANCO, R=2)
    for x in (22, 26, 30, 34, 38): P.linea([(x, 45), (x, 48)], -1)
    brazo(P, "i", (11, 52), (5, 88), (18, 69), AMAR, ante_col=NEGRO, ancho=11, ancho_ante=8)
    P.tubo("espada_puno", [(20, 62), (16, 76)], 3, CUERO, R=1); P.bola("espada_pomo", 20.5, 61, 2, 2, ORO, mat="metal")
    P.tubo("espada_guarda", [(13, 72), (22, 75)], 2, ORO, mat="metal", R=1)
    agarre(P, "puno_i", (18.2, 68), (-0.28, 0.96), piel)
    brazo(P, "d", (49, 52), (57, 86), (51, 58), AMAR, ante_col=NEGRO, ancho=11, ancho_ante=8)
    P.tubo("asta", [(51, 76), (51, 6)], 3, MADERA, R=1)
    agarre(P, "puno_d", (51, 58), (0, -1), piel, pulgar=-1)
    P.forma("patilla_i", [(19, 22), (21, 22), (21, 33), (19, 31)], pelo, mat="pelo"); P.forma("patilla_d", [(39, 22), (41, 22), (41, 31), (39, 33)], pelo, mat="pelo")
    ey = cabeza(P, 30, 17, piel, gesto="socarron", forma="cuadrada", nariz="rota", boca="torcida", pelo=pelo, barba="sombra")
    P.linea([(23, ey + 3), (25, ey + 7)], (176, 110, 100))
    P.forma("pelo", [(20, 24), (20, 19), (25, 16), (35, 16), (40, 19), (40, 24), (37, 20), (23, 20)], pelo, mat="pelo")
    boina(P, 30, 17, NEGRO, lado=-1)
    return P

def mercenario():
    """Mercenario (12 de vida: duro): cara ancha de nariz chata, cejas pobladas y barba de varios días; pañuelo rojo
    anudado en la cabeza con las puntas que cuelgan, parche en un ojo y la sonrisa ancha de quien disfruta el oficio; el
    espadón delante, agarrado a dos manos por el puño largo, con la hoja por delante del hombro."""
    P = Pintor(OJO); piel = PIELES["tostado"]
    jubon(P, "torso", [(2, 76), (2, 60), (8, 51), (22, 46), (38, 46), (52, 51), (58, 60), (58, 76)], 8, 52, 51, 70, base=NEGRO, franja=ROJO, paso=9, ancho=3)
    P.forma("cinto", [(8, 70), (52, 70), (52, 74), (8, 74)], CUERO, R=1); P.forma("hebilla", [(27, 69), (32, 69), (32, 75), (27, 75)], ORO, mat="metal", R=1)
    P.tubo("cuello", [(30, 38), (30, 48)], 13, piel, mat="piel")
    G = (28.0, 57.0); u = (-0.66, -0.75); v = (0.75, -0.66)
    P.tubo("puno_largo", [G, (G[0] - u[0] * 15, G[1] - u[1] * 15)], 4, CUERO, R=1)
    P.bola("pomo", G[0] - u[0] * 17, G[1] - u[1] * 17, 2.4, 2.4, ORO, mat="metal")
    m1 = (G[0] - u[0] * 4, G[1] - u[1] * 4); m2 = (G[0] - u[0] * 11, G[1] - u[1] * 11)
    brazo(P, "i", (10, 52), (11, 86), m1, ROJO, ante_col=NEGRO, raya=(90, 24, 22), ancho=13, ancho_ante=9)
    agarre(P, "puno_i", m1, u, piel, largo=7, ancho=7)
    brazo(P, "d", (50, 52), (54, 88), m2, ROJO, ante_col=NEGRO, raya=(90, 24, 22), ancho=13, ancho_ante=9)
    agarre(P, "puno_d", m2, u, piel, largo=7, ancho=7)
    P.tubo("gavilanes", [(G[0] - v[0] * 7, G[1] - v[1] * 7), (G[0] + v[0] * 7, G[1] + v[1] * 7)], 3, ACERO, mat="metal", R=1)
    P.bola("gav_i", G[0] - v[0] * 7, G[1] - v[1] * 7, 1.8, 1.8, ORO, mat="metal"); P.bola("gav_d", G[0] + v[0] * 7, G[1] + v[1] * 7, 1.8, 1.8, ORO, mat="metal")
    T = (G[0] + u[0] * 52, G[1] + u[1] * 52); B = (G[0] + u[0] * 1.5, G[1] + u[1] * 1.5)
    P.forma("hoja", [(B[0] - v[0] * 2.2, B[1] - v[1] * 2.2), (B[0] + v[0] * 2.2, B[1] + v[1] * 2.2), (T[0] + v[0] * 1.5, T[1] + v[1] * 1.5), (T[0] - v[0] * 1.5, T[1] - v[1] * 1.5)], ACERO, mat="metal", R=2)
    P.linea([(B[0] + u[0] * 2, B[1] + u[1] * 2), (T[0], T[1])], 1)
    ey = cabeza(P, 30, 17, piel, gesto="fiero", forma="ancha", nariz="chata", boca=None, ojos="parche", cejas_gruesas=True, barba="sombra", sep=5)
    m = P.boca_y
    P.forma("boca", [(24, m - 1), (36, m - 2), (35, m + 2), (30, m + 3), (25, m + 2)], (70, 30, 30), R=1, linea=False)
    P.linea([(25, m - 1), (35, m - 2)], BLANCO); P.pon(28, m - 1, (190, 186, 174)); P.pon(32, m - 2, (190, 186, 174))
    P.forma("parche", [(21, ey - 2), (27, ey - 2), (27, ey + 3), (22, ey + 3)], (28, 24, 28), R=1)
    P.linea([(20, ey - 4), (22, ey - 2)], (28, 24, 28)); P.linea([(27, ey - 1), (40, ey - 5)], (28, 24, 28))
    P.forma("panuelo", [(18, 26), (19, 18), (25, 13), (35, 13), (41, 18), (42, 26), (38, 22), (30, 21), (22, 22)], ROJO, R=3, suave=True)
    for x in (24, 30, 36): P.pon(x, 17, 2); P.pon(x + 1, 18, 2)
    P.tubo("nudo", [(42, 21), (47, 25), (49, 32)], [4, 3.5, 2], ROJO, R=2); P.tubo("nudo2", [(42, 22), (45, 29), (44, 35)], [3.5, 3, 2], ROJO, R=2)
    return P

def cobrador():
    """Cobrador de la Compañía (movimiento 4: suelto y rápido): enjuto, de cara larga y mejillas hundidas, nariz larga, la
    sonrisa de oro de oreja a oreja y un ojo guiñado; boina negra con pluma roja y un aro de oro; la porra con clavos al
    hombro y el libro de cuentas apretado bajo el brazo."""
    P = Pintor(OJO); piel = PIELES["oliva"]
    jubon(P, "jubon", [(12, 76), (11, 60), (16, 51), (25, 47), (37, 47), (45, 51), (49, 60), (49, 76)], 14, 47, 52, 76, base=NEGRO, franja=AMAR, paso=8, ancho=3)
    P.tubo("cuello", [(31, 40), (31, 50)], 10, piel, mat="piel")
    P.forma("libro", [(3, 58), (17, 56), (19, 74), (5, 76)], (118, 46, 42), R=2)
    P.linea([(5, 64), (18, 62)], ORO); P.linea([(6, 59), (16, 57)], 1)
    brazo(P, "i", (16, 52), (12, 90), (13, 110), NEGRO, raya=(28, 24, 28), ancho=10, ancho_ante=7)
    brazo(P, "d", (45, 52), (53, 86), (42, 62), NEGRO, raya=(28, 24, 28), ancho=10, ancho_ante=7)
    P.tubo("porra", [(46, 66), (14, 34), (8, 28)], [3, 5, 7], MADERA, R=2)
    for (x, y, dx, dy) in ((14, 31, -1, -2), (10, 32, -2, 1), (12, 27, 1, -2), (8, 26, -2, -1), (16, 36, -2, 1)):
        P.linea([(x, y), (x + dx * 2, y + dy * 2)], (196, 198, 206))
    agarre(P, "puno_d", (42, 62), (-1, -1), piel)
    P.pon(40, 62, ORO); P.pon(41, 63, ORO)
    ey = cabeza(P, 31, 17, piel, gesto="socarron", forma="enjuta", nariz="larga", boca=None, ojos="guiño", hundidas=True)
    m = P.boca_y
    P.forma("boca", [(24, m - 1), (38, m - 2), (36, m + 2), (31, m + 3), (26, m + 2)], (70, 30, 30), R=1, linea=False)
    for x in range(25, 38): P.pon(x, m - 1 + (1 if x < 27 or x > 36 else 0), (255, 214, 96) if x % 2 else (206, 160, 56))
    for x in range(27, 36): P.pon(x, m + 1, (226, 180, 70) if x % 2 else (180, 136, 50))
    P.bola("aro", 41, ey + 6, 1.4, 1.8, ORO, mat="metal", linea=False)
    P.forma("boina", [(19, 22), (21, 15), (29, 11), (39, 12), (45, 16), (45, 20), (37, 20), (27, 21)], NEGRO, R=3, suave=True)
    pluma(P, "pluma", [(41, 14), (46, 7), (52, 3), (57, 4)], 6, ROJO)
    return P

def lider():
    """Capitán General (el líder: el más vistoso): cara larga de nariz ganchuda y bigote fino, la barbilla alta; coraza
    dorada con la banda de mando roja, gola blanca, sombrero de ala ancha con un penacho enorme; el bastón de mando
    cruzado ante el pecho y la otra mano en el pomo de la espada. Mangas acuchilladas rojas y negras."""
    P = Pintor(OJO); piel = PIELES["moreno"]
    for i, col in enumerate((BLANCO, ROJO, AMAR)):
        pluma(P, "penacho%d" % i, [(36, 12), (41 + i * 2, 2 + i), (50 + i * 2, 0 + i * 3), (58, 6 + i * 5)], 8 - i, col)
    P.forma("jubon", [(5, 76), (5, 60), (10, 51), (23, 46), (37, 46), (50, 51), (55, 60), (55, 76)], NEGRO)
    P.forma("coraza", [(14, 76), (13, 60), (17, 51), (30, 49), (43, 51), (47, 60), (46, 76)], ORO, mat="metal", R=4)
    P.linea([(30, 52), (30, 76)], 2); P.linea([(31, 52), (31, 76)], -1); P.linea([(18, 57), (23, 53)], 2)
    for k in range(3): P.linea([(19 + k, 62 + k * 4), (24 + k, 60 + k * 4)], -1); P.linea([(41 - k, 62 + k * 4), (36 - k, 60 + k * 4)], -1)
    P.forma("banda", [(15, 55), (20, 52), (46, 72), (44, 76), (40, 76)], ROJO, R=2)
    P.tubo("cuello", [(30, 38), (30, 48)], 10, piel, mat="piel")
    P.forma("gola", [(18, 44), (42, 44), (44, 48), (30, 51), (16, 48)], BLANCO, R=2)
    for x in (20, 24, 28, 32, 36, 40): P.linea([(x, 45), (x + 1, 49)], -1)
    brazo(P, "d", (50, 52), (57, 88), (47, 65), ROJO, ante_col=NEGRO, raya=(90, 24, 22), ancho=12, ancho_ante=8)
    P.tubo("espada_puno", [(46, 60), (49, 76)], 3, CUERO, R=1); P.bola("espada_pomo", 45.5, 59, 2.2, 2.2, ORO, mat="metal")
    P.tubo("espada_guarda", [(43, 72), (54, 70)], 2, ORO, mat="metal", R=1)
    agarre(P, "puno_d", (47, 65), (0.18, 0.98), piel)
    brazo(P, "i", (10, 52), (5, 86), (20, 63), ROJO, ante_col=NEGRO, raya=(90, 24, 22), ancho=12, ancho_ante=8)
    P.tubo("baston", [(13, 74), (30, 49)], 3, (60, 40, 34), R=1)
    P.bola("baston_cap", 30.5, 48, 2.2, 2.2, ORO, mat="metal")
    agarre(P, "puno_i", (20.5, 63), (17, -25), piel)
    ey = cabeza(P, 30, 16, piel, gesto="altivo", forma="larga", nariz="ganchuda", boca="seria", barba="bigote")
    P.forma("sombrero_copa", [(21, 19), (22, 11), (29, 8), (38, 10), (40, 18)], NEGRO, R=3, suave=True)
    P.forma("sombrero_ala", [(8, 21), (14, 17), (30, 15), (46, 15), (52, 18), (48, 22), (30, 21), (14, 23)], NEGRO, R=2, suave=True)
    P.linea([(22, 17), (40, 16)], ORO)
    return P

def cazador():
    """Ballestero contratado (a distancia: dinámico): apunta hacia la izquierda con la ballesta en horizontal; el brazo de
    delante tendido bajo la caja, el de atrás con el codo alzado y la mano en la llave. Cara triangular, ojos entornados,
    el pelo rubio bajo el morrión. Coleto de cuero; el pavés pintado a franjas a la espalda."""
    P = Pintor(OJO); piel = PIELES["claro"]; pelo = PELO["rubio"]
    P.forma("paves", [(41, 8), (58, 6), (60, 76), (43, 76)], AMAR, R=2)
    P.forma("paves_negro", [(50, 7), (58, 6), (60, 76), (52, 76)], NEGRO, R=2)
    P.forma("paves_raya", [(47, 7), (50, 7), (52, 76), (49, 76)], ROJO, R=1)
    P.forma("torso", [(8, 76), (8, 60), (12, 51), (25, 46), (40, 46), (50, 51), (53, 60), (53, 76)], CUERO)
    P.forma("tahali", [(13, 55), (18, 52), (48, 74), (44, 76)], (84, 58, 40), R=1)
    P.tubo("cuello", [(33, 38), (33, 48)], 10, piel, mat="piel")
    P.forma("melena", [(22, 22), (44, 22), (45, 36), (40, 40), (26, 40), (21, 36)], pelo, mat="pelo")
    ey = cabeza(P, 33, 16, piel, gesto="fiero", forma="triangular", nariz="recta", boca="seria", ojos="entornados", pelo=pelo)
    morrion(P, 33, 17, ACERO)
    brazo(P, "d", (49, 52), (64, 43), (41, 50), AMAR, ante_col=CUERO, ancho=12, ancho_ante=8)
    brazo(P, "i", (12, 52), (-5, 66), (6, 50), AMAR, ante_col=CUERO, ancho=12, ancho_ante=8)
    P.tubo("caja", [(47, 51), (0, 49)], [5, 4], (150, 106, 64), R=1)
    P.tubo("pala", [(8, 35), (3, 49), (8, 63)], [2.6, 3.2, 2.6], ACERO, mat="metal", R=1)
    P.linea([(8, 35), (27, 49)], BLANCO); P.linea([(8, 63), (27, 49)], BLANCO)
    P.linea([(27, 48), (1, 48)], (220, 220, 226)); P.pon(0, 48, (244, 244, 248))
    P.forma("nuez", [(25, 47), (29, 47), (29, 51), (25, 51)], ORO, mat="metal", R=1)
    agarre(P, "puno_d", (41, 51), (-1, 0), piel, guante=CUERO)
    agarre(P, "puno_i", (6, 50), (-1, 0), piel, guante=CUERO, pulgar=1)
    return P

def arcanista():
    """Hechicero a sueldo (magia: místico): capucha de terciopelo granate con ribete de oro; cara ovalada y lisa de
    satisfacción, ojos entornados, la luz de las monedas desde abajo; anillos en todos los dedos, aros de oro y la bolsa
    abierta al cinto; las monedas giran entre las manos."""
    P = Pintor(hexc("#ffe08a")); piel = PIELES["oliva"]; TERC = (110, 50, 66)
    P.forma("manto", [(4, 76), (5, 60), (10, 51), (22, 46), (38, 46), (50, 51), (55, 60), (56, 76)], TERC)
    P.linea([(30, 50), (30, 76)], ORO)
    P.forma("bolsa", [(36, 68), (46, 68), (48, 76), (34, 76)], CUERO, R=2)
    for (x, y) in ((38, 67), (41, 66), (44, 67)): P.pon(x, y, ORO)
    P.forma("capucha", [(12, 52), (13, 34), (17, 20), (24, 12), (30, 10), (36, 12), (43, 20), (47, 34), (48, 52), (41, 50), (40, 30), (30, 22), (20, 30), (19, 50)], TERC, R=4, suave=True)
    P.forma("capucha_dentro", [(19, 50), (20, 30), (30, 21), (40, 30), (41, 50)], (44, 26, 36), linea=False, R=2)
    P.linea([(13, 50), (14, 34), (18, 21), (25, 13), (30, 11), (35, 13), (42, 21), (46, 34), (47, 50)], ORO)
    P.tubo("cuello", [(30, 40), (30, 50)], 10, piel, mat="piel")
    ey = cabeza(P, 30, 20, piel, gesto="altivo", forma="oval", nariz="recta", boca="torcida", ojos="entornados", sep=5, orejas=False)
    P.linea([(24, ey + 4), (26, ey + 5)], 1); P.linea([(34, ey + 5), (36, ey + 4)], 1)
    P.bola("aro_i", 21, ey + 6, 1.3, 1.8, ORO, mat="metal", linea=False); P.bola("aro_d", 39, ey + 6, 1.3, 1.8, ORO, mat="metal", linea=False)
    brazo(P, "i", (11, 52), (6, 88), (21, 64), TERC, ante_col=(140, 66, 84), puff=False, ancho=12, ancho_ante=9)
    brazo(P, "d", (49, 52), (54, 88), (39, 64), TERC, ante_col=(140, 66, 84), puff=False, ancho=12, ancho_ante=9)
    P.linea([(15, 64), (16, 71)], ORO); P.linea([(45, 64), (44, 71)], ORO)
    for lado, x in ((-1, 22), (1, 38)):
        P.forma("mano%d" % lado, [(x - 4, 61), (x + 4, 61), (x + 5 * lado, 65), (x, 67), (x - 4 * lado, 65)], piel, mat="piel", R=2, suave=True)
        for k in range(4): P.pon(x - 3 + k * 2, 61, ORO); P.pon(x - 3 + k * 2, 60, (255, 230, 140))
    BR = [(150, 96, 30), (196, 140, 40), (232, 184, 70), (252, 216, 110), (255, 236, 160), (255, 250, 214)]
    for i, (x, y, rx) in enumerate(((24, 55, 2), (30, 51, 1.2), (36, 55, 2), (30, 57, 2), (27, 47, 1), (34, 46, 1.3))):
        P.bola("moneda%d" % i, x, y, rx, 2, ORO, mat="brillo", rampa_=BR)
    for (x, y) in ((20, 50), (40, 50), (30, 43), (24, 59), (37, 60)): P.pon(x, y, (255, 236, 170))
    return P

def _elipse(cx, cy, rx, ry, rot, a0=0.0, a1=2 * math.pi, n=40):
    ca, sa = math.cos(rot), math.sin(rot); pts = []
    for k in range(n + 1):
        t = a0 + (a1 - a0) * k / n; x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
    return pts

def paladin():
    """Escudero de Oro (16 de vida, 4 de defensa: el más pesado de a pie): cara maciza, cejas pobladas y una cicatriz que
    cruza la ceja; gorjal, hombreras de láminas y coraza dorada; morrión. Una mano sube la espada hasta el pecho y la
    apoya en el hombro; la otra descansa, cerrada, en la cadera. Sin la rodela (la lleva su figura del tablero)."""
    P = Pintor(OJO); piel = PIELES["claro"]
    P.forma("jubon", [(0, 76), (0, 58), (5, 50), (20, 45), (40, 45), (55, 50), (60, 58), (60, 76)], NEGRO)
    P.forma("coraza", [(11, 76), (10, 58), (16, 49), (30, 47), (44, 49), (50, 58), (49, 76)], ORO, mat="metal", R=4)
    P.linea([(30, 50), (30, 76)], 2); P.linea([(31, 50), (31, 76)], -1); P.linea([(16, 57), (22, 52)], 2)
    for pts in (((18, 60), (24, 66)), ((36, 56), (40, 61)), ((22, 70), (27, 68)), ((38, 66), (42, 70))): P.linea(list(pts), -2)   # tajos en la coraza
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        for k in range(2):
            y0 = 44 + k * 5
            P.forma("lamina%d%d" % (lado, k), [(X(14 - k), y0 + 1), (X(19), y0 - 2), (X(27), y0 - 1), (X(30 - k), y0 + 3), (X(29 - k), y0 + 7), (X(22), y0 + 8), (X(15 - k), y0 + 6)],
                    mezcla(ORO, (90, 60, 20), 0.12 * k), mat="metal", R=3, suave=True)
    # el brazo derecho entero: el codo abajo, el antebrazo sube hasta el pecho; la espada apoyada en el hombro
    brazo(P, "d", (51, 54), (58, 90), (46, 64), (96, 90, 98), ante_col=ACERO, puff=False, ancho=12, ancho_ante=9, mat="metal")
    u = (0.27, -0.96); M = (46.0, 64.0)
    P.tubo("espada_puno", [(M[0] - u[0] * 6, M[1] - u[1] * 6), (M[0] + u[0] * 4, M[1] + u[1] * 4)], 3, CUERO, R=1)
    P.bola("espada_pomo", M[0] - u[0] * 7.5, M[1] - u[1] * 7.5, 2.4, 2.4, ORO, mat="metal")
    G = (M[0] + u[0] * 5, M[1] + u[1] * 5); v = (-u[1], u[0])
    P.tubo("cruz", [(G[0] - v[0] * 6, G[1] - v[1] * 6), (G[0] + v[0] * 6, G[1] + v[1] * 6)], 3, ORO, mat="metal", R=1)
    T = (G[0] + u[0] * 46, G[1] + u[1] * 46)
    P.forma("espada", [(G[0] - v[0] * 2.2, G[1] - v[1] * 2.2), (G[0] + v[0] * 2.2, G[1] + v[1] * 2.2), (T[0] + v[0] * 1.2, T[1] + v[1] * 1.2), (T[0] - v[0] * 1.2, T[1] - v[1] * 1.2)], ACERO, mat="metal", R=2)
    P.linea([(G[0] + u[0] * 2, G[1] + u[1] * 2), T], 1)
    agarre(P, "puno_d", M, u, piel, guante=(120, 90, 40), largo=8, ancho=7)
    P.tubo("cuello", [(30, 38), (30, 47)], 13, piel, mat="piel")
    P.forma("gorjal", [(18, 44), (42, 44), (40, 50), (30, 52), (20, 50)], ACERO, mat="metal", R=2)
    P.linea([(20, 47), (30, 49), (40, 47)], -2)
    ey = cabeza(P, 30, 17, piel, gesto="fiero", forma="maciza", nariz="recta", boca="recta", cejas_gruesas=True, sep=5)
    CIC = (196, 120, 110); CIC_L = (236, 176, 160)
    P.linea([(24, ey - 6), (27, ey + 4)], CIC); P.linea([(25, ey - 6), (28, ey + 3)], CIC_L)          # la que cruza la ceja
    P.linea([(32, ey + 2), (37, ey + 7)], CIC); P.linea([(32, ey + 3), (36, ey + 7)], CIC_L)          # la de la mejilla
    P.linea([(29, ey + 12), (31, ey + 14)], CIC)                                                     # la de la barbilla
    P.linea([(33, ey - 5), (35, ey - 7)], CIC)                                                       # la de la frente
    P.pon(39, ey + 1, CIC); P.pon(39, ey + 2, CIC)                                                   # la oreja mellada
    morrion(P, 30, 19, ACERO)
    # la rodela, embrazada en el brazo izquierdo, de tres cuartos
    # el brazo izquierdo entero, con el puño apoyado en la cadera (la rodela va en su figura del tablero)
    P.forma("cinto", [(10, 69), (46, 69), (46, 72), (10, 72)], CUERO, R=1); P.forma("hebilla", [(28, 68), (33, 68), (33, 73), (28, 73)], ORO, mat="metal", R=1)
    brazo(P, "i", (10, 52), (5, 92), (7, 112), (96, 90, 98), ante_col=ACERO, puff=False, ancho=12, ancho_ante=9, mat="metal")
    return P

def picaro():
    """Cuchillo de alquiler (movimiento 4: ágil): delgado y agazapado, la cabeza adelantada; cara afilada de barbilla en
    punta y nariz respingona, capucha corta, antifaz negro y la sonrisa torcida a la vista; la capa corta ondea detrás;
    dos dagas al revés, con brazales de cuero."""
    P = Pintor(OJO); piel = PIELES["oliva"]; CAPA = (78, 44, 46); ROPA = (52, 46, 52)
    P.forma("capa", [(8, 76), (10, 56), (20, 48), (44, 47), (54, 52), (60, 58), (55, 61), (60, 67), (53, 69), (57, 76)], CAPA, R=3)
    P.linea([(46, 52), (52, 66)], -1); P.linea([(40, 54), (44, 70)], -1)
    P.forma("torso", [(13, 76), (13, 60), (17, 52), (30, 49), (42, 52), (46, 60), (46, 76)], ROPA)
    P.forma("cinto", [(13, 68), (46, 68), (46, 71), (13, 71)], CUERO, R=1)
    P.tubo("cuello", [(29, 42), (29, 52)], 9, piel, mat="piel")
    P.forma("embozo", [(20, 40), (38, 40), (42, 49), (30, 54), (16, 49)], ROJO, R=3)
    P.linea([(21, 45), (30, 49), (38, 45)], -1)
    ey = cabeza(P, 29, 19, piel, gesto="fiero", forma="afilada", nariz="respingona", boca="torcida", ojos="antifaz")
    P.forma("antifaz", [(19, ey - 3), (39, ey - 3), (39, ey + 2), (32, ey + 2), (30, ey), (28, ey + 2), (19, ey + 2)], (26, 22, 28), R=1)
    P.ojos([(23, ey), (24, ey), (33, ey), (34, ey)])
    P.forma("capucha", [(14, 46), (15, 28), (19, 18), (29, 14), (39, 18), (43, 28), (44, 46), (39, 40), (39, 26), (29, 20), (19, 26), (19, 40)], CAPA, R=4, suave=True)
    for lado, (hx, hy), hombro, codo in ((-1, (22, 60), (16, 52), (7, 84)), (1, (37, 60), (43, 52), (52, 84))):
        brazo(P, "b%d" % lado, hombro, codo, (hx, hy), ROPA, ante_col=CUERO, puff=False, ancho=9, ancho_ante=7)
        tip = (hx + 5 * lado, hy + 15)
        P.forma("daga%d" % lado, [(hx - 1, hy + 3), (tip[0], tip[1]), (hx + 2, hy + 3)], (214, 218, 228), mat="metal", R=1)
        P.tubo("cruz%d" % lado, [(hx - 3, hy + 3), (hx + 3, hy + 3)], 2, ORO, mat="metal", R=1)
        agarre(P, "puno%d" % lado, (hx, hy), (0, 1), piel, guante=(40, 34, 38), largo=6, ancho=6, pulgar=lado)
        P.bola("pomo%d" % lado, hx, hy - 4, 1.2, 1.2, ORO, mat="metal", linea=False)
    return P

def barbero():
    """Barbero de la Compañía (cura y cobra): cara redonda, calvo con dos mechones canos sobre las orejas, nariz gorda,
    anteojos redondos y arrugas; camisa arremangada y mandil de cuero con sus manchas, el bolsillo con las tijeras y un
    rollo de vendas al cinto. Alza la sierra de huesos; en la otra mano, la bolsa de cobrar."""
    P = Pintor(OJO); piel = PIELES["claro"]; CAMISA = (214, 204, 182); MANDIL = (128, 92, 62); CANA = PELO["cano"]
    P.forma("camisa", [(6, 76), (6, 60), (11, 51), (23, 46), (37, 46), (49, 51), (54, 60), (54, 76)], CAMISA)
    P.forma("mandil", [(16, 76), (17, 54), (22, 50), (38, 50), (43, 54), (44, 76)], MANDIL, R=3)
    P.forma("mancha1", [(22, 58), (26, 56), (27, 60), (23, 63)], (104, 44, 38), R=1, linea=False)
    P.forma("mancha2", [(34, 66), (38, 64), (39, 67), (35, 70)], (104, 44, 38), R=1, linea=False)
    P.forma("bolsillo", [(29, 64), (38, 64), (37, 72), (30, 72)], mezcla(MANDIL, (0, 0, 0), 0.15), R=1)
    P.linea([(32, 64), (31, 59)], ACERO); P.linea([(34, 64), (36, 59)], ACERO); P.bola("tijera_o", 31, 58, 1.2, 1.2, ACERO, mat="metal", linea=False)
    P.linea([(22, 50), (19, 46)], CUERO); P.linea([(38, 50), (41, 46)], CUERO)
    P.tubo("vendas", [(17, 70), (17, 75)], 5, BLANCO, R=2); P.linea([(15, 72), (19, 72)], -1)
    P.tubo("cuello", [(30, 38), (30, 48)], 12, piel, mat="piel")
    ey = cabeza(P, 30, 17, piel, gesto="cansado", forma="redonda", nariz="bulbosa", boca="mueca", arrugas=True, pelo=CANA)
    for lado in (-1, 1):
        P.forma("mechon%d" % lado, [(30 + lado * 9, ey - 4), (30 + lado * 12, ey - 3), (30 + lado * 12, ey + 4), (30 + lado * 10, ey + 2)], CANA, mat="pelo")
    for x0 in (23, 33):
        P.linea([(x0, ey - 2), (x0 + 4, ey - 2), (x0 + 5, ey), (x0 + 4, ey + 2), (x0, ey + 2), (x0 - 1, ey), (x0, ey - 2)], (60, 50, 44))
    P.linea([(28, ey - 1), (32, ey - 1)], (60, 50, 44))
    P.linea([(27, 18), (31, 17)], 1)
    # la sierra en alto
    brazo(P, "i", (11, 52), (-2, 32), (9, 15), CAMISA, ante_col=piel, puff=False, ancho=11, ancho_ante=8, mat_ante="piel")
    P.forma("sierra", [(10, 12), (13, -6), (19, -5), (16, 13)], (210, 214, 224), mat="metal", R=1)
    for y in range(-4, 12, 2): P.pon(13 - (y + 6) * 0.15, y, (90, 92, 104))
    P.tubo("sierra_mango", [(9, 18), (11, 11)], 4, (90, 60, 40), R=1)
    agarre(P, "puno_i", (9.5, 15.5), (2, -7), piel)
    # la bolsa de cobrar
    brazo(P, "d", (49, 52), (56, 88), (46, 66), CAMISA, ante_col=piel, puff=False, ancho=11, ancho_ante=8, mat_ante="piel")
    P.forma("bolsa", [(41, 68), (51, 68), (53, 76), (39, 76)], CUERO, R=2)
    P.tubo("cordel", [(44, 68), (48, 68)], 2, (80, 56, 40), R=1)
    puno(P, "puno_d", 46, 66, piel, ancho=7, alto=5)
    for (x, y) in ((42, 73), (50, 74)): P.pon(x, y, ORO)
    return P

def piquero():
    """Piquero de la Compañía (11 de vida, 2 de defensa: firme, de la fila): joven y serio, cara redonda de nariz respingona
    y orejas grandes, morrión; pañuelo amarillo al cuello y jubón rojo y amarillo; una mano arriba en la pica y el pulgar
    de la otra en el cinto."""
    P = Pintor(OJO); piel = PIELES["tostado"]
    jubon(P, "jubon", [(8, 76), (8, 60), (12, 51), (24, 46), (36, 46), (48, 51), (52, 60), (52, 76)], 12, 48, 51, 76, base=ROJO, franja=AMAR, paso=7, ancho=3)
    P.tubo("cuello", [(30, 38), (30, 48)], 11, piel, mat="piel")
    P.forma("panuelo", [(19, 44), (41, 44), (37, 50), (30, 53), (23, 50)], AMAR, R=3)
    P.forma("cinto", [(8, 70), (52, 70), (52, 73), (8, 73)], CUERO, R=1); P.forma("hebilla", [(27, 69), (31, 69), (31, 74), (27, 74)], ORO, mat="metal", R=1)
    brazo(P, "i", (12, 52), (5, 88), (19, 71), AMAR, ante_col=ROJO, ancho=11, ancho_ante=8)
    puno(P, "puno_i", 19, 71, piel, ancho=6, alto=5)
    brazo(P, "d", (48, 52), (57, 84), (48, 56), AMAR, ante_col=ROJO, ancho=11, ancho_ante=8)
    P.tubo("pica", [(48, 76), (48, -4)], 2.4, MADERA, R=1)
    P.forma("punta", [(46.5, 6), (48, -6), (49.5, 6)], ACERO, mat="metal", R=1)
    agarre(P, "puno_d", (48, 56), (0, -1), piel)
    P.bola("oreja_gi", 20, 30, 2.4, 3.6, piel, mat="piel"); P.bola("oreja_gd", 40, 30, 2.4, 3.6, piel, mat="piel")
    ey = cabeza(P, 30, 18, piel, gesto="firme", forma="redonda", nariz="respingona", boca="recta", sep=4, orejas=False, boca_ancho=2)
    morrion(P, 30, 20, ACERO)
    return P

def eco():
    """Espíritu contratado (magia): la mortaja alta y pálida de los Ecos, con la capucha en ojiva y el vacío por cara; en
    el vacío, dos ojos y la firma del contrato, que brilla; las muñecas atadas con el contrato y su sello de lacre;
    jirones que se deshacen abajo."""
    P = Pintor(hexc("#fff0c0")); LUZ = (206, 200, 176); CLARO = (228, 222, 200); VACIO = (28, 22, 20)
    P.forma("mortaja", [(6, 76), (8, 64), (13, 53), (22, 47), (38, 47), (47, 53), (52, 64), (54, 76), (48, 72), (42, 76), (36, 71), (30, 76), (24, 71), (18, 76), (12, 72)], LUZ, R=4)
    for x in (18, 25, 35, 42): P.linea([(x, 56), (x - 1 if x < 30 else x + 1, 70)], -1)
    P.forma("capucha", [(15, 52), (16, 34), (19, 22), (25, 13), (30, 7), (35, 13), (41, 22), (44, 34), (45, 52), (30, 54)], CLARO, R=5, suave=True)
    P.forma("vacio", [(22, 44), (22, 30), (25, 22), (30, 17), (35, 22), (38, 30), (38, 44), (30, 46)], VACIO, linea=False, R=2)
    P.ojos([(25, 30), (26, 30), (33, 30), (34, 30)])
    P.linea([(24, 38), (26, 36), (27, 38), (28, 39), (30, 37), (31, 36), (32, 38), (34, 39), (36, 37)], (244, 206, 110))
    brazo(P, "i", (15, 53), (10, 86), (26, 66), LUZ, puff=False, ancho=10, ancho_ante=8)
    brazo(P, "d", (45, 53), (50, 86), (34, 66), LUZ, puff=False, ancho=10, ancho_ante=8)
    P.forma("contrato", [(20, 62), (40, 62), (41, 69), (19, 69)], (236, 226, 196), R=2)
    for y in (64, 66): P.linea([(22, y), (38, y)], -1)
    P.bola("lacre", 30, 69, 2.6, 2.6, (172, 40, 36)); P.pon(29, 68, (220, 90, 80))
    for (x, y) in ((6, 60), (54, 58), (3, 70), (57, 68), (12, 46), (48, 44)): P.pon(x, y, (250, 238, 200))
    return P

# ------------------------------------------------------------------ los jinetes: el caballo del Jinete de Brurland, pegado encima
class _Px:
    def __init__(self, im, dx=0): self.p = im.load(); self.dx = dx
    def pon(self, x, y, col, pieza=None):
        x, y = int(round(x)) + self.dx, int(round(y))
        if 0 <= x < 60 and 0 <= y < 76: self.p[x, y] = tuple(int(v) for v in col[:3]) + (255,)

def con_caballo(P, dx=0, **kw):
    """el caballo pegado encima; dx lo corre a la derecha (deja sitio a un brazo alzado)"""
    from compania_retratos import caballo
    P.despues = [lambda im: caballo(_Px(im, dx), **kw)]

JINETE = [(0, 76), (0, 54), (5, 47), (19, 43), (33, 46), (38, 76)]

def jinete():
    """Lanza a sueldo (movimiento 5: ágil): cara triangular de nariz respingona, sonríe de oreja a oreja; boina de plumas
    al viento; la lanza de torneo a rayas alzada en diagonal con su arandela; el caballo ligero alazán."""
    P = Pintor(OJO); piel = PIELES["oliva"]
    jubon(P, "jubon", JINETE, 0, 36, 50, 76)
    P.tubo("cuello", [(19, 32), (19, 45)], 10, piel, mat="piel")
    ey = cabeza(P, 19, 12, piel, gesto="socarron", forma="triangular", nariz="respingona", boca=None)
    m = P.boca_y
    P.forma("boca", [(14, m - 1), (24, m - 2), (23, m + 1), (19, m + 2), (15, m + 1)], (70, 30, 30), R=1, linea=False); P.linea([(15, m - 1), (23, m - 2)], BLANCO)
    boina(P, 19, 12, NEGRO, lado=-1)
    brazo(P, "b", (5, 50), (0, 80), (13, 56), AMAR, ante_col=NEGRO, ancho=11, ancho_ante=8)
    P.tubo("lanza", [(4, 76), (42, -2)], [5, 3], AMAR, R=2)
    for t in (0.3, 0.45, 0.6, 0.75, 0.9):
        x, y = 4 + 38 * t, 76 - 78 * t; P.linea([(x - 2, y + 1), (x + 1, y - 2)], ROJO)
    P.bola("arandela", 15, 49, 5, 3, ACERO, mat="metal", R=2)
    agarre(P, "puno", (13.7, 56), (38, -78), piel, guante=CUERO)
    con_caballo(P, sombra=(64, 34, 18), luz=(214, 130, 64))
    return P

def hostigador():
    """Pistolero montado (a distancia y rápido: dinámico): dispara al aire con el brazo alzado entero (el codo abierto a la
    altura de la cara, la mano por encima de la cabeza), el fogonazo y el humo; cara enjuta de nariz ganchuda, bigote y
    media sonrisa; sombrero de ala con banda roja; la otra pistola al cinto; el caballo castaño, nervioso. Jinete y
    caballo corridos a la derecha para que el brazo quepa entero."""
    P = Pintor(OJO); piel = PIELES["claro"]; D = 6
    jubon(P, "jubon", [(x + D, y) for (x, y) in JINETE], D, 36 + D, 50, 76, base=NEGRO, franja=AMAR)
    P.forma("pistola2", [(24 + D, 64), (31 + D, 62), (32 + D, 66), (25 + D, 68)], (96, 70, 48), R=1)
    P.tubo("cuello", [(20 + D, 32), (20 + D, 45)], 10, piel, mat="piel")
    ey = cabeza(P, 20 + D, 12, piel, gesto="fiero", forma="enjuta", nariz="ganchuda", boca="torcida", ojos="entornados", barba="bigote", hundidas=True)
    P.forma("sombrero_ala", [(15, 15), (19, 12), (30, 11), (40, 13), (42, 17), (32, 16), (18, 17)], (74, 56, 42), R=2, suave=True)
    P.forma("sombrero_copa", [(18, 13), (19, 5), (26, 2), (34, 5), (35, 13)], (74, 56, 42), R=3, suave=True)
    P.linea([(19, 11), (34, 11)], ROJO)
    brazo(P, "b", (10, 50), (4, 32), (10, 15), NEGRO, ante_col=CUERO, raya=(28, 24, 28), ancho=11, ancho_ante=8)
    P.forma("culata", [(8, 14), (13, 13), (14, 19), (9, 20)], (100, 72, 48), R=1)
    P.tubo("canon", [(10, 12), (10, 3)], 3, (160, 164, 176), mat="metal", R=1)
    agarre(P, "puno", (10.5, 16), (0, -1), piel, guante=CUERO, largo=6)
    FU = [(150, 40, 20), (210, 90, 30), (244, 160, 50), (255, 210, 90), (255, 236, 150), (255, 252, 220)]
    P.bola("fogonazo", 10, 1, 2.4, 2.4, (255, 210, 90), mat="brillo", rampa_=FU, linea=False)
    for (x, y, r) in ((6, 1, 1.6), (3, 3, 1.3), (14, 2, 1.2)): P.bola("humo%d" % x, x, y, r, r, (196, 192, 184), linea=False)
    con_caballo(P, dx=4, sombra=(34, 22, 16), luz=(140, 96, 64), nervioso=True)
    return P

def catafracto():
    """Coracero (15 de vida y carga: pesado): la borgoñota dorada cerrada, con la cresta, la visera de rendija, los
    respiraderos y un penacho blanco y rojo; la coraza grabada con la banda roja y las hombreras de láminas; saluda con la
    espada en alto. El caballo bardado en oro."""
    P = Pintor(OJO)
    P.forma("coraza", [(0, 76), (0, 56), (5, 47), (19, 43), (33, 46), (38, 76)], ORO, mat="metal", R=4)
    P.linea([(19, 48), (19, 76)], 2); P.linea([(20, 48), (20, 76)], -1)
    for k in range(3): P.linea([(9 + k, 56 + k * 5), (14 + k, 53 + k * 5)], -1); P.linea([(30 - k, 56 + k * 5), (25 - k, 53 + k * 5)], -1)
    P.forma("banda", [(4, 52), (9, 49), (36, 70), (34, 76), (30, 76)], ROJO, R=2)
    for k in range(3):
        y = 44 + k * 4
        P.forma("hombrera%d" % k, [(0, y + 8), (2, y + 1), (12, y - 1), (19, y + 2), (17, y + 7), (5, y + 9)], mezcla(ORO, (90, 60, 20), 0.12 * k), mat="metal", R=3, suave=True)
    for i, col in enumerate((BLANCO, ROJO)):
        pluma(P, "penacho%d" % i, [(21, 6), (17 + i * 2, -1), (9 + i * 2, -2 + i * 3), (2, 4 + i * 5)], 8 - i * 2, col)
    P.forma("borgonota", [(10, 42), (9, 24), (12, 14), (19, 10), (26, 14), (29, 24), (28, 42), (19, 45)], ORO, mat="metal", R=5, suave=True)
    P.forma("cresta", [(16, 12), (17, 4), (22, 4), (23, 12)], ORO, mat="metal", R=2)
    P.forma("visera", [(9, 22), (29, 22), (29, 30), (9, 30)], mezcla(ORO, (90, 60, 20), 0.08), mat="metal", R=2)
    P.forma("ranura", [(10, 26), (28, 26), (28, 28), (10, 28)], (30, 22, 12), linea=False, R=1)
    P.ojos([(13, 27), (14, 27), (22, 27), (23, 27)])
    P.forma("barbote", [(10, 32), (28, 32), (28, 41), (19, 44), (10, 41)], mezcla(ORO, (80, 50, 10), 0.1), mat="metal", R=3)
    for (x, y) in ((13, 35), (16, 36), (22, 36), (25, 35), (13, 38), (25, 38)): P.pon(x, y, (30, 22, 12))
    P.pon(9, 24, (255, 240, 180)); P.pon(29, 24, (255, 240, 180))
    brazo(P, "b", (5, 50), (0, 84), (6, 60), ORO, ante_col=mezcla(ORO, (90, 60, 20), 0.15), puff=False, ancho=11, ancho_ante=8, mat="metal")
    P.tubo("espada_puno", [(6, 55), (6, 65)], 3, CUERO, R=1); P.bola("espada_pomo", 6, 66, 2, 2, ORO, mat="metal")
    P.forma("espada", [(5, 53), (4, 10), (5, 5), (7, 10), (8, 53)], ACERO, mat="metal", R=2)
    P.linea([(6, 51), (5, 10)], 2)
    P.tubo("cruz", [(1, 54), (11, 54)], 3, ORO, mat="metal", R=1)
    agarre(P, "puno", (6, 60), (0, -1), (120, 90, 40), guante=(150, 112, 44), largo=7, ancho=7)
    con_caballo(P, sombra=(86, 66, 30), luz=(232, 198, 104), correas=(130, 40, 36), bardado=True)
    return P

TROPAS = [("guerrero", guerrero), ("cazador", cazador), ("arcanista", arcanista), ("paladin", paladin), ("picaro", picaro),
          ("mercenario", mercenario), ("cobrador", cobrador), ("barbero", barbero), ("lider", lider), ("piquero", piquero),
          ("jinete", jinete), ("hostigador", hostigador), ("catafracto", catafracto), ("eco", eco)]

def hoja_contactos(ims, ruta, escala=4):
    h = Image.new("RGBA", ((64 * min(7, len(ims))), 80 * ((len(ims) + 6) // 7)), (40, 40, 46, 255))
    for i, im in enumerate(ims): h.alpha_composite(im, ((i % 7) * 64 + 2, (i // 7) * 80 + 2))
    h.resize((h.width * escala, h.height * escala), Image.NEAREST).save(ruta)

if __name__ == "__main__":
    # desde el 21-dic-2026 los retratos del juego salen de la hoja retocada por el usuario (compania_desde_hoja.py y
    # compania_estilo.py); este generador solo escribe en el juego con --forzar
    if "--forzar" not in sys.argv and "DEST_RETRATOS" not in os.environ:
        sys.exit("compania_mano.py: los retratos del juego son los del usuario; usa DEST_RETRATOS=... o --forzar")
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    ims = []
    for clave, f in TROPAS:
        if pedidos and clave not in pedidos: continue
        P = f(); im = P.imagen()
        for g in getattr(P, "despues", []): g(im)
        ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        im.save(ruta); ims.append(im); print("ok", clave)
    if ims: hoja_contactos(ims, os.path.join(AQUI, "hojas", "compania_mano.png"))
