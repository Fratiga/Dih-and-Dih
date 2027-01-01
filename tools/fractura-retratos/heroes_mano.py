"""Engranaje, Brasalba, Verruguilla, Aldenvar y Rykerd, rehechos con volumen (volumen_px.Pintor) con el Vigilante del
usuario como modelo de acabado: piezas con forma propia, articulaciones que se leen y la luz que sigue la forma.
Uso: python heroes_mano.py [id ...]   (escribe en assets/fractura/retratos/heroes/<id>.png, o en DEST_RETRATOS)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from volumen_px import Pintor, mezcla
from retrato_px import hexc
from heroes_retratos import OJOS

DEST = os.environ.get("DEST_RETRATOS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos"))
PIEL = (226, 178, 146); PIEL_VIEJA = (214, 172, 150)

def pegar(im, x0, y0, filas, pal):
    """pega encima una rejilla dibujada a mano: cada letra es un color de 'pal'; '.' deja lo que había"""
    p = im.load()
    for j, f in enumerate(filas):
        for i, ch in enumerate(f):
            if ch == "." or not (0 <= x0 + i < im.width and 0 <= y0 + j < im.height): continue
            p[x0 + i, y0 + j] = pal[ch] + (255,)

def anillo(P, cx, cy, rx, ry, n, color):
    for k in range(n):
        a = 2 * math.pi * k / n; P.pon(cx + math.cos(a) * rx, cy + math.sin(a) * ry, color)

# ---------------------------------------------------------------- Aldenvar
def umbral():
    """Custodia Aldenvar: anciana alta y seria, con la cabeza algo inclinada hacia la mano que alza. La capucha blanca cae
    sobre los hombros; la cara con sus arrugas, el pelo cano y la trenza por el hombro. Lleva el grimorio abierto apoyado en
    el brazo izquierdo, inclinado, y alza la mano derecha abierta con un círculo de runas encendido sobre la palma."""
    P = Pintor(hexc(OJOS["umbral"]))
    TOGA = (98, 76, 150); MANGA = (112, 88, 166); BLANCO = (226, 222, 210); CANA = (196, 194, 192); CUERO = (110, 46, 62); PERG = (232, 216, 178); RUNA = (206, 160, 255)
    R = lambda pts: pts                                       # la cabeza derecha: la cara se pega dibujada a mano
    P.forma("toga", [(4, 76), (5, 60), (11, 53), (22, 50), (38, 50), (49, 53), (55, 60), (56, 76)], TOGA)
    P.forma("capucha", R([(9, 62), (10, 46), (12, 30), (17, 17), (24, 10), (30, 8), (36, 10), (43, 17), (48, 30), (50, 46), (51, 62), (44, 60), (40, 56), (20, 56), (16, 60)]), BLANCO, suave=True)
    BOCA_CAP = R([(15, 58), (14, 36), (17, 22), (23, 13), (30, 11), (37, 13), (43, 22), (46, 36), (45, 58)])
    P.forma("capucha_dentro", BOCA_CAP, (56, 46, 66), linea=False, R=3)
    P.linea([(x - (1 if x < 30 else -1), y - 1) for x, y in BOCA_CAP], 1)
    for pts in (((12, 40), (11, 56)), ((48, 40), (49, 56)), ((16, 16), (13, 28)), ((44, 16), (47, 28))): P.linea(R(list(pts)), -1)
    P.tubo("cuello", [(30, 46), (30, 54)], 9, PIEL_VIEJA, mat="piel")
    P.tubo("trenza", R([(40, 40), (43, 48)]) + [(42, 57), (40, 63)], [5, 5, 4, 3], CANA, mat="pelo")
    for y in (50, 54, 58): P.linea([(40, y), (43, y + 2)], -2)
    P.forma("cara", R([(22, 24), (30, 21), (38, 24), (40, 31), (39, 40), (34, 47), (30, 49), (26, 47), (21, 40), (20, 31)]), PIEL_VIEJA, mat="piel", R=8, suave=True)
    P.forma("pelo", R([(19, 31), (20, 22), (25, 17), (30, 16), (35, 17), (40, 22), (41, 31), (38, 25), (33, 22), (30, 24), (27, 22), (22, 25)]), CANA, mat="pelo", suave=True)
    # el grimorio abierto apoyado en el brazo izquierdo, inclinado
    P.tubo("manga_i", [(13, 57), (9, 67), (22, 72)], [10, 9, 8], MANGA)
    G = lambda pts: girar(pts, 22, 66, -16)
    P.forma("tapa", G([(6, 60), (22, 63), (38, 60), (39, 72), (22, 75), (5, 72)]), CUERO, R=2)
    P.forma("hoja_i", G([(8, 61), (21, 63), (21, 73), (8, 71)]), PERG, R=2)
    P.forma("hoja_d", G([(23, 63), (36, 61), (36, 71), (23, 73)]), PERG, R=2)
    for y in (64, 67, 70): P.linea(G([(10, y), (19, y + 1)]), -1); P.linea(G([(25, y + 1), (34, y)]), -1)
    P.bola("mano_i", 24, 72, 3.2, 2.6, PIEL_VIEJA, mat="piel"); P.linea([(22, 73), (26, 72)], -2)
    # la mano derecha alzada con el círculo de runas sobre la palma
    P.tubo("manga_d", [(47, 57), (53, 67), (49, 52)], [10, 9, 7], MANGA)
    P.forma("mano_d", [(45, 50), (46, 44), (48, 42), (51, 43), (53, 46), (52, 51), (48, 53)], PIEL_VIEJA, mat="piel")
    for x in (47, 49, 51): P.linea([(x, 43), (x, 46)], -2)
    P.tubo("pulgar_d", [(46, 49), (44, 46)], [2.4, 2], PIEL_VIEJA, mat="piel")
    anillo_px = [(49 + math.cos(2 * math.pi * k / 18) * 6, 34 + math.sin(2 * math.pi * k / 18) * 3) for k in range(19)]
    VIOL = [(90, 50, 140), (130, 80, 200), (170, 120, 240), (206, 160, 255), (230, 204, 255), (250, 242, 255)]
    P.tubo("runas", anillo_px, 1.2, RUNA, mat="brillo", linea=False, rampa_=VIOL)
    for k in range(6):
        a = 2 * math.pi * k / 6; P.bola("runa%d" % k, 49 + math.cos(a) * 3.5, 31 + math.sin(a) * 2, 0.8, 0.8, RUNA, mat="brillo", linea=False, rampa_=VIOL)
    P.bola("chispa", 49, 31, 1.2, 1.2, (250, 236, 255), mat="brillo", linea=False, rampa_=VIOL)
    for (x, y) in ((44, 30), (54, 28), (50, 24), (46, 38), (53, 38)): P.bola("mota%d%d" % (x, y), x, y, 0.6, 0.6, (236, 220, 255), mat="brillo", linea=False, rampa_=VIOL)
    # la cara, dibujada a mano: anciana enjuta y serena, ojos entornados bajo párpados pesados, cuencas hundidas,
    # nariz larga con la luz en el puente, surcos junto a la boca y el pelo cano partido que cae a los lados
    CARA = ["..gghhhhhhhhhhhgg..",
            ".ghhhhhhhGhhhhhhhg.",
            ".ghhhhhhGcGhhhhhhg.",
            "ghhhhhGbbcbbGhhhhgG",
            "ghhhGbaabbbbbcGhhgG",
            "ghhGbaaabbbbbccGhgG",
            "ghhbaaabbbbbbccdGgG",
            "ghGbaaabbbbbbccddgG",
            "ghGbadddbbbbdddcdgG",
            "gGbadkkkdbbdkkkdcdG",
            "gGbaddoodbbdoodddeG",
            "gGbbcdddbbadddcddeG",
            "gGbbbccbbaacbccddeG",
            "Gbbbbbcbbaacbbccdde",
            "Gbbbbbcbbabdbbccdde",
            "Gcbbbbcbbabddbccdde",
            "Gcbbbbbbaabbddcddee",
            "Gccbbbbbddeddcccdee",
            ".Gccbbdbbbbbcdccdeg",
            ".Gccbdbbbbbbbdccde.",
            ".GcccdbbbbbbcdcddeG",
            "..Gccdmmmmmmdcdde..",
            "..Gcccbdddddbccde..",
            "...Gccbbbbbbccdde..",
            "....Gccbbbbccdde...",
            ".....Gcccccdde.....",
            "......Geeeee......."]
    PAL = {"a": (238, 208, 186), "b": (220, 186, 164), "c": (196, 158, 140), "d": (160, 122, 114), "e": (116, 82, 88), "k": (62, 40, 50),
           "h": (212, 210, 208), "g": (166, 164, 170), "G": (110, 106, 120), "o": hexc(OJOS["umbral"]), "m": (128, 74, 82)}
    P.despues = [lambda im: pegar(im, 21, 22, CARA, PAL)]
    return P

# ---------------------------------------------------------------- Engranaje
def engranaje():
    """Primer Engranaje: autómata de placas de colores con anatomía de máquina creíble: cabeza de yelmo negro sobre un
    cuello de pistones, pecho ancho en V que se estrecha a la cintura, hombreras en bloque (roja y verde) con su rótula,
    brazos de segmentos con codo de bisagra; el brazo verde alza el puño cerrado junto a la cabeza y el rojo cae a un
    lado. Cuernos amarillos en V, cresta roja, placa blanca con la ranura cian, engranaje de bronce en el pecho, alas
    rojas y blancas detrás."""
    P = Pintor(hexc(OJOS["engranaje"]))
    ROJO = (204, 44, 42); VERDE = (52, 160, 72); BLANCO = (222, 226, 236); NEGRO = (58, 58, 72); AMAR = (244, 198, 44); BRONCE = (192, 128, 66); GRIS = (150, 154, 168); GRIS_O = (96, 100, 114)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        P.forma("ala%d" % lado, [(X(12), 46), (X(21), 10), (X(25), 4), (X(27), 14), (X(19), 48)], ROJO, mat="metal", R=2)
        P.forma("ala_b%d" % lado, [(X(15), 42), (X(22), 16), (X(24), 17), (X(18), 44)], BLANCO, mat="metal", R=1, linea=False)
    # el torso: pecho ancho que se estrecha en V hacia la cintura
    P.forma("torso", [(16, 76), (14, 66), (8, 54), (14, 48), (46, 48), (52, 54), (46, 66), (44, 76)], NEGRO, mat="metal", R=3)
    P.forma("v", [(16, 52), (44, 52), (30, 70)], BLANCO, mat="metal", R=2)
    P.forma("v_in", [(21, 54), (39, 54), (30, 64)], NEGRO, mat="metal", R=2)
    dientes = [(30 + math.cos(k * math.pi / 8) * (5.5 if k % 2 == 0 else 3.9), 58 + math.sin(k * math.pi / 8) * (5.5 if k % 2 == 0 else 3.9)) for k in range(16)]
    P.forma("engranaje", dientes, BRONCE, mat="metal")
    P.bola("eje", 30, 58, 1.6, 1.6, AMAR, mat="metal")
    P.forma("cintura", [(18, 70), (42, 70), (42, 76), (18, 76)], GRIS_O, mat="metal", R=1)
    for x in (22, 26, 30, 34, 38): P.linea([(x, 71), (x, 75)], -2)
    # el cuello: dos pistones y el anillo
    for x in (25, 35): P.tubo("piston%d" % x, [(x, 38), (x, 49)], 3, GRIS, mat="metal", R=1)
    P.forma("anillo", [(22, 44), (38, 44), (37, 49), (23, 49)], GRIS_O, mat="metal", R=1)
    # el brazo rojo cae: hombrera, bíceps, bisagra del codo, antebrazo y puño
    P.forma("hombrera_i", [(2, 46), (16, 45), (17, 48), (17, 60), (3, 60)], ROJO, mat="metal", R=2)
    P.bola("rotula_i", 9, 53, 3.6, 3.6, GRIS, mat="metal"); P.bola("rotula_ic", 9, 53, 1.5, 1.5, NEGRO, mat="metal", linea=False)
    P.forma("biceps_i", [(4, 60), (14, 60), (13, 67), (5, 67)], GRIS, mat="metal", R=2)
    P.bola("codo_i", 9, 68, 3, 2.4, GRIS_O, mat="metal", R=2)
    P.forma("antebrazo_i", [(3, 69), (15, 69), (14, 76), (4, 76)], ROJO, mat="metal", R=2)
    # el brazo verde alza el puño junto a la cabeza
    P.forma("hombrera_d", [(44, 45), (58, 46), (58, 60), (43, 60), (43, 48)], VERDE, mat="metal", R=2)
    P.bola("rotula_d", 51, 53, 3.6, 3.6, GRIS, mat="metal"); P.bola("rotula_dc", 51, 53, 1.5, 1.5, NEGRO, mat="metal", linea=False)
    P.forma("biceps_d", [(51, 46), (59, 44), (60, 36), (53, 36)], GRIS, mat="metal", R=2)
    P.bola("codo_d", 56, 35, 3, 2.6, GRIS_O, mat="metal", R=2)
    P.forma("antebrazo_d", [(52, 36), (59, 34), (55, 22), (48, 24)], VERDE, mat="metal", R=2)
    P.forma("puno", [(45, 16), (55, 14), (57, 23), (47, 26)], BLANCO, mat="metal", R=2)
    for k in range(3): P.linea([(47 + k * 3, 16), (48 + k * 3, 20)], -2)
    P.linea([(46, 17), (54, 15)], 2)
    # la cabeza: yelmo negro, cresta roja, cuernos, placa de la cara con la ranura y la rejilla
    P.forma("yelmo", [(19, 40), (18, 22), (21, 13), (30, 10), (39, 13), (42, 22), (41, 40), (30, 43)], NEGRO, mat="metal", R=4)
    for lado in (-1, 1):
        P.tubo("cuerno%d" % lado, [(30 + lado * 6, 13), (30 + lado * 10, 7), (30 + lado * 14, 2)], [3.4, 2.6, 1.6], AMAR, mat="metal")
    P.forma("cresta", [(27, 10), (33, 10), (32, 19), (28, 19)], ROJO, mat="metal", R=2)
    P.forma("cara", [(21, 21), (39, 21), (39, 35), (34, 41), (26, 41), (21, 35)], BLANCO, mat="metal", R=3)
    P.forma("visera", [(21, 21), (39, 21), (39, 26), (21, 26)], (30, 42, 84), mat="metal", R=1)
    P.ojos([(x, 23) for x in range(23, 38)] + [(x, 24) for x in range(23, 38)])
    for x in range(22, 39): P.pon(x, 22, (120, 220, 255))
    for y in (33, 36): P.linea([(26, y), (34, y)], -3)
    P.linea([(30, 27), (30, 40)], -1); P.linea([(22, 28), (22, 34)], 2)
    return P

# ---------------------------------------------------------------- Brasalba
def brasa():
    """Ilvaren Brasalba: elfo pálido de orejas largas, de mirada tranquila; la melena de fuego sube y se barre a la derecha
    detrás de la cabeza; la ropa negra chamuscada con las grietas encendidas; alza la mano derecha junto a la cara con una
    llama en la palma."""
    P = Pintor(hexc(OJOS["brasa"]))
    NEGRA = (48, 40, 44); PALIDA = (234, 210, 190); FUEGO = (236, 84, 22); BRASA = (255, 128, 24); BRASA_C = (255, 214, 96)
    P.forma("melena", [(14, 44), (11, 30), (13, 16), (20, 6), (30, 1), (42, 0), (52, 2), (59, 6), (52, 10), (59, 16), (52, 19), (58, 27), (49, 27), (50, 36), (45, 46)], FUEGO, mat="fuego", R=7, suave=True)
    for pts in (((16, 14), (10, 6), (18, 10)), ((44, 2), (54, 0), (48, 6)), ((52, 20), (60, 22), (54, 26))):
        P.forma("lengua%d" % pts[0][0], list(pts), FUEGO, mat="fuego", R=2, linea=False)
    P.forma("torso", [(3, 76), (4, 60), (9, 54), (18, 50), (25, 48), (35, 48), (42, 50), (51, 54), (55, 60), (56, 76)], NEGRA)
    P.tubo("brazo_i", [(10, 56), (8, 66), (8, 76)], [10, 9, 9], (74, 62, 66))
    P.tubo("cuello", [(30, 40), (30, 51)], 9, PALIDA, mat="piel")
    P.forma("escote", [(24, 49), (36, 49), (30, 61)], PALIDA, mat="piel", linea=False)
    P.linea([(30, 53), (30, 59)], -1)
    # la cara de tres cuartos, girada a la derecha: la oreja de delante entera, la del fondo asoma; la nariz sobresale
    P.forma("oreja_fondo", [(39, 26), (47, 18), (44, 26), (40, 31)], PALIDA, mat="piel")
    P.forma("oreja", [(21, 28), (9, 17), (13, 26), (20, 36)], PALIDA, mat="piel")
    P.forma("cara", [(20, 23), (29, 19), (38, 21), (41, 28), (42, 34), (40, 40), (36, 45), (31, 48), (26, 46), (21, 40), (19, 31)], PALIDA, mat="piel", R=8, suave=True)
    P.forma("flequillo", [(19, 27), (20, 17), (27, 11), (36, 10), (45, 13), (50, 18), (43, 19), (38, 17), (31, 18), (25, 21)], FUEGO, mat="fuego", R=3, suave=True)
    # los rasgos: ojos de brasa, tranquilos; nariz fina, boca recta
    for x in range(24, 30): P.pon(x, 32, -1)
    for x in range(34, 39): P.pon(x, 32, -1)
    P.linea([(24, 29), (29, 29)], (200, 96, 40)); P.linea([(34, 29), (38, 29)], (200, 96, 40))
    P.linea([(25, 30), (28, 30)], -2); P.linea([(35, 30), (37, 30)], -2)
    P.ojos([(26, 31), (27, 31), (36, 31)])
    P.linea([(33, 32), (34, 37)], 1); P.linea([(35, 33), (36, 38)], -2); P.pon(34, 39, -2); P.pon(35, 39, -2)
    P.linea([(30, 42), (36, 41)], (170, 120, 116)); P.linea([(30, 46), (34, 46)], -1); P.linea([(22, 36), (24, 40)], -1)
    # la mano alzada con la llama en la palma
    MANGA = (74, 62, 66)       # algo más clara que el pecho, para que el brazo se lea delante
    P.tubo("brazo_d", [(50, 56), (52, 70)], [10, 8], MANGA)
    P.tubo("antebrazo_d", [(52, 70), (47, 64)], [8, 7], MANGA)
    P.forma("llama", [(33, 58), (36, 49), (40, 40), (44, 49), (47, 58), (40, 60)], FUEGO, mat="fuego", R=4, suave=True, linea=False)
    # la mano abierta hacia arriba, en cuenco, grande: los dedos se curvan alrededor de la llama
    P.forma("mano_d", [(32, 57), (35, 61), (45, 61), (48, 57), (51, 60), (48, 66), (40, 68), (34, 66), (31, 61)], PALIDA, mat="piel")
    for x in (36, 39, 42, 45): P.linea([(x, 61), (x, 63)], -1)
    P.tubo("pulgar_d", [(33, 63), (31, 57)], [3, 2.4], PALIDA, mat="piel")
    P.linea([(36, 65), (46, 65)], -2)
    # las grietas encendidas de la ropa, y las chispas
    for pts in (((6, 62), (9, 67), (7, 72), (9, 76)), ((14, 66), (17, 71), (15, 76)), ((38, 66), (41, 71), (40, 76)), ((14, 52), (17, 58)), ((22, 64), (20, 70))):
        P.linea(list(pts), BRASA); P.pon(pts[1][0], pts[1][1], BRASA_C)
    for (x, y) in ((5, 34), (8, 46), (57, 40), (4, 52), (46, 52), (24, 6)): P.pon(x, y, BRASA_C)
    # la cara, dibujada a mano: elfo de tres cuartos hacia la derecha, pómulos altos, barbilla estrecha, ojos de brasa
    # tranquilos bajo cejas rojizas, nariz recta con la punta hacia la derecha, y el reflejo cálido del fuego en la mejilla
    CARA = ["kbaabbbbbbbbbbbbccddk.",
            "kbaabbbbbbbbbbbbcccddk",
            "kbabbbbbbbbbbbbbcccdde",
            "kbbbbbbbbbbbbbbccccdde",
            "kbbrrrrrrbbbbrrrrrcdde",
            "kbbbdkkkkbbbbbdkkkcdde",
            "kbbbkookdbbcbbkokdcdde",
            "kbbbbddddbbcdbbddccdde",
            "kbbbbbbbbbacdbbbccddde",
            "kbbbbbbbbbacdbbbccddde",
            "kcbbbbbbbbaccdbbccddfe",
            "kcbbbbbbbbbacdbccddffe",
            "kccbbbbbbbbbacdcddddfe",
            ".kcbbbbbbbbdkkdcdddff.",
            ".kccbbbbbbbbddcddddfe.",
            "..kcbbbbbbbbbccdddffe.",
            "..kccbbbbbbbbcdddddfe.",
            "...kcbbMMMMMMMdddffk..",
            "...kccbbmmmmmcdddfek..",
            "....kccbbbbbccdddek...",
            ".....kccbbbccdddek....",
            "......kccbccddek......",
            ".......kcccddek.......",
            "........keeeek........"]
    PAL = {"a": (250, 232, 214), "b": (238, 210, 190), "c": (218, 182, 162), "d": (184, 142, 128), "e": (138, 96, 96), "k": (70, 40, 42),
           "f": (255, 168, 92), "o": hexc(OJOS["brasa"]), "r": (204, 92, 40), "m": (176, 108, 102), "M": (118, 58, 58)}
    P.despues = [lambda im: pegar(im, 20, 25, CARA, PAL)]
    return P

# ---------------------------------------------------------------- Verruguilla
def humores():
    """Maese Croacio Verruguilla, de tres cuartos: la cabeza de sapo verrugosa girada a la izquierda, con los ojos saltones
    y los anteojos de latón encendidos; el pico de médico de la peste baja en diagonal; los hombros anchos del abrigo
    encerado; alza el brazo derecho y mira la ampolla humeante que sostiene en alto junto a la cabeza."""
    P = Pintor(hexc(OJOS["humores"]))
    SAPO = (116, 164, 78); ABRIGO = (80, 64, 72); MANGA = (92, 76, 84); LATON = (190, 136, 70); MASCARA = (226, 208, 166); VIDRIO = (150, 232, 126); CUERO = (96, 64, 46)
    P.forma("abrigo", [(1, 76), (2, 60), (8, 53), (18, 50), (34, 50), (44, 53), (50, 58), (54, 76)], ABRIGO)
    P.tubo("brazo_i", [(9, 57), (7, 67), (8, 76)], [10, 9, 9], MANGA)
    P.forma("solapa_i", [(16, 52), (27, 54), (24, 64), (19, 76), (17, 64)], mezcla(ABRIGO, (0, 0, 0), 0.22))
    P.forma("solapa_d", [(29, 54), (40, 52), (39, 62), (31, 76), (30, 64)], mezcla(ABRIGO, (0, 0, 0), 0.22))
    for y in (60, 65, 70): P.pon(33, y, (226, 186, 80))
    P.forma("cuello", [(14, 44), (34, 44), (34, 54), (14, 54)], SAPO, mat="piel", linea=False)
    # la cabeza, girada a la izquierda: el ojo de delante grande, el del fondo más pequeño
    P.bola("ojo_fondo", 33, 15, 5.5, 5, SAPO, mat="piel", R=8)
    P.forma("cabeza", [(6, 40), (5, 31), (8, 23), (15, 17), (26, 15), (35, 18), (40, 26), (40, 36), (36, 43), (24, 46), (12, 45)], SAPO, mat="piel", R=11, suave=True)
    # la papada: el buche claro bajo la boca, que da la barbilla y une la cabeza al cuello del abrigo
    P.forma("buche", [(9, 42), (22, 45), (35, 42), (34, 49), (26, 54), (16, 53), (10, 48)], (196, 204, 132), mat="piel", R=5, suave=True)
    for k in range(3): P.linea([(14 + k * 7, 48), (17 + k * 7, 49)], -1)
    P.bola("ojo_frente", 16, 16, 7.5, 7, SAPO, mat="piel", R=8)
    for (x, y) in ((8, 36), (10, 44), (36, 34), (34, 42), (25, 47), (17, 47), (38, 27), (7, 28)):
        P.pon(x, y, 1); P.pon(x + 1, y + 1, -2)
    P.linea([(6, 39), (12, 43), (22, 45), (33, 42), (37, 39)], (40, 56, 30))      # la boca ancha de sapo, de oreja a oreja
    P.bola("anteojo_fondo", 33, 15, 4, 4, LATON, mat="metal"); P.bola("cristal_fondo", 33, 15, 2.6, 2.6, (52, 108, 62), mat="metal", linea=False)
    P.bola("anteojo", 16, 16, 5.8, 5.8, LATON, mat="metal"); P.bola("cristal", 16, 16, 4, 4, (52, 108, 62), mat="metal", linea=False)
    P.ojos([(15, 16), (16, 16), (15, 17), (16, 17), (33, 15), (33, 16)]); P.pon(14, 14, (230, 255, 230))
    P.tubo("puente", [(22, 16), (29, 15)], 2, LATON, mat="metal")
    # la máscara: el pico nace entre los anteojos y baja en diagonal hacia abajo a la izquierda
    P.forma("mascara", [(11, 21), (29, 20), (30, 26), (22, 30), (12, 28)], CUERO, R=2)            # la máscara de cuero, entre los anteojos
    P.forma("pico", [(17, 24), (26, 23), (27, 29), (22, 36), (14, 44), (10, 46), (10, 42), (14, 34), (16, 29)], MASCARA, suave=True)
    P.linea([(23, 26), (19, 34), (12, 43)], -1); P.linea([(17, 31), (22, 31)], -2); P.linea([(13, 38), (18, 38)], -2)
    P.pon(20, 27, (70, 50, 40)); P.pon(24, 26, (70, 50, 40))
    P.linea([(28, 24), (39, 28)], CUERO); P.linea([(19, 24), (8, 24)], CUERO)
    # el brazo derecho alzado, con la ampolla en alto
    P.tubo("brazo_d", [(44, 56), (52, 46)], [10, 8], MANGA)
    P.tubo("antebrazo_d", [(52, 46), (48, 30)], [8, 6], MANGA)
    P.forma("puno_d", [(44, 52), (46, 51), (47, 52), (46, 54)], MANGA, linea=False)
    P.forma("ampolla", [(44, 25), (43, 19), (45, 14), (50, 14), (52, 19), (51, 25)], VIDRIO, mat="metal", suave=True)
    P.forma("tapon", [(45, 9), (50, 9), (50, 14), (45, 14)], CUERO, R=1)
    P.forma("mano_d", [(43, 28), (44, 24), (52, 24), (53, 28), (51, 31), (45, 31)], SAPO, mat="piel")
    for x in (45, 47, 49): P.linea([(x, 24), (x, 26)], -2)
    P.pon(46, 18, (240, 255, 236)); P.pon(46, 19, (240, 255, 236))
    for (x, y, r) in ((49, 5, 1.8), (53, 2, 1.4), (45, 3, 1.2)):
        P.bola("miasma%d%d" % (x, y), x, y, r, r, (170, 236, 140), linea=False)
    return P

# ---------------------------------------------------------------- Rykerd
def girar(pts, cx, cy, grados):
    a = math.radians(grados); c, s_ = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s_, cy + (x - cx) * s_ + (y - cy) * c) for x, y in pts]

def rykerd():
    """Rykerd, el Imperdonable: una bestia que se abalanza. La cabeza ancha de simio león, ladeada, con la cresta de placas
    de puntas rojas, los ojos amarillos de pupila roja y la boca enorme abierta con los colmillos y los labios morados; los
    hombros encorvados y peludos; una garra adelantada hacia quien mira y la otra apoyada; detrás, las alas que son brazos
    largos, con el nudo en espiral y los dedos que cuelgan, abiertas en diagonal; y el aro rojo."""
    P = Pintor(hexc(OJOS["rykerd"]))
    CREMA = (228, 214, 196); PELO = (128, 98, 96); ALA = (158, 124, 92); LABIO = (150, 112, 196); BOCA = (62, 28, 62); CRESTA = (226, 104, 66); GARRA = (70, 56, 56)
    cx, cy, g = 28, 28, -20            # la cabeza, ladeada y adelantada hacia la izquierda
    R = lambda pts: girar(pts, cx, cy, g)
    P.tubo("aro", [(31 + math.cos(2 * math.pi * k / 40) * 25, 27 + math.sin(2 * math.pi * k / 40) * 24) for k in range(41)], 2, (214, 40, 40), linea=False)
    # las alas: brazos largos que se abren en diagonal, con el nudo en espiral y los dedos que cuelgan
    for lado, (hx, hy), (kx, ky) in ((-1, (16, 44), (6, 6)), (1, (46, 42), (55, 14))):
        P.tubo("ala%d" % lado, [(hx, hy), ((hx + kx) / 2 + lado * 3, (hy + ky) / 2), (kx, ky)], [6, 5, 4], ALA)
        P.bola("nudo%d" % lado, kx, ky, 4.4, 4.4, ALA)
        P.linea([(kx - 2, ky), (kx, ky - 2), (kx + 2, ky), (kx, ky + 2), (kx - 1, ky)], -2)
        for k, (dx, dy) in enumerate(((-4, 22), (0, 26), (4, 20))):
            P.tubo("dedo%d%d" % (lado, k), [(kx + dx * 0.3, ky + 3), (kx + dx, ky + dy)], [2.4, 1.4], ALA)
    # el cuerpo encorvado, la melena y los brazos de bestia
    P.forma("lomo", [(1, 76), (2, 58), (8, 47), (16, 41), (24, 45), (38, 45), (45, 41), (53, 47), (58, 58), (59, 76)], PELO)
    for (x, y) in ((8, 56), (12, 62), (50, 56), (46, 64), (54, 66), (5, 68)): P.linea([(x, y), (x + 1, y + 3)], -1)
    # el trapecio: masa de músculo que sube de los hombros a detrás de la mandíbula (la cabeza no flota)
    P.forma("trapecio_i", [(16, 30), (8, 40), (2, 50), (22, 50), (26, 42)], PELO)
    P.forma("trapecio_d", [(42, 30), (50, 40), (57, 50), (36, 50), (32, 42)], PELO)
    P.linea([(14, 36), (8, 46)], -1); P.linea([(44, 36), (51, 46)], -1)
    for lado, x in ((-1, 12), (1, 48)):
        P.bola("hombro%d" % lado, x, 47, 9, 7, PELO)                      # los hombros, cargados de músculo
        P.linea([(x - 4 * lado, 52), (x + 2 * lado, 54)], -2)
    # el pecho: dos pectorales de músculo bajo el pelo, con el surco del esternón (antes era un babero de pelo claro)
    for lado in (-1, 1):
        P.forma("pectoral%d" % lado, [(30, 50), (30 + lado * 13, 48), (30 + lado * 16, 56), (30 + lado * 12, 63), (30, 62)], mezcla(PELO, CREMA, 0.25), suave=True)
        P.linea([(30 + lado * 4, 60), (30 + lado * 11, 59)], -1)
    P.linea([(30, 51), (30, 64)], -2)
    P.linea([(25, 66), (35, 66)], -1); P.linea([(26, 70), (34, 70)], -1)                    # los abdominales
    BRAZO = mezcla(PELO, CREMA, 0.35); ANTE = mezcla(PELO, CREMA, 0.55)
    P.tubo("brazo_d", [(47, 50), (54, 61)], [12, 10], BRAZO)
    P.tubo("antebrazo_d", [(54, 61), (51, 72)], [10, 8], ANTE)
    P.linea([(55, 58), (57, 62)], -2)
    for k in range(4): P.tubo("dedo_d%d" % k, [(48 + k * 2.2, 71), (47 + k * 2.6, 76)], [2.6, 2.2], ANTE)
    # la garra adelantada hacia quien mira, grande en primer plano
    P.tubo("brazo_i", [(13, 50), (5, 60)], [12, 10], BRAZO)
    P.tubo("antebrazo_i", [(5, 60), (14, 65)], [10, 9], ANTE)
    P.linea([(3, 58), (3, 62)], -2)                                         # el codo
    P.bola("palma_i", 16, 66, 5, 4, ANTE, mat="piel")
    for k, (a, b) in enumerate((((12, 68), (8, 73)), ((15, 69), (13, 75)), ((19, 69), (19, 75)), ((21, 66), (25, 71)))):
        P.tubo("dedo_i%d" % k, [a, b], [3.4, 2.6], ANTE, mat="piel")
        dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy)
        P.forma("garra_i%d" % k, [(b[0] - dy / n * 1.2, b[1] + dx / n * 1.2), (b[0] + dx / n * 3, b[1] + dy / n * 3), (b[0] + dy / n * 1.2, b[1] - dx / n * 1.2)], GARRA, mat="metal", R=1)
    # la cresta y la cara
    for k in range(11):
        a = math.pi * (1.0 + k / 10.0)
        b = (cx + math.cos(a) * 14, cy - 1 + math.sin(a) * 12); t = (cx + math.cos(a) * 25, cy - 1 + math.sin(a) * 23)
        n = (-math.sin(a) * 3.6, math.cos(a) * 3.6)
        P.forma("cresta%d" % k, R([(b[0] - n[0], b[1] - n[1]), t, (b[0] + n[0], b[1] + n[1])]), CRESTA if k % 2 else mezcla(CRESTA, CREMA, 0.5), R=2)
    P.forma("cabeza", R([(13, 28), (15, 17), (23, 11), (37, 11), (45, 17), (47, 28), (46, 38), (40, 48), (30, 51), (20, 48), (14, 38)]), CREMA, mat="piel", R=8, suave=True)
    P.forma("ceja", R([(14, 21), (24, 18), (30, 20), (36, 18), (46, 21), (45, 24), (36, 22), (30, 24), (24, 22), (15, 24)]), mezcla(CREMA, (150, 110, 100), 0.25), mat="piel", linea=False)
    for e in (R([(14, 30), (17, 34)]), R([(46, 30), (43, 34)])): P.linea(e, -1)
    for e in R([(22, 25), (38, 25)]): P.bola("cuenca%d" % int(e[0]), e[0], e[1], 4.2, 3.4, (84, 44, 40), mat="piel", linea=False)
    ojos = R([(20, 25), (21, 25), (22, 25), (20, 24), (21, 24), (22, 24), (36, 25), (37, 25), (38, 25), (36, 24), (37, 24), (38, 24)])
    P.ojos(ojos)
    for e in R([(21, 25), (37, 25), (21, 24), (37, 24)]): P.pon(e[0], e[1], (210, 40, 30))
    P.linea(R([(30, 13), (30, 21)]), -1)
    # la mandíbula: pesada, más ancha que la boca, con la barbilla y su sombra debajo
    P.forma("mandibula", R([(15, 38), (45, 38), (46, 45), (39, 53), (30, 55), (21, 53), (14, 45)]), mezcla(CREMA, (150, 110, 100), 0.3), mat="piel", R=6, suave=True)
    P.linea(R([(22, 52), (30, 54), (38, 52)]), -2); P.linea(R([(16, 44), (19, 50)]), -1); P.linea(R([(44, 44), (41, 50)]), -1)
    P.forma("labios", R([(17, 31), (43, 31), (40, 44), (30, 48), (20, 44)]), LABIO, mat="piel", suave=True)
    P.forma("boca", R([(20, 33), (40, 33), (37, 42), (30, 45), (23, 42)]), BOCA, R=2, suave=True, linea=False)
    for x in range(21, 40, 2):
        for e in R([(x, 33), (x, 34)]): P.pon(e[0], e[1], (246, 242, 232))
    for x in (22, 38):
        P.linea(R([(x, 34), (x, 38)]), (246, 242, 232))
    for x in range(25, 36, 2):
        for e in R([(x, 42), (x, 41)]): P.pon(e[0], e[1], (246, 242, 232))
    return P

# ---------------------------------------------------------------- Reinhardt
def reinhardt():
    """Reinhardt Shield, el gigante acorazado, serio y sereno (rehecho con la anatomía del estándar de Adam): erguido, con
    la alabarda vertical a su derecha agarrada a la altura del pecho y el otro brazo caído; torso en V (hombros anchos,
    cintura estrecha), hombreras de láminas superpuestas con ribete de oro; cara larga de mandíbula marcada, pelo cobrizo
    peinado hacia atrás, barba corta y cuadrada, parche en un ojo con su cicatriz y el otro ojo claro, mirada firme."""
    P = Pintor(hexc(OJOS["reinhardt"]))
    ACERO = (78, 80, 92); ACERO_C = (100, 104, 118); ORO = (214, 170, 62); COBRE = (190, 100, 46); PIEL = (218, 168, 132); MADERA = (92, 66, 46); NEGRO = (34, 30, 36)
    # la alabarda vertical, detrás del brazo derecho: la hoja dorada arriba a la derecha
    P.tubo("asta", [(49, 76), (49, 8)], 2.8, MADERA, R=1)
    P.forma("hoja", [(50, 6), (56, 2), (60, 8), (61, 17), (60, 26), (56, 31), (50, 27), (53, 21), (54, 16), (53, 11)], ORO, mat="metal", R=2, suave=True)
    P.linea([(56, 7), (57, 16), (56, 25)], -2); P.linea([(55, 4), (58, 5)], 2)
    P.forma("pica", [(47, 0), (51, 0), (50, 8), (48, 8)], ORO, mat="metal", R=1)
    P.forma("gancho", [(48, 14), (44, 12), (43, 16), (48, 19)], ORO, mat="metal", R=1)
    # el torso en V: hombros anchos, cintura estrecha
    P.forma("peto", [(14, 76), (12, 64), (6, 54), (12, 47), (24, 44), (36, 44), (48, 47), (54, 54), (48, 64), (46, 76)], ACERO, mat="metal", R=4)
    P.linea([(30, 50), (30, 76)], -1)
    P.linea([(20, 54), (30, 58), (40, 54)], ORO); P.linea([(22, 64), (30, 67), (38, 64)], -2)
    P.linea([(19, 52), (23, 49)], 2)
    P.forma("faldar", [(15, 72), (45, 72), (46, 76), (14, 76)], ACERO_C, mat="metal", R=1)
    # el cuello y el gorjal, que apoya en los hombros
    P.tubo("cuello", [(30, 38), (30, 46)], 10, PIEL, mat="piel")
    P.forma("gorjal", [(19, 44), (41, 44), (39, 50), (30, 52), (21, 50)], ORO, mat="metal", R=2)
    P.linea([(22, 47), (30, 49), (38, 47)], -2)
    # las hombreras: tres láminas superpuestas con ribete de oro
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        for k in range(3):
            y0 = 44 + k * 5
            P.forma("lamina%d%d" % (lado, k), [(X(13 - k), y0 + 1), (X(18), y0 - 2), (X(25), y0 - 1), (X(30 - k), y0 + 4), (X(30 - k), y0 + 8), (X(22), y0 + 9), (X(14 - k), y0 + 7)], ACERO_C, mat="metal", R=3, suave=True)
            P.linea([(X(14 - k), y0 + 7), (X(30 - k), y0 + 8)], ORO)
        P.linea([(X(16), 44), (X(22), 43)], 3)
    # el brazo izquierdo, caído junto al cuerpo
    P.tubo("brazo_i", [(4, 60), (3, 70)], [9, 8], ACERO, mat="metal", R=3)
    P.forma("manopla_i", [(0, 70), (7, 70), (8, 76), (0, 76)], ACERO_C, mat="metal", R=2)
    # el brazo derecho: baja de la hombrera, dobla el codo y el puño agarra el asta a la altura del pecho
    P.tubo("brazo_d", [(55, 60), (57, 70)], [9, 8], ACERO, mat="metal", R=3)
    P.tubo("antebrazo_d", [(57, 70), (52, 62)], [8, 7], ACERO, mat="metal", R=3)
    P.forma("manopla_d", [(45, 57), (53, 57), (53, 64), (45, 64)], ACERO_C, mat="metal", R=2)
    for k in range(3): P.linea([(46, 58 + k * 2), (52, 58 + k * 2)], -2)
    # la cabeza: cara larga, mandíbula marcada, pelo hacia atrás, barba corta y cuadrada
    P.forma("pelo_atras", [(20, 30), (19, 18), (23, 11), (30, 9), (37, 11), (41, 18), (40, 30)], COBRE, mat="pelo")
    P.forma("cara", [(21, 18), (30, 15), (39, 18), (40, 26), (40, 33), (37, 39), (30, 41), (23, 39), (20, 33), (20, 26)], PIEL, mat="piel", R=7)
    P.forma("barba", [(20, 31), (23, 34), (27, 35), (33, 35), (37, 34), (40, 31), (40, 37), (37, 42), (30, 44), (23, 42), (20, 37)], COBRE, mat="pelo", R=3)
    for x in (24, 28, 32, 36): P.linea([(x, 38), (x, 42)], -1)
    P.linea([(27, 36), (33, 36)], (110, 52, 34))                                                     # la boca, recta
    P.forma("pelo", [(19, 26), (18, 14), (23, 7), (31, 5), (38, 7), (42, 13), (41, 26), (39, 18), (35, 14), (29, 13), (23, 16), (21, 22)], COBRE, mat="pelo", suave=True)
    for pts in (((24, 9), (22, 16)), ((29, 7), (29, 12)), ((35, 8), (38, 14)), ((32, 6), (35, 11))): P.linea(list(pts), -1)
    P.linea([(26, 8), (31, 7)], 1)
    P.forma("parche", [(22, 23), (27, 23), (27, 27), (23, 27)], NEGRO, R=1)
    P.linea([(20, 20), (22, 23)], NEGRO); P.linea([(27, 24), (40, 19)], NEGRO)
    P.linea([(25, 20), (24, 22)], (164, 104, 90)); P.linea([(25, 28), (26, 32)], (164, 104, 90))      # la cicatriz
    P.linea([(31, 21), (36, 21)], (150, 70, 34))                                                     # la ceja, recta y baja
    P.ojos([(33, 24), (34, 24)]); P.pon(32, 24, -2); P.pon(35, 24, -1); P.linea([(32, 25), (35, 25)], -1)
    P.linea([(30, 23), (30, 30)], 1); P.linea([(31, 24), (31, 30)], -2); P.pon(30, 31, -2); P.pon(29, 31, -1)
    P.linea([(37, 28), (38, 32)], -1); P.linea([(21, 29), (22, 33)], -1)                            # pómulos y mandíbula
    return P

# ---------------------------------------------------------------- Vigilante
def vigilante():
    """El Vigilante (la composición de la imagen del usuario, redibujada con el estándar de Adam): el yelmo cerrado, liso,
    con la rendija en cruz y los agujeros de respiración, y el halo de oro encima; dos pares de alas de metal detrás;
    hombreras redondas con ribete de oro; los brazos cruzados sobre el pecho sujetan la espada en diagonal, con la
    cruz dorada."""
    P = Pintor(hexc(OJOS["vigilante"]))
    ACERO = (150, 154, 166); ACERO_C = (176, 180, 190); ALA = (178, 170, 150); ORO = (214, 176, 76); CUERO = (96, 70, 50)
    # las alas: dos pares de láminas a cada lado
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        # cada ala es un abanico de plumas de metal que nacen detrás del hombro; las de fuera, más oscuras y largas
        for k, (ang, largo) in enumerate(((-0.42, 44), (-0.25, 46), (-0.08, 44), (0.1, 38), (0.28, 30))):
            bx, by = X(14), 50
            tx, ty = bx + lado * math.sin(-ang) * largo * 0.55 + lado * 8, by - math.cos(ang) * largo
            nx, ny = (ty - by), -(tx - bx); n = math.hypot(nx, ny) or 1; nx, ny = nx / n * 2.6, ny / n * 2.6
            col = mezcla(ALA, (60, 50, 60), 0.28 - k * 0.06)
            P.forma("pluma%d%d" % (lado, k), [(bx + nx, by + ny), (tx + nx * 0.8, ty + ny * 0.8 + 3), (tx, ty), (tx - nx * 0.8, ty - ny * 0.8 + 3), (bx - nx, by - ny)], col, mat="metal", R=2)
            P.linea([((bx + tx) / 2, (by + ty) / 2 + 2), (tx, ty + 2)], ORO if k % 2 else 1)
    # el halo
    HALO = [(120, 90, 30), (170, 130, 50), (214, 176, 76), (240, 210, 110), (255, 236, 160), (255, 250, 220)]
    for k in range(14):
        a = 2 * math.pi * k / 14
        P.bola("halo%d" % k, 30 + math.cos(a) * 11, 5 + math.sin(a) * 3, 0.7, 0.7, ORO, mat="brillo", linea=False, rampa_=HALO)
    # el torso y el gorjal
    P.forma("peto", [(10, 76), (8, 60), (12, 50), (24, 46), (36, 46), (48, 50), (52, 60), (50, 76)], ACERO, mat="metal", R=4)
    P.linea([(30, 52), (30, 64)], -1); P.linea([(18, 54), (22, 50)], 2)
    P.forma("gorjal", [(20, 42), (40, 42), (40, 49), (30, 52), (20, 49)], ACERO_C, mat="metal", R=2)
    P.linea([(21, 49), (30, 52), (39, 49)], ORO)
    # el yelmo cerrado
    P.forma("yelmo", [(21, 43), (20, 20), (22, 13), (30, 10), (38, 13), (40, 20), (39, 43)], ACERO_C, mat="metal", R=4)
    P.linea([(30, 11), (30, 43)], 1); P.linea([(23, 15), (22, 24)], 3)
    P.forma("rendija", [(22, 24), (38, 24), (38, 26), (22, 26)], (24, 22, 30), R=1, linea=False)
    P.forma("rendija_v", [(29, 26), (31, 26), (31, 32), (29, 32)], (24, 22, 30), R=1, linea=False)
    P.ojos([(25, 25), (26, 25), (34, 25), (35, 25)])
    for y in (33, 36, 39):
        for x in (24, 26, 34, 36): P.pon(x, y, -3)
    P.linea([(21, 43), (39, 43)], ORO)
    # las hombreras
    for lado, x in ((-1, 12), (1, 48)):
        P.bola("hombrera%d" % lado, x, 52, 10, 8, ACERO_C, mat="metal", R=4)
        P.linea([(x - 9, 56), (x - 7, 48), (x, 44), (x + 7, 48), (x + 9, 56)], ORO)
        P.linea([(x - 5, 49), (x - 2, 47)], 3)
    # los brazos cruzados y la espada en diagonal
    P.tubo("brazo_i", [(8, 58), (8, 68)], [10, 9], ACERO, mat="metal", R=3)
    P.tubo("brazo_d", [(52, 58), (52, 68)], [10, 9], ACERO, mat="metal", R=3)
    P.tubo("hoja", [(16, 76), (58, 30)], 2.6, (206, 212, 222), mat="metal", R=1)
    P.linea([(17, 75), (57, 31)], 2)
    P.tubo("antebrazo_d", [(52, 68), (32, 70)], [9, 8], ACERO, mat="metal", R=3)
    P.tubo("cruz", [(18, 60), (30, 72)], 2.4, ORO, mat="metal", R=1)
    P.tubo("antebrazo_i", [(8, 68), (28, 70)], [9, 8], ACERO, mat="metal", R=3)
    P.forma("manopla_i", [(24, 66), (32, 66), (32, 73), (24, 73)], ACERO_C, mat="metal", R=2)
    for k in range(3): P.linea([(25, 67 + k * 2), (31, 67 + k * 2)], -2)
    return P

# ---------------------------------------------------------------- Ebonrabia
def ebonrabia():
    """Ebonrabia, de la sangre del Behemoth (la composición de okran_retratos, redibujada con volumen): hombros enormes y
    alzados con la cabeza hundida entre ellos, los brazos de músculo que bajan a los puños apoyados en el suelo, pelo gris
    oscuro con rayas negras que siguen la forma de cada músculo, el pecho de piel malva con sus pliegues; cara de simio
    con la frente pesada, nariz chata, ojos rojos y colmillos de abajo; cuernos estriados hacia los lados y la melena
    rubia en púas detrás."""
    P = Pintor((255, 58, 42))
    PELO = (84, 84, 94); RAYA = (26, 24, 30); PIELM = (140, 112, 130); CARA = (86, 80, 92); RUBIO = (226, 204, 146); CUERNO = (136, 138, 108)
    for k in range(13):
        a = math.radians(-172 + k * 13.5); l = 17 + (k % 3) * 4
        P.tubo("pua%d" % k, [(30 + math.cos(a) * 5, 22 + math.sin(a) * 4), (30 + math.cos(a) * l, 21 + math.sin(a) * l * 0.85)], [4.2, 1.4], RUBIO if k % 2 else mezcla(RUBIO, (170, 140, 80), 0.4), mat="pelo")
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        P.tubo("cuerno%d" % lado, [(X(7), 19), (X(15), 13), (X(23), 12), (X(28), 16), (X(29), 22)], [5.4, 4.6, 3.6, 2.6, 1.6], CUERNO, mat="metal", R=2)
        for t in range(4): P.linea([(X(11 + t * 4), 12 + (1 if t > 2 else 0)), (X(12 + t * 4), 16 + (1 if t > 2 else 0))], -2)
    # los brazos: del hombro alzado bajan al puño apoyado
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        P.tubo("brazo%d" % lado, [(X(20), 46), (X(24), 58), (X(22), 69)], [15, 13, 12], PELO)
        P.linea([(X(27), 52), (X(28), 60)], RAYA); P.linea([(X(16), 58), (X(18), 64)], RAYA)
        P.linea([(X(29), 48), (X(30), 58)], 2)
        P.forma("puno%d" % lado, [(X(14), 67), (X(28), 66), (X(30), 72), (X(28), 76), (X(15), 76), (X(13), 71)], PIELM, mat="piel", suave=True)
        for k in range(4): P.linea([(X(16 + k * 3), 69), (X(16 + k * 3), 71)], -2)
    P.forma("pecho", [(19, 46), (30, 43), (41, 46), (43, 58), (39, 76), (21, 76), (17, 58)], PIELM, mat="piel", R=6)
    for (y, a) in ((53, 9), (60, 8), (66, 7), (71, 6)): P.linea([(30 - a, y), (30, y + 2), (30 + a, y)], -1)
    P.linea([(30, 46), (30, 74)], -1); P.linea([(20, 49), (24, 47)], 1)
    # los hombros alzados, por delante de los brazos y por encima de la barbilla, con las rayas que siguen la forma
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        P.forma("hombro%d" % lado, [(X(9), 44), (X(13), 32), (X(22), 28), (X(29), 33), (X(30), 44), (X(27), 54), (X(18), 56), (X(10), 52)], PELO, suave=True)
        for k, (a, b) in enumerate((((X(15), 33), (X(19), 40)), ((X(21), 31), (X(25), 40)), ((X(26), 37), (X(27), 46)), ((X(12), 44), (X(17), 50)))):
            P.linea([a, ((a[0] + b[0]) / 2 + lado, (a[1] + b[1]) / 2), b], RAYA)
        P.linea([(X(14), 33), (X(21), 29)], 2)
    # la cara de simio, hundida entre los hombros
    P.forma("cara", [(22, 19), (30, 17), (38, 19), (41, 27), (40, 36), (36, 44), (30, 46), (24, 44), (20, 36), (19, 27)], CARA, mat="piel", R=7, suave=True)
    P.forma("frente", [(19, 23), (30, 21), (41, 23), (40, 27), (30, 25), (20, 27)], mezcla(CARA, (0, 0, 0), 0.35), mat="piel", R=2)
    P.ojos([(24, 27), (25, 27), (34, 27), (35, 27)]); P.pon(23, 28, (90, 20, 20)); P.pon(36, 28, (90, 20, 20))
    P.forma("hocico", [(25, 30), (35, 30), (37, 37), (30, 39), (23, 37)], mezcla(CARA, (170, 150, 160), 0.3), mat="piel", R=4)
    for x in (27, 28, 32, 33): P.pon(x, 34, (24, 16, 20))
    P.forma("boca", [(23, 39), (37, 39), (35, 44), (25, 44)], (58, 22, 30), R=2)
    for x in (24, 35): P.tubo("colmillo%d" % x, [(x, 43), (x, 39)], [1.8, 1.0], (232, 226, 206), R=1)
    for x in range(27, 34, 2): P.pon(x, 39, (232, 226, 206))
    return P

# ---------------------------------------------------------------- Rykerd, primer plano
def rykerd_cerca():
    """Rykerd, el Imperdonable, de perfil y en la oscuridad (referencia del usuario: cabeza de lado, casi toda en sombra):
    la cabeza grande en diagonal, el hocico hacia abajo a la derecha; solo la luz de borde dibuja la frente, el hocico y
    la quijada; el ojo amarillo de pupila roja encendido; la boca abierta con los labios morados y los dientes; la cresta
    de placas rojas y las hebras de pelo pálido se pierden en la sombra."""
    P = Pintor(hexc(OJOS["rykerd"]))
    # rampas oscuras: casi todo cae en sombra y solo el filo que da a la luz se aclara
    PIEL = [(14, 11, 16), (26, 21, 28), (44, 38, 46), (72, 64, 70), (150, 138, 132), (226, 216, 200)]
    PELO = [(12, 10, 14), (22, 18, 24), (36, 32, 40), (58, 52, 60), (124, 116, 116), (196, 188, 176)]
    CRESTA = [(24, 8, 10), (46, 14, 14), (78, 24, 22), (120, 36, 30), (176, 64, 48), (220, 110, 80)]
    LABIO = [(24, 10, 26), (44, 20, 50), (70, 36, 82), (104, 58, 122), (150, 96, 170), (196, 150, 210)]
    BOCA = (16, 6, 16); DIENTE = [(60, 56, 52), (96, 90, 84), (140, 132, 120), (196, 188, 170), (236, 230, 214), (252, 250, 240)]
    for k in range(6):                                             # la cresta, detrás de la nuca
        a = math.radians(160 + k * 22)
        b = (16 + math.cos(a) * 6, 22 + math.sin(a) * 6); t = (16 + math.cos(a) * 20, 22 + math.sin(a) * 18)
        n = (-math.sin(a) * 3.5, math.cos(a) * 3.5)
        P.forma("cresta%d" % k, [(b[0] - n[0], b[1] - n[1]), t, (b[0] + n[0], b[1] + n[1])], CRESTA[3], R=2, rampa_=CRESTA)
    P.forma("melena", [(0, 30), (6, 18), (14, 12), (12, 30), (16, 46), (10, 62), (0, 70)], PELO[3], mat="pelo", R=4, rampa_=PELO)
    for (a, b) in (((4, 24), (0, 40)), ((8, 30), (3, 52)), ((12, 38), (6, 62)), ((14, 18), (6, 30))): P.linea([a, b], 1)
    # la quijada de abajo, abierta, por detrás de la cabeza
    P.forma("quijada", [(12, 56), (26, 64), (40, 70), (44, 74), (36, 76), (20, 76), (12, 68)], PIEL[3], mat="piel", R=5, rampa_=PIEL)
    P.forma("boca", [(16, 48), (34, 50), (54, 52), (40, 68), (26, 62), (16, 58)], BOCA, R=2, linea=False)
    P.forma("lengua", [(18, 58), (28, 60), (36, 64), (30, 66), (20, 62)], LABIO[2], mat="piel", R=2, rampa_=LABIO, linea=False)
    P.forma("labio_b", [(14, 58), (26, 63), (40, 69), (41, 72), (26, 66), (14, 62)], LABIO[3], mat="piel", R=1, rampa_=LABIO, linea=False)
    # la cabeza: frente alta, el ojo, el hocico largo que baja a la derecha
    P.forma("cabeza", [(10, 34), (12, 20), (22, 11), (34, 12), (44, 20), (52, 32), (58, 44), (57, 50), (50, 52), (34, 50), (20, 48), (12, 44)],
            PIEL[3], mat="piel", R=8, suave=True, rampa_=PIEL)
    P.forma("labio_a", [(18, 47), (34, 49), (52, 51), (52, 53), (34, 52), (18, 50)], LABIO[3], mat="piel", R=1, rampa_=LABIO, linea=False)
    for (a, b) in (((16, 16), (24, 12)), ((26, 12), (38, 16)), ((40, 20), (50, 32)), ((50, 34), (56, 44))): P.linea([a, b], 2)    # la luz que corre por el filo
    for (a, b) in (((22, 20), (30, 24)), ((36, 30), (46, 38)), ((14, 38), (22, 42))): P.linea([a, b], -1)
    P.bola("cuenca", 30, 26, 4.2, 3.4, (10, 8, 12), R=1, linea=False)
    for (x, y) in ((28, 25), (29, 25), (30, 25), (31, 25), (32, 26), (28, 27), (32, 27), (29, 28), (30, 28), (31, 28)): P.pon(x, y, (200, 150, 40))
    P.ojos([(29, 26), (30, 26), (31, 26), (29, 27), (31, 27)]); P.pon(30, 27, (210, 30, 24))
    P.pon(56, 46, (8, 6, 10)); P.pon(55, 46, (8, 6, 10))                                    # la nariz
    import random
    rnd = random.Random(3)
    for k, x in enumerate(range(21, 52, 3)):                       # dientes de arriba: pocos, largos y finos
        y0 = 50 + (x - 21) * 0.07
        largo = 8 if x in (24, 45) else (3, 5, 4, 3)[k % 4]
        P.tubo("diente_a%d" % x, [(x, y0), (x + (1 if k % 3 == 0 else 0), y0 + largo)], [1.8, 0.6], DIENTE[3], R=1, linea=False, rampa_=DIENTE)
    for k, x in enumerate(range(18, 42, 3)):                       # dientes de abajo, sobre el labio
        y0 = 60 + (x - 18) * 0.42
        largo = 7 if x in (21, 36) else (2, 4, 3)[k % 3]
        P.tubo("diente_b%d" % x, [(x, y0), (x - (1 if k % 2 else 0), y0 - largo)], [1.8, 0.6], DIENTE[3], R=1, linea=False, rampa_=DIENTE)
    return P

# ---------------------------------------------------------------- Zaphar
def zaphar():
    """Zaphar, el Devorador: un tirano de la colmena. Cráneo alargado de hueso con la cresta que sube hacia atrás, carne
    morada entre las placas, tres ojos por lado, fauces con colmillos y mandíbulas, y dos guadañas arqueadas: la izquierda
    alzada por detrás, la derecha cruzando por delante."""
    P = Pintor(hexc("#fff0a0"))
    HUESO = (176, 166, 138); CARNE = (110, 56, 98); OSC = (54, 26, 50); FAUCES = (40, 14, 30); COLMILLO = (236, 226, 198)
    P.tubo("brazo_i", [(12, 62), (6, 46)], [8, 6], HUESO, mat="metal", R=3)
    P.forma("guadana_i", [(5, 48), (1, 34), (2, 18), (8, 6), (18, 1), (12, 9), (8, 19), (8, 33), (9, 45)], HUESO, mat="metal", R=2, suave=True)
    for y in range(14, 44, 5): P.linea([(8, y), (10, y - 1)], -2)
    P.forma("carne", [(2, 76), (4, 60), (14, 52), (30, 50), (46, 52), (56, 60), (58, 76)], CARNE, mat="piel", R=6)
    for nombre, pts in (("placa1", [(6, 64), (16, 54), (26, 56), (24, 66), (10, 70)]), ("placa2", [(54, 64), (44, 54), (34, 56), (36, 66), (50, 70)]),
                        ("placa3", [(22, 56), (30, 50), (38, 56), (37, 66), (30, 70), (23, 66)]), ("placa4", [(24, 70), (30, 68), (36, 70), (35, 76), (25, 76)])):
        P.forma(nombre, pts, HUESO, mat="metal", R=3)
    for (x, y, dx) in ((10, 56, -3), (14, 53, -2), (50, 56, 3), (46, 53, 2)): P.tubo("pua%d" % x, [(x, y), (x + dx, y - 6)], [2.4, 1], HUESO, R=1)
    for (a, b) in (((24, 20), (20, 3)), ((30, 18), (30, 0)), ((36, 20), (40, 3))):
        P.tubo("cresta%d" % a[0], [a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1), b], [5, 3, 1.2], HUESO, mat="metal", R=2)
    P.forma("craneo", [(30, 15), (40, 18), (45, 27), (42, 37), (36, 46), (30, 50), (24, 46), (18, 37), (15, 27), (20, 18)], HUESO, mat="metal", R=6, suave=True)
    P.linea([(30, 17), (30, 33)], CARNE); P.linea([(31, 18), (31, 30)], OSC)                 # la junta de carne en el cráneo
    P.linea([(22, 21), (26, 25), (28, 34)], CARNE); P.linea([(38, 21), (34, 25), (32, 34)], CARNE)
    P.linea([(21, 20), (18, 28)], 2)
    for (x, y) in ((20, 26), (22, 29), (24, 32), (40, 26), (38, 29), (36, 32)):
        P.bola("cuenca%d%d" % (x, y), x, y, 1.6, 1.2, OSC, R=1, linea=False)
    P.ojos([(20, 26), (22, 29), (24, 32), (40, 26), (38, 29), (36, 32)])
    P.forma("fauces", [(23, 37), (30, 35), (37, 37), (36, 44), (30, 48), (24, 44)], FAUCES, R=2)
    for (x, l) in ((26, 5), (28, 3), (32, 3), (34, 5)): P.tubo("colmillo_a%d" % x, [(x, 36), (x, 36 + l)], [1.6, 0.8], COLMILLO, R=1, linea=False)
    for (x, l) in ((27, 3), (33, 3), (30, 2)): P.tubo("colmillo_b%d" % x, [(x, 47), (x, 47 - l)], [1.6, 0.8], COLMILLO, R=1, linea=False)
    for lado in (-1, 1):
        P.tubo("mandibula%d" % lado, [(30 + lado * 7, 42), (30 + lado * 11, 46), (30 + lado * 14, 52), (30 + lado * 17, 55)], [3, 2.6, 2, 1.2], HUESO, mat="metal", R=1)
    P.tubo("brazo_d", [(50, 60), (56, 52)], [8, 6], HUESO, mat="metal", R=3)
    P.forma("guadana_d", [(56, 54), (54, 62), (46, 68), (32, 72), (20, 72), (30, 68), (42, 63), (50, 56)], HUESO, mat="metal", R=2, suave=True)
    for x in range(26, 50, 5): P.linea([(x, 70 - (x - 26) * 0.3), (x + 1, 72 - (x - 26) * 0.3)], -2)
    return P

# ---------------------------------------------------------------- Wyvern podrido (retrato de la tropa de Osses)
def wyvern_podrido():
    """Wyvern podrido (Osses), con la pose del retrato original: el jinete de frente y grande en el centro, encapuchado,
    con la calavera dentro de la capucha raída y los ojos rojos; los brazos cruzados sobre el pecho sujetan la hoz en
    diagonal; detrás, las dos alas de membrana rota del wyvern suben a los lados y lo enmarcan; y la cabeza podrida del
    wyvern asoma junto a su hombro, con la quijada abierta y el ojo rojo."""
    P = Pintor((255, 90, 58))
    PODRIDO = (104, 120, 98); MEMBRANA = (78, 70, 70); HUESO = (204, 194, 160); CAPA = (46, 42, 50); MANGA = (64, 58, 70); FORRO = (22, 18, 24)
    OXIDO = (118, 76, 46); ACERO = (176, 180, 186); CRANEO = (214, 204, 176)
    # las alas, detrás, a los dos lados: altas y estrechas, rematadas en punta, con la membrana rota entre los dedos
    for lado in (-1, 1):
        X = lambda x: 30 + lado * (x - 30)
        P.forma("ala%d" % lado, [(X(2), 58), (X(0), 32), (X(2), 12), (X(6), 0), (X(10), 8), (X(14), 24), (X(17), 42), (X(13), 58)], MEMBRANA, R=3)
        P.tubo("hueso_ala%d" % lado, [(X(15), 46), (X(11), 22), (X(6), 1)], [2.6, 2, 1.2], HUESO, R=1)
        for (a, b) in (((11, 22), (1, 34)), ((13, 34), (2, 52))): P.tubo("dedo%d%d" % (lado, a[1]), [(X(a[0]), a[1]), (X(b[0]), b[1])], [1.6, 1], HUESO, R=1)
        for (x, y) in ((5, 20), (6, 42), (9, 30)): P.bola("agujero%d%d" % (lado, y), X(x), y, 1.2, 1.6, (22, 26, 24), R=1, linea=False)
    # el wyvern, detrás del jinete: el cuello sube por detrás del hombro derecho y la cabeza, grande y de perfil, asoma a su lado
    P.tubo("cuello_w", [(52, 76), (53, 62), (48, 52), (42, 44)], [16, 14, 12, 10], PODRIDO, mat="piel", R=5)
    for y in (56, 62, 68): P.linea([(46, y), (58, y + 1)], HUESO)
    # el jinete: capa sobre los hombros, la capucha raída con la calavera
    P.forma("capa", [(5, 76), (7, 56), (15, 47), (30, 45), (44, 47), (50, 56), (52, 76)], CAPA, R=6)
    for (a, b) in (((14, 54), (12, 76)), ((44, 54), (46, 76)), ((30, 66), (30, 76))): P.linea([a, b], -1)
    P.forma("capucha", [(14, 44), (14, 26), (18, 13), (28, 6), (38, 13), (42, 26), (42, 44), (28, 49)], CAPA, R=5, suave=True)
    for (x, y) in ((14, 38), (15, 44), (42, 40), (41, 45)): P.pon(x, y, FORRO)
    P.forma("hueco", [(19, 24), (28, 15), (37, 24), (38, 36), (34, 44), (22, 44), (18, 36)], FORRO, R=2, linea=False)
    P.forma("calavera", [(21, 26), (28, 20), (35, 26), (35, 34), (32, 40), (24, 40), (21, 34)], CRANEO, mat="piel", R=4, linea=False)
    for cx in (25, 31): P.bola("orbita%d" % cx, cx, 29, 2.2, 1.8, (16, 10, 14), R=1, linea=False)
    P.ojos([(25, 29), (31, 29)])
    P.pon(28, 32, (40, 30, 34)); P.pon(28, 33, (40, 30, 34))
    P.linea([(23, 36), (33, 36)], -2)
    for x in range(24, 33, 2): P.pon(x, 37, (60, 50, 52))
    # la cabeza del wyvern, delante: encima del hombro derecho, le tapa un costado de la cara (como en el retrato original)
    P.forma("cuerno_w", [(37, 28), (29, 14), (39, 25)], HUESO, R=1)
    P.forma("cuerno_w2", [(43, 26), (43, 12), (46, 25)], HUESO, R=1)
    P.forma("cabeza_w", [(33, 34), (41, 25), (51, 26), (55, 32), (55, 39), (49, 42), (39, 43), (33, 40)], PODRIDO, mat="piel", R=5)
    P.forma("hueso_hocico", [(48, 28), (54, 31), (55, 37), (50, 34)], HUESO, R=1, linea=False)
    P.forma("quijada_w", [(35, 46), (48, 46), (55, 51), (46, 55), (37, 51)], mezcla(PODRIDO, (50, 60, 48), 0.4), mat="piel", R=3)
    P.linea([(38, 50), (52, 51)], HUESO)
    for k, x in enumerate((38, 41, 44, 47, 50, 53)): P.tubo("diente_w%d" % x, [(x, 42), (x, 45 + (1 if k % 2 else 0))], [1.6, 0.6], HUESO, R=1, linea=False)
    for x in (40, 44, 48, 52): P.tubo("diente_wb%d" % x, [(x, 49), (x, 46)], [1.6, 0.6], HUESO, R=1, linea=False)
    P.bola("cuenca_w", 43, 31, 2.4, 1.8, (22, 18, 20), R=1, linea=False)
    P.ojos([(43, 31), (44, 31)])
    # la hoz: el asta en vertical, a su izquierda; la hoja se curva por encima de la capucha
    P.tubo("hoz_asta", [(9, 76), (10, 3)], 2.8, OXIDO, R=1)
    P.forma("hoz", [(9, 2), (18, 0), (30, 2), (38, 8), (30, 6), (18, 5), (10, 6)], ACERO, mat="metal", R=1)
    P.linea([(14, 2), (30, 3)], 2)
    # el brazo derecho cruza el pecho y la mano de hueso, grande, agarra el asta; el izquierdo queda bajo la capa
    P.tubo("manga", [(42, 52), (30, 60), (18, 58)], [10, 10, 11], MANGA, R=3)
    P.forma("puno", [(16, 53), (21, 53), (22, 63), (16, 63)], FORRO, R=1, linea=False)
    P.forma("mano", [(6, 53), (13, 52), (16, 55), (16, 62), (12, 64), (6, 62)], CRANEO, R=2)
    for y in (55, 57, 59, 61): P.linea([(7, y), (15, y)], -2)
    P.tubo("pulgar", [(13, 54), (12, 49)], [2.4, 1.6], CRANEO, R=1)
    P.linea([(8, 53), (14, 52)], 1)
    return P

RUTAS = {"rykerd": os.path.join("heroes", "rykerd.png"), "zaphar": os.path.join("heroes", "zaphar.png"),
         "osses_wyvern": os.path.join("trono-de-ceniza", "jinete_alado.png")}
EXTRA = [("rykerd", rykerd_cerca), ("zaphar", zaphar), ("osses_wyvern", wyvern_podrido)]

# Aldenvar (umbral) y Brasalba (brasa) salen de la propuesta del usuario (retoques-heroes/desde_propuesta.py): ya no se generan aquí
# el Vigilante es la imagen del usuario del 1-ene-2027 (vigilante_desde_imagen.py): ya no se genera aquí
TROPAS = [("engranaje", engranaje), ("humores", humores), ("reinhardt", reinhardt), ("ebonrabia", ebonrabia)]

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    for clave, f in TROPAS + EXTRA:
        if pedidos and clave not in pedidos: continue
        P = f(); im = P.imagen()
        for g in getattr(P, "despues", []): g(im)
        ruta = os.path.join(DEST, RUTAS.get(clave, os.path.join("heroes", clave + ".png"))); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        im.save(ruta); print("ok", clave)
