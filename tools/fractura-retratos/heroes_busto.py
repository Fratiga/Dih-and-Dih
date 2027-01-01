"""Los ocho héroes generados (todos menos Genichiro y Reinhardt, que salen de la maqueta del usuario), rehechos en busto
como esa maqueta: la cabeza grande, que ocupa buena parte del retrato, con detalle en la cara, colores vivos (sin apagar)
y una pose propia para cada uno. Rykerd es una bestia agazapada, no un hombre.
Uso: python heroes_busto.py [id ...]   (escribe en assets/fractura/retratos/heroes/<id>.png; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import Retrato, mezcla, hexc
from nikaalia_retratos import cara, cuello, resplandor
from nikaalia_v2 import brazo, mano
from dolbred_retratos import motas, TONOS
from santos_retratos import sol
from pelgiria_retratos import tricornio
from heroes_retratos import OJOS, avivar_fuego
from faccion_comun import correr, DEST

CARPETA = "heroes"
VIVO = True
PIEL = TONOS["claro"]
ORO = (236, 192, 80); ORO_O = (160, 118, 40); ORO_C = (255, 232, 150); ACERO = (170, 176, 190); ACERO_B = (220, 226, 234)
NEGRO = (44, 40, 48); BLANCO = (238, 234, 222); ROJO = (190, 44, 40); CUERO = (122, 84, 56); MADERA = (120, 88, 56)

def cara_grande(r, cx, top, piel, ancho=11, alto=28, gira=0, estilo="sereno", cejas=None, ojo_pieza="ojos"):
    """una cara grande de busto (unos 22 × 28 píxeles), girada a tres cuartos con 'gira' (desplaza los rasgos hacia ese
    lado): los ojos de tres píxeles con su forma de carácter, las cejas, la nariz con su sombra y la mandíbula"""
    g = gira
    pts = [(cx - ancho + 1, top), (cx + ancho - 1, top), (cx + ancho, top + 10), (cx + ancho - 2 + max(0, g), top + alto - 8), (cx + 3 + g, top + alto),
           (cx - 3 + g, top + alto), (cx - ancho + 2 + min(0, g), top + alto - 8), (cx - ancho, top + 10)]
    cp = cara(r, pts, piel, sombra_y=top + 4)
    oy = top + int(alto * 0.46)
    ex = (cx - 7 + g, cx + 3 + g)
    r.ojos([(ex[0], oy), (ex[1], oy)], 3, estilo=estilo, pieza=ojo_pieza)
    col_ceja = cejas or mezcla(piel, (40, 24, 20), 0.6)
    r.trazo([(ex[0] - 1, oy - 3), (ex[0] + 3, oy - 2)], 1, col_ceja, "_ceja_i"); r.trazo([(ex[1], oy - 2), (ex[1] + 4, oy - 3)], 1, col_ceja, "_ceja_d")
    nx = cx - 1 + int(g * 1.4)
    r.trazo([(nx, oy + 1), (nx, oy + 6)], 1, mezcla(piel, (255, 255, 255), 0.25), "_nariz_luz")
    r.trazo([(nx + 1, oy + 2), (nx + 1, oy + 6)], 1, mezcla(piel, (60, 30, 20), 0.35), "_nariz")
    r.pon(nx - 1, oy + 6, mezcla(piel, (60, 30, 20), 0.45), "_nariz")
    return {"oy": oy, "boca": (cx + g, top + alto - 7), "nx": nx}

def torso_anat(r, cx, y, ancho, color, pieza="torso", brazos=(-1, 1), luz=-1):
    """un torso con anatomía, como en las referencias del usuario y no en campana: el cuello baja por el trapecio hasta
    unos hombros redondos y anchos, y los brazos cuelgan rectos a los lados, separados del pecho por una línea oscura.
    'brazos' dice qué brazos cuelgan (el que se alza se dibuja aparte); 'luz' es el lado iluminado."""
    a = ancho
    r.forma([(cx - 6, y), (cx + 6, y), (cx + a - 7, y + 4), (cx + a - 2, y + 7), (cx + a, y + 12), (cx + a + 1, 76), (cx - a - 1, 76),
             (cx - a, y + 12), (cx - a + 2, y + 7), (cx - a + 7, y + 4)], color, pieza, suave=False)
    osc = mezcla(color, (0, 0, 0), 0.35); cla = mezcla(color, (255, 255, 255), 0.16)
    for lado in brazos:
        X = lambda d: cx + lado * d
        r.trazo([(X(a - 7), y + 10), (X(a - 8), y + 18), (X(a - 8), 76)], 1, osc, "_axila%d" % lado)
        r.trazo([(X(a - 6), y + 6), (X(a - 2), y + 9)], 1, cla if lado == luz else osc, "_deltoide%d" % lado)
    r.trazo([(cx - 9, y + 12), (cx - 4, y + 14)], 1, osc, "_pecho_i"); r.trazo([(cx + 4, y + 14), (cx + 9, y + 12)], 1, osc, "_pecho_d")

# ---------------- los héroes ----------------
def mano_de_oro():
    """Mano de Oro: de tres cuartos y sonriendo de lado, el pelo negro revuelto, la capa negra de cuello alto. Alza ante la
    cara el guantelete de oro macizo, la mano abierta en garra con una moneda entre los dedos."""
    r = Retrato(hexc(OJOS["mano_de_oro"])); r.fuerte += ("guantelete", "garra")
    CAPA = (46, 42, 50); PELO = (28, 26, 32); PIELM = TONOS["tostado"]
    r.forma([(0, 76), (2, 58), (10, 50), (22, 46), (40, 46), (52, 50), (60, 60), (60, 76)], CAPA, "capa", suave=False)
    for lado in (-1, 1): r.forma([(30 + lado * 6, 46), (30 + lado * 18, 38), (30 + lado * 21, 52), (30 + lado * 10, 54)], mezcla(CAPA, (255, 255, 255), 0.1), "cuello_capa%d" % lado, suave=False)
    r.forma([(24, 76), (25, 52), (30, 48), (36, 52), (37, 76)], CUERO, "camisa", suave=False)
    cuello(r, 31, 40, 50, 5, PIELM)
    f = cara_grande(r, 31, 14, PIELM, gira=-2, estilo="astuto", cejas=PELO)
    bx, by = f["boca"]
    r.forma([(bx - 6, by - 1), (bx + 5, by - 3), (bx + 4, by + 1), (bx - 5, by + 2)], (80, 30, 30), "_sonrisa", suave=False)
    for x in range(bx - 5, bx + 4, 2): r.pon(x, by - 1, (244, 240, 230), "_diente")
    for (x, y) in ((bx - 7, by + 3), (bx + 6, by + 1), (bx - 3, by + 4), (bx + 2, by + 4)): r.pon(x, y, mezcla(PIELM, (30, 20, 16), 0.4), "_barba")
    r.forma([(19, 26), (18, 14), (22, 7), (30, 4), (38, 5), (44, 11), (45, 22), (41, 16), (36, 12), (28, 12), (23, 16), (21, 26)], PELO, "pelo", suave=False)
    for (a, b) in (((20, 12), (14, 8)), ((26, 6), (23, 0)), ((34, 5), (37, 0)), ((43, 10), (49, 8)), ((44, 18), (49, 20)), ((24, 14), (21, 24)), ((30, 12), (28, 19))): r.trazo([a, b], 2, PELO, "_mechon%d%d" % a)
    # el guantelete de oro alzado ante la cara, la garra abierta y la moneda
    r.forma([(2, 76), (6, 62), (12, 56), (18, 60), (14, 76)], ORO, "guantelete", suave=False)
    for t in range(3): r.trazo([(5 + t * 3, 70 - t * 4), (13 + t * 2, 72 - t * 4)], 1, ORO_O, "_placa%d" % t)
    r.bola(14, 52, 6, 5, ORO, "guantelete", grano=0); r.trazo([(10, 49), (14, 47)], 1, ORO_C, "_brillo")
    for k, (x, y) in enumerate(((8, 42), (12, 40), (16, 41), (20, 44))):
        r.trazo([(x + 1, y + 7), (x, y + 2), (x + 1, y)], 2, ORO, "garra%d" % k); r.pon(x + 1, y - 1, ORO_O, "_uña%d" % k)
    r.trazo([(20, 52), (24, 49)], 2, ORO, "garra_pulgar")
    r.bola(14, 44, 2, 2, ORO_C, "moneda", grano=0); r.pon(13, 43, (255, 250, 220), "moneda")
    motas(r, [(18, 38), (8, 36), (22, 40)], ORO_C)
    return r

def engranaje():
    """Primer Engranaje: el gran autómata de placas de colores, en busto, con la cabeza grande. El yelmo negro con los
    cuernos amarillos en V, la frente roja, la placa blanca de la cara con la ranura de luz cian y la boca de rejilla; detrás,
    las alas rojas y blancas; abajo, el pecho con la V y el engranaje, y las hombreras roja y verde."""
    r = Retrato(hexc(OJOS["engranaje"])); r.fuerte += ("ala", "hombrera", "yelmo")
    ROJO_R = (214, 44, 40); VERDE = (60, 170, 72); BLANCO_R = (232, 236, 242); NEGRO_R = (34, 34, 42); AMAR = (250, 206, 40); COBRE = (190, 126, 66); CIAN = (60, 226, 255)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(12), 46), (X(27), 6), (X(31), 2), (X(30), 14), (X(20), 50)], ROJO_R, "ala%d" % lado, suave=False)
        r.forma([(X(16), 44), (X(26), 16), (X(28), 16), (X(20), 47)], BLANCO_R, "_ala_b%d" % lado, suave=False)
    r.forma([(4, 76), (6, 58), (14, 52), (46, 52), (54, 58), (56, 76)], NEGRO_R, "torso", suave=False)
    r.forma([(16, 56), (44, 56), (30, 72)], BLANCO_R, "_v", suave=False); r.forma([(20, 58), (40, 58), (30, 68)], NEGRO_R, "_v_in", suave=False)
    for k in range(8):
        a = k * math.pi / 4
        r.forma([(30 + math.cos(a - 0.25) * 4, 63 + math.sin(a - 0.25) * 4), (30 + math.cos(a) * 6.5, 63 + math.sin(a) * 6.5), (30 + math.cos(a + 0.25) * 4, 63 + math.sin(a + 0.25) * 4)], COBRE, "engranaje", suave=False)
    r.bola(30, 63, 4, 4, COBRE, "engranaje", grano=0); r.bola(30, 63, 1.8, 1.8, AMAR, "_eje", grano=0)
    for lado, col in ((-1, ROJO_R), (1, VERDE)):
        X = lambda d: 30 + lado * d
        r.forma([(X(17), 50), (X(30), 50), (X(30), 70), (X(18), 70)], col, "hombrera%d" % lado, suave=False)
        r.bola(X(24), 60, 4, 4, (206, 210, 220), "_junta%d" % lado, grano=0); r.bola(X(24), 60, 1.8, 1.8, (130, 134, 146), "_junta_c%d" % lado, grano=0)
    # el yelmo grande
    r.forma([(16, 50), (15, 24), (19, 12), (30, 8), (41, 12), (45, 24), (44, 50), (30, 53)], NEGRO_R, "yelmo", suave=False)
    for lado in (-1, 1): r.trazo([(30 + lado * 8, 13), (30 + lado * 14, 6), (30 + lado * 19, 1)], lambda t: 3 if t < 0.5 else 2, AMAR, "cuerno%d" % lado)
    r.forma([(26, 12), (34, 12), (34, 20), (26, 20)], ROJO_R, "_frente", suave=False)
    r.forma([(20, 24), (40, 24), (40, 44), (34, 50), (26, 50), (20, 44)], BLANCO_R, "cara", suave=False)
    r.forma([(20, 24), (40, 24), (40, 30), (20, 30)], (30, 44, 80), "_visera", suave=False)
    r.trazo([(22, 27), (38, 27)], 1, hexc(OJOS["engranaje"]), "ojos"); r.trazo([(23, 28), (37, 28)], 1, hexc(OJOS["engranaje"]), "ojos")
    for y in (40, 43): r.trazo([(26, y), (34, y)], 1, (150, 154, 166), "_rejilla%d" % y)
    r.trazo([(30, 31), (30, 37)], 1, (200, 204, 214), "_arista_cara")
    resplandor(r, 30, 27, 11, (90, 230, 255), 0.3, salvo=("ojos",))
    return r

def brasa():
    """Ilvaren Brasalba: el elfo pálido de tres cuartos, en busto, con la melena de fuego enorme que sube y se barre a la
    derecha, los ojos de brasa y la mirada tranquila; alza una mano abierta junto a la cara con una llama en la palma. La
    ropa negra chamuscada con las grietas encendidas."""
    r = Retrato(hexc(OJOS["brasa"]))
    NEGRA = (36, 30, 32); BRASA = (255, 110, 0); FUEGO = (255, 70, 0); FUEGO_C = (255, 200, 40); BLANCA = (255, 246, 170)
    PIELB = (236, 226, 214)
    torso_anat(r, 30, 46, 22, NEGRA, brazos=(-1,))
    for pts in (((6, 62), (10, 68), (8, 74)), ((48, 58), (52, 64), (56, 70)), ((40, 70), (44, 76))): r.trazo(list(pts), 1, BRASA, "_grieta%d" % pts[0][0])
    # la melena de fuego, detrás de la cabeza, que sube y se barre a la derecha
    llama = [(14, 36), (12, 20), (16, 8), (26, 2), (38, 0), (50, 0), (58, 4), (52, 8), (60, 14), (52, 18), (58, 26), (48, 26), (46, 38)]
    r.forma(llama, FUEGO, "melena", suave=False)
    for pts in (((18, 24), (24, 10), (36, 4)), ((26, 22), (34, 10), (46, 4)), ((34, 22), (44, 12), (56, 8)), ((40, 24), (50, 18), (58, 20)), ((16, 30), (18, 18))):
        r.trazo(list(pts), 1, FUEGO_C, "_lengua%d" % pts[0][0])
    cuello(r, 30, 40, 50, 5, PIELB)
    r.forma([(23, 50), (37, 50), (30, 60)], PIELB, "pecho", suave=False)
    f = cara_grande(r, 30, 14, PIELB, gira=-1, estilo="sereno", cejas=(220, 110, 40))
    bx, by = f["boca"]; r.trazo([(bx - 3, by), (bx + 2, by)], 1, (190, 120, 110), "_boca")
    for lado in (-1, 1): r.forma([(30 + lado * 10, 24), (30 + lado * 17, 16), (30 + lado * 11, 30)], PIELB, "cara", suave=False)
    r.forma([(19, 17), (30, 12), (41, 17), (40, 20), (30, 16), (20, 21)], FUEGO, "melena_frente", suave=False)
    # la mano alzada con la llama en la palma
    brazo(r, (47, 54), (56, 60), (53, 44), NEGRA, "brazo_d", ancho=7)
    mano(r, (52, 43), (56, 58), PIELB, "mano_d")
    r.forma([(49, 40), (52, 30), (55, 40)], FUEGO, "_llama_mano", suave=False); r.forma([(51, 40), (52, 34), (53, 40)], FUEGO_C, "_llama_mano2", suave=False)
    motas(r, [(6, 30), (8, 44), (56, 30), (4, 52), (48, 6)], BLANCA)
    resplandor(r, 40, 12, 22, (255, 140, 40), 0.3, salvo=("melena", "melena_frente", "_lengua"))
    return r

def humores():
    """Maese Croacio Verruguilla: la cabeza enorme de sapo, en busto, con los ojos saltones encima y las gafas redondas
    encendidas, la máscara de médico de la peste con el pico largo, y las manitas verdes que alzan una ampolla humeante
    junto al pico. El abrigo encerado con el amuleto."""
    r = Retrato(hexc(OJOS["humores"])); r.fuerte += ("pico", "ampolla")
    SAPO = (112, 160, 76); SAPO_O = (70, 108, 48); ABRIGO = (64, 54, 62); MASCARA = (226, 210, 170); MIASMA = (150, 236, 120)
    torso_anat(r, 30, 52, 23, ABRIGO, brazos=(-1,))
    for lado in (-1, 1): r.forma([(30 + lado * 3, 56), (30 + lado * 12, 56), (30 + lado * 9, 66), (30 + lado * 2, 76)], mezcla(ABRIGO, (0, 0, 0), 0.25), "solapa%d" % lado, suave=False)
    for y in range(62, 76, 5): r.pon(33, y, ORO, "_boton")
    # la cabeza de sapo, ancha y verrugosa
    r.forma([(8, 50), (7, 36), (12, 24), (22, 18), (38, 18), (48, 24), (53, 36), (52, 50), (30, 56)], SAPO, "cabeza", suave=False,
            textura=lambda x, y, k, c: SAPO_O if (x * 3 + y * 5) % 11 == 0 else None)
    for cx in (18, 42):
        r.bola(cx, 18, 8, 8, SAPO, "ojo_sapo%d" % cx, grano=0)
        r.bola(cx, 18, 6, 6, (70, 56, 44), "anteojo%d" % cx, grano=0); r.bola(cx, 18, 4.3, 4.3, (60, 120, 70), "_cristal%d" % cx, grano=0)
        r.pon(cx - 2, 15, (220, 255, 220), "_brillo%d" % cx)
    r.ojos([(16, 18), (40, 18)], 3, estilo="abierto")
    r.trazo([(26, 18), (34, 18)], 2, (70, 56, 44), "_puente")
    # la máscara con el pico largo
    # la máscara de la peste: el pico nace entre los anteojos, ancho, y baja curvo hasta la punta, con su lado en sombra
    r.forma([(22, 26), (38, 26), (37, 36), (33, 48), (27, 60), (24, 62), (23, 56), (24, 44), (23, 34)], MASCARA, "pico", suave=False)
    r.forma([(31, 28), (38, 26), (37, 36), (33, 48), (27, 60), (25, 58), (30, 46), (33, 36)], mezcla(MASCARA, (90, 60, 40), 0.3), "_pico_sombra", suave=False)
    for (x, y) in ((27, 34), (31, 34)): r.pon(x, y, (90, 70, 50), "_orificio")
    r.trazo([(10, 40), (23, 32)], 1, (90, 70, 50), "_correa"); r.trazo([(37, 32), (50, 40)], 1, (90, 70, 50), "_correa2")
    # la ampolla alzada a un lado de la cabeza, fuera de la silueta para que se lea
    brazo(r, (46, 58), (58, 64), (56, 50), ABRIGO, "brazo_d", ancho=7)
    r.forma([(52, 36), (58, 36), (59, 47), (51, 47)], (190, 250, 170), "ampolla", suave=False); r.trazo([(53, 38), (53, 44)], 1, (240, 255, 230), "_brillo_amp")
    r.forma([(53, 32), (57, 32), (57, 36), (53, 36)], CUERO, "_tapon", suave=False)
    mano(r, (55, 48), (58, 62), SAPO, "mano_d")
    for (x, y, rr) in [(55, 28, 2), (52, 23, 2.5), (56, 18, 2), (53, 13, 1.5)]: r.bola(x, y, rr, rr, MIASMA, "_miasma%d" % y, grano=0)
    resplandor(r, 55, 40, 9, (150, 236, 120), 0.3, salvo=("ampolla",))
    return r

def umbral():
    """Custodia Aldenvar: la anciana alta y seria, en busto, con la cara grande enmarcada por la capucha blanca, las arrugas,
    la trenza gris por delante; alza el grimorio abierto ante el pecho, con el círculo de runas violetas encendido."""
    r = Retrato(hexc(OJOS["umbral"])); r.fuerte += ("grimorio",)
    PERG = (228, 214, 176); TOGA = (88, 72, 140); RUNA = (196, 146, 255); CANA = (200, 198, 194)
    PIELA = TONOS["rosado"]
    torso_anat(r, 30, 46, 21, TOGA, brazos=())
    r.trazo([(30, 50), (30, 76)], 1, mezcla(TOGA, (0, 0, 0), 0.3), "_costura")
    r.forma([(8, 56), (10, 40), (13, 22), (20, 10), (30, 6), (40, 10), (47, 22), (50, 40), (52, 56), (42, 52), (41, 24), (30, 16), (19, 24), (18, 52)], BLANCO, "capucha", suave=False)
    r.trazo([(18, 52), (19, 24), (30, 16), (41, 24), (42, 52)], 1, RUNA, "_ribete")
    f = cara_grande(r, 30, 18, PIELA, ancho=10, alto=26, estilo="sereno", cejas=CANA)
    for (x, y) in ((22, 33), (38, 33), (21, 28), (39, 28), (24, 40), (36, 40), (27, 44), (33, 44)): r.pon(x, y, mezcla(PIELA, (40, 24, 20), 0.35), "_arruga")
    bx, by = f["boca"]; r.trazo([(bx - 3, by), (bx + 2, by)], 1, mezcla(PIELA, (80, 30, 30), 0.5), "_boca")
    r.forma([(21, 22), (30, 18), (39, 22), (38, 25), (30, 21), (22, 25)], CANA, "pelo", suave=False)
    r.trazo([(38, 30), (40, 42), (38, 56)], 3, CANA, "trenza")
    # el grimorio abierto alzado ante el pecho
    for lado in (-1, 1): brazo(r, (30 + lado * 18, 54), (30 + lado * 20, 68), (30 + lado * 12, 64), TOGA, "brazo%d" % lado, ancho=7)
    r.forma([(12, 58), (30, 62), (48, 58), (48, 74), (30, 76), (12, 74)], (110, 50, 70), "grimorio", suave=False)
    r.forma([(14, 59), (29, 62), (29, 74), (14, 72)], PERG, "_pagina_i", suave=False); r.forma([(31, 62), (46, 59), (46, 72), (31, 74)], PERG, "_pagina_d", suave=False)
    for k in range(12):
        a = k * math.pi / 6; r.pon(22 + math.cos(a) * 5, 67 + math.sin(a) * 4, RUNA, "_circulo_i"); r.pon(38 + math.cos(a) * 5, 67 + math.sin(a) * 4, RUNA, "_circulo_d")
    resplandor(r, 30, 66, 14, (196, 146, 255), 0.3, salvo=("_circulo_i", "_circulo_d"))
    motas(r, [(24, 56), (36, 55), (30, 52), (18, 54), (42, 54)], (230, 210, 255))
    for lado in (-1, 1): mano(r, (30 + lado * 13, 64), (30 + lado * 22, 68), PIELA, "mano%d" % lado)
    return r

def vigilante():
    """El Vigilante: en busto, el yelmo blanco y liso, grande, sin rostro (solo la rendija de luz), con el halo de oro; las
    seis alas de metal que lo enmarcan; alza la espada de llama en diagonal ante el pecho, agarrada a dos manos."""
    r = Retrato(hexc(OJOS["vigilante"])); r.fuerte += ("espada", "yelmo")
    ACERO_B = (196, 200, 210)    # algo más oscuro que el acero común, para que no resalte entre los demás héroes
    ALA = (200, 196, 184); ALA_S = (146, 140, 128); LLAMA = (255, 170, 40); LLAMA_C = (255, 236, 150)
    for lado in (-1, 1):
        for i in range(3):
            X = lambda d: 30 + lado * d
            top = 2 + i * 9
            r.forma([(X(14), 54), (X(18 + i * 2), top), (X(26 + i), top + 6), (X(30), top + 26), (X(20), 60)], mezcla(ALA, (0, 0, 0), 0.07 * i), "ala%d%d" % (lado, i), suave=False)
            r.trazo([(X(18 + i * 2), top), (X(26 + i), top + 6)], 1, ORO, "_filo%d%d" % (lado, i))
            for k in range(2): r.linea((X(20 + i * 2 + k * 3), top + 6 + k * 5), (X(18 + k), 56), ALA_S, "_pluma%d%d%d" % (lado, i, k))
    r.forma([(4, 76), (6, 58), (14, 52), (46, 52), (54, 58), (56, 76)], ACERO_B, "coraza", suave=False)
    r.forma([(24, 76), (24, 56), (36, 56), (36, 76)], ROJO, "tabardo", suave=False); r.trazo([(30, 58), (30, 74)], 2, ORO, "_cruz_v"); r.trazo([(26, 63), (34, 63)], 2, ORO, "_cruz_h")
    for k in range(20):
        a = k * math.pi / 10; r.pon(30 + math.cos(a) * 13, 6 + math.sin(a) * 3, ORO, "halo")
    r.forma([(16, 50), (15, 24), (19, 13), (30, 9), (41, 13), (45, 24), (44, 50), (30, 54)], ACERO_B, "yelmo", suave=False)
    r.trazo([(21, 15), (18, 26)], 2, (252, 254, 255), "_brillo"); r.trazo([(30, 10), (30, 53)], 1, mezcla(ACERO_B, (0, 0, 0), 0.12), "_cresta")
    r.trazo([(21, 28), (39, 28)], 1, hexc(OJOS["vigilante"]), "ojos")
    resplandor(r, 30, 28, 9, (255, 240, 180), 0.3, salvo=("ojos",))
    # la espada de llama alzada en diagonal, a dos manos
    brazo(r, (12, 58), (8, 70), (22, 68), ACERO_B, "brazo_i", ancho=7)
    brazo(r, (48, 58), (52, 70), (28, 64), ACERO_B, "brazo_d", ancho=7)
    r.trazo([(18, 72), (30, 62)], 3, CUERO, "_puño_espada")
    r.trazo([(24, 60), (34, 70)], 2, ORO, "espada_cruz")
    r.trazo([(30, 62), (54, 34)], 3, ACERO_B, "espada")
    for t in (0.2, 0.4, 0.6, 0.8): r.pon(30 + 24 * t - 1, 62 - 28 * t - 1, LLAMA, "_llama"); r.pon(30 + 24 * t + 1, 62 - 28 * t - 2, LLAMA_C, "_llama")
    r.forma([(52, 34), (56, 26), (57, 34)], LLAMA, "_llama_punta", suave=False)
    resplandor(r, 44, 46, 12, (255, 190, 90), 0.3, salvo=("espada", "_llama", "_llama_punta"))
    mano(r, (22, 68), (8, 70), ACERO, "manopla_i", guante=True)
    mano(r, (27, 65), (52, 70), ACERO, "manopla_d", guante=True)
    return r

def dientesal():
    """Capitana Dientesal: en busto, la cabeza grande de pulpo verde agua bajo el tricornio con percebes, el ojo rojo
    encendido y el otro pálido, los tentáculos que caen como una barba; alza la pistola junto a la cara, humeando. La casaca
    oscura de cuello alto con los botones de oro."""
    r = Retrato(hexc(OJOS["dientesal"])); r.fuerte += ("tentaculo", "pistola")
    PULPO = (100, 180, 178); PULPO_O = (58, 116, 120); PULPO_C = (160, 220, 214); CASACA = (58, 44, 38); PERCEBE = (232, 228, 214)
    r.forma([(0, 76), (2, 56), (12, 48), (48, 48), (58, 56), (60, 76)], CASACA, "casaca", suave=False)
    for lado in (-1, 1):
        r.forma([(30 + lado * 6, 50), (30 + lado * 20, 40), (30 + lado * 24, 56), (30 + lado * 14, 76), (30 + lado * 8, 76)], mezcla(CASACA, (0, 0, 0), 0.25), "solapa%d" % lado, suave=False)
        for y in range(60, 76, 5): r.pon(30 + lado * 11, y, ORO, "_boton")
    for (x, y) in ((8, 52), (11, 49), (6, 56), (10, 57)): r.bola(x, y, 1.5, 1.3, PERCEBE, "_percebe%d%d" % (x, y), grano=0)
    # la cabeza de pulpo, grande
    r.forma([(16, 38), (15, 24), (20, 14), (30, 11), (40, 14), (45, 24), (44, 38), (38, 44), (22, 44)], PULPO, "cabeza", suave=False)
    r.trazo([(20, 18), (18, 30)], 2, PULPO_C, "_brillo")
    for k, x in enumerate((19, 23, 27, 31, 35, 39, 42)):
        largo = 66 + (k % 3) * 3 - abs(k - 3) * 2
        r.trazo([(x, 40), (x + (2 if k % 2 else -2), 52), (x + (-1 if k % 2 else 1), largo)], lambda t: 3 if t < 0.5 else 2 if t < 0.85 else 1, PULPO if k % 2 else PULPO_O, "tentaculo%d" % k)
        for y in (48, 56): r.pon(x + (1 if k % 2 else -1), y, PULPO_C, "_ventosa%d%d" % (k, y))
    r.trazo([(18, 26), (25, 28)], 2, PULPO_O, "_ceja"); r.trazo([(35, 28), (42, 26)], 2, PULPO_O, "_ceja2")
    r.bola(22, 31, 3, 2.3, (226, 230, 226), "_ojo_palido", grano=0); r.pon(22, 31, (150, 156, 150), "_ojo_palido")
    r.ojos([(36, 31)], 3, estilo="fiero")
    r.trazo([(29, 22), (31, 36)], 1, (170, 120, 190), "_cicatriz")
    tricornio(r, 30, 12, color=(34, 30, 34), ribete=(110, 96, 80))
    for (x, y) in ((20, 10), (36, 7), (42, 12), (26, 6)): r.bola(x, y, 1.6, 1.3, PERCEBE, "_percebe_s%d" % x, grano=0)
    # la pistola alzada junto a la cara, humeando
    brazo(r, (50, 54), (58, 50), (52, 38), CASACA, "brazo_d", ancho=6)
    r.forma([(50, 38), (55, 37), (56, 42), (51, 43)], MADERA, "pistola_culata", suave=False); r.trazo([(53, 37), (53, 24)], 2, ACERO, "pistola")
    for (x, y) in ((53, 21), (55, 18), (53, 15), (56, 12)): r.pon(x, y, (210, 206, 200), "_humo")
    mano(r, (52, 39), (58, 50), PULPO, "mano_d")
    return r

def rykerd():
    """Rykerd, el Imperdonable: una bestia agazapada, no un hombre. La cara ancha de simio león, grande, con la cresta de
    placas en llama de puntas rojas, los ojos amarillos de pupila roja y la boca enorme abierta con los colmillos y los
    labios morados; los hombros encorvados y peludos, los brazos de bestia apoyados en el suelo con las garras; detrás, las
    alas que son brazos largos con el nudo en espiral y los dedos que cuelgan, y el aro rojo."""
    r = Retrato(hexc(OJOS["rykerd"])); r.fuerte += ("cabeza", "brazo_ala", "pata")
    CREMA = (244, 236, 222); PELO = (178, 150, 140); PELO_O = (120, 96, 96); ALA = (156, 124, 94); ALA_O = (100, 76, 58)
    LABIO = (150, 116, 196); BOCA = (64, 30, 64); CRESTA = (232, 112, 72)
    for k in range(48):
        a = k * math.pi / 24; r.pon(30 + math.cos(a) * 20, 26 + math.sin(a) * 20, (220, 40, 40), "_aro")
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.trazo([(X(14), 44), (X(22), 24), (X(26), 8)], lambda t: 6 if t < 0.5 else 5, ALA, "brazo_ala%d" % lado)
        r.bola(X(26), 8, 4, 4, ALA, "nudo%d" % lado, grano=0)
        for rr in (2.8, 1.3): r.bola(X(26), 8, rr, rr, ALA_O, "_espiral%d%d" % (lado, rr), grano=0)
        for k, (dx, dy) in enumerate(((30, 30), (28, 36), (24, 28))):
            r.trazo([(X(26 + k), 11), (X(dx), dy)], lambda t: 2 if t < 0.6 else 1, ALA_O, "dedo%d%d" % (lado, k))
    # agazapado a cuatro patas: las jorobas de los hombros a los lados de la cabeza, peludas, y los brazos de bestia que
    # bajan gruesos hasta el suelo, con las garras abiertas
    r.forma([(0, 76), (0, 52), (6, 40), (14, 36), (22, 44), (38, 44), (46, 36), (54, 40), (60, 52), (60, 76)], PELO, "lomo", suave=False,
            textura=lambda x, y, k, c: PELO_O if (x * 2 + y * 3) % 7 == 0 else None)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(26), 44), (X(18), 46), (X(14), 60), (X(12), 70), (X(22), 70), (X(26), 58)], mezcla(PELO, CREMA, 0.35), "pata%d" % lado, suave=False)
        for k in range(4):
            gx = X(13 + k * 3); r.forma([(gx - 1, 69), (gx + 1, 69), (gx + lado * 0.5, 76)], (60, 48, 48), "garra%d%d" % (lado, k), suave=False)
    # la melena de pelo claro que cuelga del cuello entre los brazos
    r.forma([(20, 46), (40, 46), (38, 60), (34, 68), (30, 64), (26, 68), (22, 60)], mezcla(PELO, CREMA, 0.55), "melena", suave=False)
    for x in (24, 28, 32, 36): r.linea((x, 50), (x + (1 if x > 30 else -1), 62), mezcla(PELO, (0, 0, 0), 0.15), "_mechon%d" % x)
    # la cresta y la cara ancha, grande
    for k in range(11):
        a = math.pi * (1.0 + 1.0 * k / 10.0)
        bx, by = 30 + math.cos(a) * 14, 28 + math.sin(a) * 13
        tx, ty = 30 + math.cos(a) * 21, 28 + math.sin(a) * 20
        r.forma([(bx - 2, by + 1), (tx, ty), (bx + 2, by + 1)], CRESTA if k % 2 else mezcla(CRESTA, CREMA, 0.45), "cresta%d" % k, suave=False)
    r.forma([(13, 30), (16, 18), (23, 12), (37, 12), (44, 18), (47, 30), (44, 42), (36, 50), (24, 50), (16, 42)], CREMA, "cabeza", suave=False)
    r.trazo([(30, 13), (30, 22)], 1, mezcla(CREMA, (150, 110, 100), 0.3), "_frente")
    for cx in (22, 38): r.bola(cx, 26, 4, 3.4, (70, 34, 30), "_cuenca%d" % cx, grano=0)
    r.ojos([(20, 26), (36, 26)], 3, estilo="abierto")
    for cx in (21, 37): r.pon(cx, 26, (210, 40, 30), "_pupila"); r.pon(cx, 25, (210, 40, 30), "_pupila")
    r.forma([(18, 33), (42, 33), (39, 46), (30, 49), (21, 46)], LABIO, "labios", suave=False)
    r.forma([(21, 35), (39, 35), (36, 44), (30, 46), (24, 44)], BOCA, "boca", suave=False)
    for x in range(22, 39, 2): r.pon(x, 35, (246, 242, 232), "_colmillo"); r.pon(x, 36, (246, 242, 232), "_colmillo")
    for x in (23, 37): r.trazo([(x, 36), (x, 39)], 1, (246, 242, 232), "_colmillo_largo")
    for x in range(25, 36, 2): r.pon(x, 43, (246, 242, 232), "_diente_bajo"); r.pon(x, 42, (246, 242, 232), "_diente_bajo")
    return r

TROPAS = [("mano_de_oro", "Mano de Oro", mano_de_oro), ("engranaje", "Engranaje", engranaje), ("brasa", "Brasalba", brasa),
          ("humores", "Verruguilla", humores), ("umbral", "Aldenvar", umbral), ("vigilante", "Vigilante", vigilante),
          ("dientesal", "Dientesal", dientesal), ("rykerd", "Rykerd", rykerd)]
NO_TOCAR = {k for k, _, _ in TROPAS}   # ya no genera ninguno: mano_de_oro, dientesal y vigilante salen de las referencias del usuario; el resto, de heroes_mano.py
TONO_TROPA = {k: "claro" for k, _, _ in TROPAS}

if __name__ == "__main__":
    correr(sys.modules[__name__], TROPAS, CARPETA, OJOS, TONO_TROPA, "heroes_busto.png", NO_TOCAR)
    if not [a for a in sys.argv[1:] if not a.startswith("-")] or "brasa" in sys.argv:
        avivar_fuego(brasa(), os.path.join(DEST, CARPETA, "brasa.png"))
