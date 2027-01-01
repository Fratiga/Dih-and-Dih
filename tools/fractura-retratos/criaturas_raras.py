"""Retratos de las tres criaturas raras (Wyvern, Graug, Caragor), 60 x 76, con volumen_px.Pintor y el acabado de las
criaturas sin bando (lobo, oso, araña, sierpe: el animal a sangre, oscuro, con los ojos que brillan).
Uso: python criaturas_raras.py [clave ...]   (escribe en assets/fractura/retratos/criaturas/<clave>.png, o en DEST_RETRATOS)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from volumen_px import Pintor, mezcla
from retrato_px import hexc

AQUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.environ.get("DEST_RETRATOS", os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos"))
OJOS = {"wyvern": "#ffc850", "graug": "#ff9640", "caragor": "#ffd050", "errante": "#ffb03a", "aparecido": "#9af2c8", "guardian": "#e8d27a"}

def wyvern():
    """Wyvern: la cabeza de un dragón menor de escamas rojas, de tres cuartos mirando a la derecha, con los cuernos hacia
    atrás, la cresta de púas por la nuca y las fauces entreabiertas con el fuego encendido dentro; detrás, el ala de
    membrana granate con sus huesos, y el cuello largo que baja hasta abajo."""
    P = Pintor(hexc(OJOS["wyvern"]))
    ROJO = (178, 52, 40); ROJO_O = (120, 32, 28); GRANATE = (96, 26, 30); VIENTRE = (214, 150, 100); HUESO = (222, 206, 170)
    # el ala detrás
    P.forma("ala", [(0, 30), (6, 10), (14, 2), (20, 14), (24, 8), (30, 22), (26, 40), (14, 50), (4, 58), (0, 58)], GRANATE, R=3)
    for pts in (((6, 10), (16, 44)), ((14, 2), (20, 40)), ((24, 8), (24, 36))): P.linea(list(pts), 2)
    P.tubo("hueso_ala", [(30, 30), (20, 14), (14, 2)], [4, 3, 2], ROJO_O, R=2)
    # el cuello largo
    P.tubo("cuello", [(28, 76), (30, 58), (34, 44), (38, 36)], [22, 18, 15, 13], ROJO, R=6)
    P.forma("vientre", [(24, 76), (26, 60), (32, 46), (36, 47), (32, 62), (32, 76)], VIENTRE, R=3)
    for y in (52, 58, 64, 70): P.linea([(25, y), (32, y - 1)], -1)
    # la cresta de púas por la nuca y el cuello
    for (x, y, l) in ((26, 48, 6), (27, 40, 6), (30, 32, 6), (34, 24, 5)):
        P.forma("pua%d" % y, [(x, y), (x - l, y - 2), (x + 1, y - 4)], ROJO_O, R=1)
    # la cabeza: cráneo, hocico largo, mandíbula abierta
    P.forma("craneo", [(30, 26), (36, 18), (46, 18), (52, 24), (50, 32), (40, 34), (32, 32)], ROJO, R=6, suave=True)
    P.forma("hocico", [(44, 22), (58, 26), (60, 30), (52, 33), (44, 32)], ROJO, R=4, suave=True)
    P.forma("mandibula", [(40, 34), (52, 36), (58, 40), (50, 42), (38, 40)], ROJO_O, R=3, suave=True)
    FUEGO = [(150, 40, 20), (210, 90, 30), (244, 160, 50), (255, 210, 90), (255, 236, 150), (255, 252, 220)]
    P.forma("fuego", [(44, 33), (57, 35), (52, 38), (44, 37)], (255, 200, 80), mat="brillo", rampa_=FUEGO, linea=False)
    for x in (47, 50, 53): P.forma("diente%d" % x, [(x, 32), (x + 1, 32), (x + 0.5, 34)], HUESO, R=1, linea=False)
    for x in (46, 49, 52): P.forma("diente_b%d" % x, [(x, 39), (x + 1, 39), (x + 0.5, 37)], HUESO, R=1, linea=False)
    # los cuernos, hacia atrás
    P.tubo("cuerno1", [(36, 20), (28, 14), (22, 12)], [5, 3, 1.6], HUESO, R=2)
    P.tubo("cuerno2", [(40, 19), (36, 11), (30, 6)], [4, 3, 1.4], HUESO, R=2)
    P.linea([(34, 24), (44, 22)], -2)                                          # la ceja de escamas
    P.ojos([(41, 25), (42, 25)]); P.pon(40, 25, -3); P.pon(43, 25, -2)
    P.pon(57, 27, -3)                                                          # la narina
    for (x, y) in ((34, 28), (38, 30), (46, 27), (50, 29)): P.pon(x, y, -1)
    return P

def graug():
    """Graug: un coloso de piel de piedra gris, de frente y encorvado: los hombros se alzan por encima de la cabeza, que
    queda hundida entre ellos; la frente es un saliente de roca que tapa los ojos hundidos (que brillan naranja), la
    mandíbula sale hacia delante con dos colmillos que suben por fuera del labio. Placas de roca rotas y musgo en los
    hombros; los brazos, como columnas, bajan a los lados y se salen del retrato."""
    P = Pintor(hexc(OJOS["graug"]))
    PIEDRA = (124, 118, 108); PIEDRA_O = (86, 82, 76); ROCA = (148, 140, 126); MUSGO = (84, 100, 58); HUESO = (220, 206, 172)
    # los brazos, columnas a los lados (detrás de los hombros)
    P.tubo("brazo_i", [(9, 26), (5, 52), (7, 80)], [17, 15, 15], PIEDRA, R=6)
    P.tubo("brazo_d", [(51, 26), (55, 52), (53, 80)], [17, 15, 15], PIEDRA, R=6)
    for (x0, x1) in ((2, 9), (51, 58)):
        for y in (44, 58, 70): P.linea([(x0, y), (x1, y + 2)], -2)
    # el torso: el pecho y la joroba de los hombros, más alta que la cabeza
    P.forma("torso", [(15, 76), (13, 40), (12, 26), (18, 16), (26, 22), (34, 22), (42, 16), (48, 26), (47, 40), (45, 76)], PIEDRA, R=7)
    for pts in (((16, 44), (22, 56), (20, 66)), ((44, 46), (38, 58)), ((30, 56), (31, 76)), ((24, 70), (30, 66))): P.linea(list(pts), -2)
    # las placas rotas de los hombros, con musgo
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        P.forma("placa%d" % lado, [(X(10), 24), (X(13), 14), (X(20), 10), (X(26), 14), (X(24), 22), (X(16), 26)], ROCA, R=3)
        P.forma("placa2%d" % lado, [(X(18), 26), (X(26), 22), (X(28), 32), (X(20), 34)], ROCA, R=2)
        P.forma("musgo%d" % lado, [(X(14), 14), (X(20), 11), (X(24), 13), (X(18), 17)], MUSGO, R=2)
        P.linea([(X(16), 18), (X(21), 22)], -2)
    # la cabeza hundida, adelantada
    P.forma("cabeza", [(19, 42), (20, 30), (25, 25), (35, 25), (40, 30), (41, 42), (36, 48), (24, 48)], PIEDRA, R=6, suave=True)
    P.forma("frente", [(18, 31), (22, 25), (38, 25), (42, 31), (38, 34), (22, 34)], ROCA, R=3)
    P.forma("cuencas", [(22, 34), (38, 34), (37, 37), (23, 37)], (34, 30, 28), R=1, linea=False)
    P.ojos([(25, 35), (26, 35), (34, 35), (35, 35)])
    P.linea([(30, 36), (30, 39)], -2); P.pon(29, 40, -3); P.pon(31, 40, -3)
    P.forma("mandibula", [(19, 40), (41, 40), (42, 47), (30, 50), (18, 47)], PIEDRA_O, R=3)
    P.linea([(22, 43), (38, 43)], (36, 30, 28))
    P.tubo("colmillo_i", [(23, 46), (22, 38)], [3, 1.6], HUESO, R=1); P.tubo("colmillo_d", [(37, 46), (38, 38)], [3, 1.6], HUESO, R=1)
    for (x, y) in ((24, 27), (35, 26), (29, 29)): P.pon(x, y, -2)
    return P

def caragor():
    """Caragor: la cabeza de un depredador de la jauría, de frente: el cráneo ancho que se estrecha hacia el hocico, la
    frente surcada de rayas oscuras y fruncida sobre los ojos amarillos rasgados, las orejas puntiagudas echadas atrás;
    una gorguera de pelo hirsuto alrededor de la cabeza y por el cuello; las fauces abiertas de arriba abajo con los
    colmillos largos."""
    P = Pintor(hexc(OJOS["caragor"]))
    PELO = (154, 88, 56); PELO_O = (104, 58, 38); CRIN = (66, 42, 32); HOCICO = (128, 80, 58); HUESO = (234, 224, 198); BOCA = (86, 26, 28)
    # el cuello y la gorguera de pelo hirsuto
    P.forma("cuello", [(4, 76), (6, 54), (14, 44), (46, 44), (54, 54), (56, 76)], PELO_O, R=8)
    for x in (12, 20, 40, 48): P.linea([(x, 52), (x - 2, 72)], -2)
    gorg = []
    for k in range(17):
        a = math.pi * (-0.15 + k * 1.3 / 16); r0, r1 = 17, 24 if k % 2 else 20
        gorg += [(30 + math.cos(a) * r1, 30 - math.sin(a) * r1 * 0.95), (30 + math.cos(a + 0.04) * r0, 30 - math.sin(a + 0.04) * r0 * 0.95)]
    P.forma("gorguera", gorg + [(46, 46), (14, 46)], CRIN, R=3)
    # las orejas puntiagudas, echadas atrás
    P.forma("oreja_i", [(16, 18), (6, 6), (10, 20), (14, 24)], PELO_O, R=2); P.forma("oreja_d", [(44, 18), (54, 6), (50, 20), (46, 24)], PELO_O, R=2)
    # la cabeza: ancha arriba, estrecha en el hocico
    P.forma("cabeza", [(14, 28), (17, 18), (30, 14), (43, 18), (46, 28), (42, 38), (36, 46), (24, 46), (18, 38)], PELO, R=7, suave=True)
    for (x, y, l) in ((25, 16, 6), (30, 15, 7), (35, 16, 6)): P.linea([(x, y), (x, y + l)], (96, 50, 32))
    P.forma("hocico", [(22, 34), (38, 34), (37, 42), (30, 45), (23, 42)], HOCICO, R=4, suave=True)
    P.forma("nariz", [(27, 33), (33, 33), (32, 37), (28, 37)], (34, 22, 20), R=2)
    # las fauces abiertas
    P.forma("boca", [(21, 42), (39, 42), (38, 58), (30, 62), (22, 58)], BOCA, R=3, linea=False)
    for (x, l) in ((23, 8), (27, 4), (33, 4), (37, 8)): P.forma("diente%d" % x, [(x - 1.3, 42), (x + 1.3, 42), (x, 42 + l)], HUESO, R=1, linea=False)
    for (x, l) in ((24, 6), (36, 6)): P.forma("diente_b%d" % x, [(x - 1.3, 60), (x + 1.3, 60), (x, 60 - l)], HUESO, R=1, linea=False)
    P.forma("lengua", [(27, 53), (33, 53), (32, 58), (28, 58)], (168, 68, 66), R=2, linea=False)
    P.forma("barbilla", [(22, 58), (38, 58), (35, 64), (25, 64)], PELO_O, R=3)
    # los ojos rasgados y el ceño fruncido
    P.linea([(17, 24), (27, 28)], (40, 22, 18)); P.linea([(43, 24), (33, 28)], (40, 22, 18))
    P.ojos([(22, 28), (23, 28), (24, 29), (37, 28), (38, 28), (36, 29)]); P.pon(21, 28, -3); P.pon(39, 28, -3)
    return P

def errante():
    """Criatura errante: «algo se desprende» de un fragmento inestable de la Fractura y echa a andar. Es un pedazo de
    tierra con forma de bestia: el lomo es un terrón con hierba y raíces colgando, las grietas del cuerpo dejan ver la luz
    violeta de la Fractura, los cuernos son de hueso y alrededor flotan esquirlas del suelo del que salió."""
    P = Pintor(hexc(OJOS["errante"]))
    TIERRA = (104, 82, 62); TIERRA_O = (72, 56, 44); PIEDRA = (112, 106, 98); HIERBA = (78, 92, 54); HUESO = (206, 194, 168)
    LUZ = [(70, 40, 110), (110, 70, 170), (160, 120, 230), (200, 170, 255), (230, 214, 255), (250, 246, 255)]
    # las esquirlas que flotan
    for (x, y, r) in ((6, 20, 2.4), (52, 14, 2), (55, 34, 1.6), (4, 44, 1.8)):
        P.forma("esquirla%d" % x, [(x - r, y), (x, y - r * 1.4), (x + r, y), (x, y + r)], PIEDRA, R=1)
    # el cuerpo: un terrón con hombros de roca
    P.forma("cuerpo", [(2, 76), (3, 54), (10, 42), (22, 36), (40, 36), (52, 42), (58, 56), (58, 76)], TIERRA, R=7)
    P.forma("lomo", [(4, 52), (10, 40), (24, 34), (40, 34), (52, 40), (56, 50), (44, 44), (16, 44)], HIERBA, R=3)
    for x in (8, 14, 46, 52): P.tubo("raiz%d" % x, [(x, 46), (x - 1, 54), (x + 1, 60)], [1.6, 1.2, 1], TIERRA_O, R=1)
    for pts in (((12, 58), (18, 66), (16, 76)), ((44, 56), (40, 66), (44, 76)), ((28, 62), (30, 70))):
        P.tubo("grieta%d" % pts[0][0], list(pts), [2.2, 1.8, 1.4][:len(pts)], (160, 120, 230), mat="brillo", rampa_=LUZ, linea=False)
    P.forma("roca_i", [(6, 56), (14, 52), (18, 60), (10, 64)], PIEDRA, R=2); P.forma("roca_d", [(44, 60), (52, 56), (56, 64), (48, 68)], PIEDRA, R=2)
    # la cabeza de bestia, baja y adelantada
    P.forma("cabeza", [(18, 34), (21, 24), (30, 20), (39, 24), (42, 34), (40, 44), (34, 50), (26, 50), (20, 44)], TIERRA, R=6, suave=True)
    P.forma("hocico", [(23, 38), (37, 38), (36, 46), (30, 49), (24, 46)], TIERRA_O, R=3, suave=True)
    P.linea([(26, 44), (34, 44)], (40, 26, 22)); P.pon(28, 41, -3); P.pon(32, 41, -3)
    P.tubo("grieta_cara", [(30, 22), (29, 28), (31, 33)], [1.6, 1.4, 1.2], (160, 120, 230), mat="brillo", rampa_=LUZ, linea=False)
    P.linea([(21, 29), (27, 31)], (40, 28, 22)); P.linea([(39, 29), (33, 31)], (40, 28, 22))
    P.ojos([(24, 32), (25, 32), (35, 32), (36, 32)])
    # los cuernos de hueso
    P.tubo("cuerno_i", [(22, 24), (14, 18), (12, 10), (16, 6)], [4, 3, 2.2, 1.4], HUESO, R=2)
    P.tubo("cuerno_d", [(38, 24), (46, 18), (48, 10), (44, 6)], [4, 3, 2.2, 1.4], HUESO, R=2)
    return P

def aparecido():
    """Aparecido: un caído que se levanta en el Sueño de los Muertos. El soldado que fue, pálido y gris azulado, con el
    yelmo abollado y partido, la cara hundida en sombra donde solo arden dos ojos fríos, el tabardo hecho jirones y la
    tierra de la tumba en los hombros; abajo, la niebla del suelo del que se ha levantado."""
    P = Pintor(hexc(OJOS["aparecido"]))
    PALIDO = (138, 146, 150); PALIDO_O = (96, 104, 112); YELMO = (110, 114, 120); TELA = (84, 78, 74); TIERRA = (78, 64, 50); NIEBLA = (170, 186, 190)
    P.forma("cuerpo", [(6, 76), (7, 58), (14, 50), (24, 47), (36, 47), (46, 50), (53, 58), (54, 76)], PALIDO_O, R=6)
    P.forma("tabardo", [(16, 76), (17, 54), (24, 50), (36, 50), (43, 54), (44, 76), (40, 70), (36, 76), (30, 69), (24, 76), (20, 70)], TELA, R=3)
    P.forma("tierra_i", [(8, 56), (14, 50), (20, 50), (16, 56)], TIERRA, R=2); P.forma("tierra_d", [(40, 50), (46, 50), (52, 56), (44, 56)], TIERRA, R=2)
    P.tubo("cuello", [(30, 40), (30, 50)], 9, PALIDO, mat="piel")
    # la cabeza: cara hundida en sombra bajo el yelmo partido
    P.forma("cara", [(21, 26), (30, 22), (39, 26), (39, 38), (34, 46), (26, 46), (21, 38)], PALIDO, mat="piel", R=6, suave=True)
    P.forma("sombra_cara", [(22, 28), (38, 28), (37, 38), (30, 42), (23, 38)], (40, 44, 52), R=3, linea=False)
    P.ojos([(25, 32), (26, 32), (33, 32), (34, 32)])
    P.linea([(26, 39), (28, 40), (30, 39), (32, 40), (34, 39)], (24, 26, 30))                       # la boca, sin labios
    P.forma("yelmo", [(17, 28), (19, 18), (26, 13), (34, 13), (41, 18), (43, 28), (38, 26), (22, 26)], YELMO, mat="metal", R=4)
    P.forma("yelmo_ala", [(14, 28), (46, 28), (44, 31), (16, 31)], YELMO, mat="metal", R=2)
    P.linea([(33, 13), (31, 18), (34, 22), (32, 27)], (30, 30, 34))                                  # la raja del yelmo
    P.linea([(22, 20), (25, 22)], -2)
    # la niebla de la tumba, abajo
    for (x, y, rx) in ((10, 72, 9), (28, 74, 11), (48, 71, 10), (38, 76, 8)):
        P.bola("niebla%d" % x, x, y, rx, 3.4, NIEBLA, linea=False, R=2)
    return P

def guardian():
    """Guardián: la criatura que custodia ruinas y fortalezas desde antes de la guerra. Una figura alta y quieta, envuelta
    en una capa hecha jirones del color de la piedra vieja, con una máscara de bronce sin rostro (verdín en las juntas) de
    la que salen unas astas como una corona, y una runa encendida en la frente; sostiene una lanza antigua de pie."""
    P = Pintor(hexc(OJOS["guardian"]))
    CAPA = (92, 96, 82); CAPA_O = (64, 68, 58); BRONCE = (150, 116, 66); VERDIN = (96, 140, 116); ASTA = (176, 164, 140); MADERA = (88, 70, 52)
    LUZ = [(120, 90, 30), (170, 130, 40), (220, 180, 70), (240, 214, 120), (250, 236, 180), (255, 250, 230)]
    # la lanza antigua de pie
    P.tubo("lanza", [(50, 76), (50, 4)], 3, MADERA, R=1)
    P.forma("punta", [(47.5, 10), (50, -2), (52.5, 10), (50, 14)], BRONCE, mat="metal", R=1)
    # la capa en jirones
    P.forma("capa", [(4, 76), (6, 56), (14, 44), (24, 40), (36, 40), (46, 44), (54, 56), (56, 76), (50, 70), (44, 76), (38, 70), (30, 76), (22, 70), (16, 76), (10, 70)], CAPA, R=5)
    for x in (14, 24, 36, 46): P.linea([(x, 50), (x - 1, 70)], -2)
    P.forma("capucha", [(14, 48), (15, 30), (20, 20), (30, 16), (40, 20), (45, 30), (46, 48), (40, 44), (38, 28), (30, 24), (22, 28), (20, 44)], CAPA_O, R=4, suave=True)
    # las astas, como una corona
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        P.tubo("asta%d" % lado, [(X(6), 24), (X(12), 14), (X(14), 4)], [3, 2.4, 1.6], ASTA, R=1)
        P.tubo("asta_r%d" % lado, [(X(10), 17), (X(18), 12)], [2, 1.4], ASTA, R=1)
    # la máscara de bronce sin rostro
    P.forma("mascara", [(22, 26), (30, 22), (38, 26), (39, 38), (35, 46), (25, 46), (21, 38)], BRONCE, mat="metal", R=5, suave=True)
    P.linea([(22, 30), (38, 30)], VERDIN); P.linea([(30, 22), (30, 46)], VERDIN)
    P.forma("ranuras", [(24, 33), (28, 33), (28, 35), (24, 35)], (30, 24, 18), R=1, linea=False); P.forma("ranuras2", [(32, 33), (36, 33), (36, 35), (32, 35)], (30, 24, 18), R=1, linea=False)
    P.ojos([(25, 34), (26, 34), (33, 34), (34, 34)])
    P.bola("runa", 30, 27, 1.8, 1.8, (240, 214, 120), mat="brillo", rampa_=LUZ, linea=False)
    # la mano que agarra la lanza
    P.forma("mano", [(46, 50), (54, 50), (54, 57), (46, 57)], CAPA_O, R=2)
    for k in range(3): P.linea([(47, 52 + k * 2), (53, 52 + k * 2)], -2)
    return P

CRIATURAS = [("wyvern", wyvern), ("graug", graug), ("caragor", caragor), ("errante", errante), ("aparecido", aparecido), ("guardian", guardian)]

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    # desde el 23-dic-2026 el Wyvern y el Caragor del juego salen de la hoja del usuario (bestias_desde_hoja.py y
    # bestias_sombreado.py); aquí solo se generan si se piden con --forzar
    for clave, f in CRIATURAS:
        if clave in ("wyvern", "caragor") and "--forzar" not in sys.argv: continue
        if pedidos and clave not in pedidos: continue
        P = f(); im = P.imagen()
        if clave in ("errante", "aparecido", "guardian"):      # la paleta apagada de las demás bestias (bestias_sombreado.apagar), sin tocar los ojos
            import numpy as np
            from bestias_sombreado import apagar
            arr = np.asarray(im).astype(int); oc = np.array(hexc(OJOS[clave])); en_ojo = (arr[:, :, :3] == oc).all(2)
            arr = apagar(arr); arr[en_ojo, :3] = oc
            from PIL import Image as _I; im = _I.fromarray(arr.astype(np.uint8), "RGBA")
        ruta = os.path.join(DEST, "criaturas", clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        im.save(ruta); print("ok", clave)
