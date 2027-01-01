"""Los héroes que faltaban, a mano, con el método de las tropas (manos que agarran, brazos antes que el arma y las manos
encima, nada de cabezas flotantes, mirada según el carácter) y algo más de detalle que una tropa, como Adam o Ottavia.
Cada uno según su descripción en js/fractura-datos.js. Rykerd está inspirado en un dragón anciano pálido de alas que
acaban en dedos (sin copiar ningún diseño concreto).
Uso: python heroes_retratos.py [id ...]   (escribe en assets/fractura/retratos/heroes/<id>.png; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import Retrato, mezcla, hexc
from nikaalia_retratos import cuello, sombrero, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
from dolbred_retratos import cara_neutra, motas, TONOS
from compania_retratos import morrion
from santos_retratos import torso_v, gorjal, sol
from pelgiria_retratos import tricornio
from seosan_retratos import kasa
from faccion_comun import correr
from hijos_retratos import capacete_ala

CARPETA = "heroes"
VIVO = True        # sin apagar los colores, a juego con la maqueta del usuario (Genichiro y Reinhardt)
OJOS = {"mano_de_oro": "#ffcf6a", "engranaje": "#6ff0ff", "brasa": "#ffb040", "humores": "#9af27a", "umbral": "#c8a0ff",
        "vigilante": "#fff0b0", "genichiro": "#ffd040", "dientesal": "#ff4a3a", "reinhardt": "#7fe8d0", "rykerd": "#ffd040"}
PIEL = TONOS["tostado"]
ORO = (226, 186, 90); ORO_O = (150, 112, 44); NEGRO = (48, 44, 50); ACERO = (166, 172, 184); ACERO_B = (214, 220, 228)
BLANCO = (234, 230, 218); ROJO = (176, 44, 40); CUERO = (116, 82, 56); MADERA = (120, 88, 56)

def mano_de_oro():
    """Mano de Oro (Compañía Dorada), según la referencia del usuario: un mercenario curtido y sonriente, de pelo negro
    revuelto, con la capa negra de cuello alto sobre los hombros y la camisa de cuero; el brazo derecho adelantado con el
    guantelete de oro macizo, articulado en placas hasta los dedos en garra. La otra mano, en el cinto."""
    r = Retrato(hexc(OJOS["mano_de_oro"])); r.fuerte += ("guantelete", "capa")
    CAPA = (44, 40, 48); CAMISA = (120, 84, 58); PELO = (30, 28, 34); ORO_C = (250, 214, 120)
    # delgado: la capa cae casi recta desde unos hombros normales
    r.forma([(9, 76), (10, 58), (15, 48), (23, 43), (37, 43), (45, 48), (50, 58), (51, 76)], CAPA, "capa", suave=False)
    r.forma([(21, 76), (22, 54), (25, 48), (35, 48), (38, 54), (39, 76)], CAMISA, "camisa", suave=False)
    r.trazo([(24, 48), (30, 56), (36, 48)], 1, mezcla(CAMISA, (0, 0, 0), 0.4), "_escote")
    r.trazo([(21, 68), (39, 68)], 2, (40, 30, 24), "_cinto"); r.forma([(31, 67), (35, 67), (35, 70), (31, 70)], ACERO, "_hebilla", suave=False)
    for lado in (-1, 1): r.forma([(30 + lado * 6, 44), (30 + lado * 12, 40), (30 + lado * 14, 49), (30 + lado * 8, 50)], mezcla(CAPA, (255, 255, 255), 0.08), "cuello_capa%d" % lado, suave=False)
    cuello(r, 30, 38, 47, 4, PIEL)
    cara_neutra(r, 30, 20, ancho=7, gesto="astuto")
    r.forma([(26, 39), (34, 39), (33, 41), (27, 41)], (70, 30, 30), "_sonrisa", suave=False)
    for x in (27, 29, 31, 33): r.pon(x, 39, (240, 236, 226), "_diente")
    for (x, y) in ((24, 38), (36, 38), (25, 41), (35, 41)): r.pon(x, y, mezcla(PIEL, (30, 24, 20), 0.4), "_barba")
    # el pelo negro revuelto, en mechones de punta
    r.forma([(20, 30), (19, 20), (22, 13), (28, 10), (36, 10), (41, 15), (42, 28), (39, 22), (36, 18), (30, 19), (24, 18), (22, 24)], PELO, "pelo", suave=False)
    for (a, b) in (((21, 15), (18, 12)), ((27, 11), (25, 8)), ((35, 11), (38, 8)), ((41, 17), (44, 16)), ((28, 18), (26, 23)), ((33, 18), (34, 22))): r.trazo([a, b], 1, PELO, "_mechon%d%d" % a)
    # la otra mano en el cinto
    brazo(r, (44, 52), (49, 62), (38, 66), CAPA, "brazo_d", ancho=6)
    mano(r, (38, 66), (49, 62), PIEL, "mano_d")
    # el guantelete de oro: el brazo adelantado, las placas del antebrazo y los dedos en garra
    brazo(r, (16, 52), (9, 60), (16, 66), CAPA, "brazo_i", ancho=6)
    r.forma([(6, 58), (12, 54), (24, 62), (20, 70), (8, 66)], ORO, "guantelete", suave=False)
    for t in range(3): r.trazo([(9 + t * 4, 56 + t * 2), (6 + t * 4, 63 + t * 2)], 1, ORO_O, "_placa%d" % t)
    r.trazo([(10, 57), (20, 63)], 1, ORO_C, "_brillo_oro")
    for k, (x, y) in enumerate(((24, 64), (25, 67), (23, 70), (20, 72))):
        r.trazo([(x - 3, y - 1), (x, y), (x + 1, y + 2)], 2, ORO, "garra%d" % k); r.pon(x + 1, y + 3, ORO_O, "_uña%d" % k)
    r.bola(26, 61, 1.8, 1.8, (255, 236, 150), "moneda", grano=0)
    motas(r, [(28, 58), (29, 63), (27, 56)], (255, 230, 140))
    return r

def engranaje():
    """Primer Engranaje (Nernib), según las referencias del usuario: un gran autómata de placas de colores. Las alas rojas y
    blancas en V detrás; el yelmo con los cuernos amarillos y la placa de la cara, con la ranura de luz; el pecho negro con
    la V blanca y el gran engranaje de bronce en el centro; las hombreras en bloque, roja y verde, con sus juntas plateadas;
    el cinto con el emblema."""
    r = Retrato(hexc(OJOS["engranaje"])); r.fuerte += ("ala", "hombrera", "engranaje")
    ROJO_R = (200, 40, 40); VERDE = (60, 160, 70); BLANCO_R = (226, 230, 236); NEGRO_R = (36, 36, 42); AMAR = (240, 200, 40); COBRE = (176, 120, 70); CIAN = (60, 220, 240)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(10), 40), (X(28), 4), (X(31), 2), (X(30), 10), (X(18), 44)], ROJO_R, "ala%d" % lado, suave=False)
        r.forma([(X(14), 40), (X(27), 12), (X(29), 12), (X(18), 42)], BLANCO_R, "_ala_blanca%d" % lado, suave=False)
        r.pon(X(31), 2, CIAN, "_punta_ala%d" % lado)
    torso_v(r, 30, 44, 22, 15, NEGRO_R, "torso")
    r.forma([(16, 48), (44, 48), (30, 66)], BLANCO_R, "_v", suave=False); r.forma([(20, 50), (40, 50), (30, 62)], NEGRO_R, "_v_dentro", suave=False)
    for k in range(10):
        a = k * math.pi / 5
        r.forma([(30 + math.cos(a - 0.2) * 6, 56 + math.sin(a - 0.2) * 6), (30 + math.cos(a) * 8.5, 56 + math.sin(a) * 8.5), (30 + math.cos(a + 0.2) * 6, 56 + math.sin(a + 0.2) * 6)], COBRE, "engranaje", suave=False)
    r.bola(30, 56, 6, 6, COBRE, "engranaje", grano=0); r.bola(30, 56, 3, 3, AMAR, "_eje", grano=0); r.pon(30, 56, CIAN, "_eje")
    r.forma([(18, 68), (42, 68), (42, 72), (18, 72)], (170, 170, 180), "_cinto", suave=False); r.bola(30, 70, 2.5, 2, AMAR, "_emblema", grano=0)
    for lado, col in ((-1, ROJO_R), (1, VERDE)):
        X = lambda d: 30 + lado * d
        r.forma([(X(16), 44), (X(29), 44), (X(30), 60), (X(17), 60)], col, "hombrera%d" % lado, suave=False)
        r.bola(X(23), 52, 3.5, 3.5, (200, 204, 214), "_junta%d" % lado, grano=0); r.bola(X(23), 52, 1.5, 1.5, (130, 134, 144), "_junta_c%d" % lado, grano=0)
        r.forma([(X(17), 60), (X(29), 60), (X(28), 76), (X(18), 76)], col, "brazo%d" % lado, suave=False)
        r.trazo([(X(18), 66), (X(28), 66)], 2, NEGRO_R, "_codo%d" % lado)
    # el yelmo: los cuernos amarillos en V, la placa de la cara y la ranura de luz
    r.forma([(22, 42), (21, 24), (24, 16), (36, 16), (39, 24), (38, 42)], NEGRO_R, "yelmo", suave=False)
    for lado in (-1, 1): r.trazo([(30 + lado * 6, 18), (30 + lado * 10, 10), (30 + lado * 9, 6)], 2, AMAR, "cuerno%d" % lado)
    r.forma([(25, 26), (35, 26), (35, 40), (30, 42), (25, 40)], BLANCO_R, "cara", suave=False)
    r.forma([(25, 26), (35, 26), (35, 29), (25, 29)], (30, 40, 70), "_visera", suave=False)
    r.trazo([(26, 27), (34, 27)], 1, hexc(OJOS["engranaje"]), "ojos")
    r.forma([(28, 19), (32, 19), (32, 23), (28, 23)], ROJO_R, "_frente", suave=False)
    r.trazo([(27, 36), (33, 36)], 1, (150, 150, 160), "_boca")
    resplandor(r, 30, 27, 8, (90, 230, 255), 0.25, salvo=("ojos",))
    return r

def brasa():
    """Ilvaren Brasalba (Dolbred, Colegio de la Brasa Viva), según la referencia del usuario: un elfo pálido y andrógino, de
    mirada tranquila con los ojos de brasa, la melena de fuego que se levanta y se barre hacia un lado con escamas de
    ceniza volando, y la ropa negra chamuscada con las grietas encendidas. Las llamas lo rodean."""
    r = Retrato(hexc(OJOS["brasa"])); r.fuerte += ()
    NEGRA = (36, 30, 32); BRASA = (255, 110, 0); FUEGO = (255, 70, 0); FUEGO_C = (255, 200, 40); BLANCA = (255, 246, 170)
    # la ropa negra chamuscada, con las grietas encendidas
    r.forma([(2, 76), (5, 58), (12, 50), (24, 46), (36, 46), (48, 50), (55, 58), (58, 76)], NEGRA, "torso", suave=False)
    for pts in (((8, 60), (12, 66), (10, 72)), ((44, 56), (48, 62), (52, 66)), ((20, 70), (24, 74)), ((38, 66), (36, 72), (40, 76))):
        r.trazo(list(pts), 1, BRASA, "_grieta%d" % pts[0][0])
    r.forma([(22, 46), (38, 46), (30, 58)], PIEL, "pecho", suave=False)
    # la melena de fuego, que sube y se barre a la derecha
    llama = [(18, 30), (16, 20), (20, 10), (28, 4), (36, 2), (44, 0), (50, 4), (46, 8), (54, 12), (48, 16), (52, 24), (44, 24), (42, 32), (38, 22), (22, 22)]
    r.forma(llama, FUEGO, "melena", suave=False)
    for pts in (((22, 20), (26, 10), (34, 4)), ((28, 20), (34, 10), (42, 4)), ((34, 20), (42, 12), (50, 8)), ((38, 22), (46, 18), (52, 22))):
        r.trazo(list(pts), 1, FUEGO_C, "_lengua%d" % pts[0][0])
    for (x, y) in ((30, 8), (40, 10), (46, 14)): r.forma([(x, y), (x + 3, y - 2), (x + 2, y + 1)], (30, 20, 20), "_ceniza%d" % x, suave=False)
    cuello(r, 30, 38, 48, 4, PIEL)
    cara_neutra(r, 30, 20, ancho=7, gesto="sereno")
    for lado in (-1, 1): r.forma([(30 + lado * 7, 27), (30 + lado * 12, 22), (30 + lado * 8, 31)], PIEL, "cara", suave=False)
    r.forma([(22, 22), (38, 22), (38, 25), (30, 23), (22, 26)], FUEGO, "melena_frente", suave=False)
    for (x, y) in ((8, 40), (52, 36), (6, 52), (54, 50), (10, 30), (50, 44)):
        r.trazo([(x, y), (x + 1, y - 3), (x - 1, y - 5)], 1, FUEGO, "_llama%d%d" % (x, y)); r.pon(x, y, FUEGO_C, "_llama%d%d" % (x, y))
    motas(r, [(14, 14), (56, 26), (4, 24), (52, 56), (12, 44)], BLANCA)
    resplandor(r, 34, 12, 20, (255, 140, 40), 0.3, salvo=("melena", "melena_frente", "_lengua"))
    return r

def humores():
    """Maese Croacio Verruguilla (Dolbred, Colegio de los Humores): un hombre sapo pequeño y rechoncho. La máscara de
    médico de la peste, de pico largo, con los anteojos redondos encendidos; el sombrero de ala ancha; las manos verdes y
    verrugosas: una abre el maletín de ampollas de colores y la otra alza una ampolla que suelta el miasma verde."""
    r = Retrato(hexc(OJOS["humores"])); r.fuerte += ("ampolla", "maletin", "pico")
    SAPO = (110, 150, 80); SAPO_O = (70, 100, 50); ABRIGO = (64, 54, 60); MASCARA = (212, 196, 160); MIASMA = (150, 230, 120)
    # el cuerpo rechoncho: bajo y ancho, el abrigo encerado
    r.forma([(6, 76), (8, 62), (14, 54), (24, 50), (36, 50), (46, 54), (52, 62), (54, 76)], ABRIGO, "torso", suave=False)
    for y in range(56, 76, 5): r.pon(30, y, ORO, "_boton")
    r.forma([(26, 50), (34, 50), (32, 56), (28, 56)], SAPO, "cuello_sapo", suave=False)
    # la cabeza ancha de sapo bajo la máscara de pico
    r.forma([(16, 48), (15, 38), (19, 30), (30, 27), (41, 30), (45, 38), (44, 48), (30, 51)], SAPO, "cabeza", suave=False,
            textura=lambda x, y, k, c: SAPO_O if (x * 3 + y * 5) % 13 == 0 else None)
    # los ojos de sapo, saltones encima de la cabeza, con las gafas redondas
    for cx in (23, 37):
        r.bola(cx, 29, 5, 5, SAPO, "ojo_sapo%d" % cx, grano=0)
        r.bola(cx, 29, 3.8, 3.8, (60, 50, 40), "anteojo%d" % cx, grano=0); r.bola(cx, 29, 2.6, 2.6, (60, 110, 60), "_cristal%d" % cx, grano=0)
    r.ojos([(22, 29), (36, 29)], 2, estilo="abierto")
    r.forma([(20, 36), (40, 36), (42, 42), (30, 44), (18, 42)], MASCARA, "mascara", suave=False)
    r.forma([(26, 40), (34, 40), (32, 48), (24, 58), (22, 56), (26, 47)], MASCARA, "pico", suave=False)
    r.trazo([(27, 44), (23, 56)], 1, mezcla(MASCARA, (0, 0, 0), 0.3), "_arista_pico")
    r.bola(30, 50, 2.5, 2.5, (150, 110, 200), "_amuleto", grano=0); r.trazo([(24, 46), (30, 49), (36, 46)], 1, ORO_O, "_cordon_amuleto")
    # los brazos; el maletín abierto y la ampolla; luego las manos verdes
    brazo(r, (14, 58), (8, 68), (18, 66), ABRIGO, "brazo_i", ancho=6)
    brazo(r, (46, 58), (54, 52), (48, 42), ABRIGO, "brazo_d", ancho=6)
    r.forma([(10, 66), (28, 66), (28, 76), (10, 76)], CUERO, "maletin", suave=False)
    for i, col in enumerate(((120, 220, 110), (190, 110, 220), (240, 200, 90), (110, 190, 230))):
        r.forma([(12 + i * 4, 64), (14 + i * 4, 64), (14 + i * 4, 69), (12 + i * 4, 69)], col, "_ampolla_maletin%d" % i, suave=False)
    r.trazo([(10, 70), (28, 70)], 1, mezcla(CUERO, (0, 0, 0), 0.4), "_borde_maletin")
    r.forma([(47, 34), (50, 34), (51, 41), (46, 41)], (150, 230, 140), "ampolla", suave=False); r.forma([(47, 32), (50, 32), (50, 34), (47, 34)], CUERO, "_tapon", suave=False)
    mano(r, (18, 66), (8, 68), SAPO, "mano_i")
    mano(r, (48, 42), (54, 52), SAPO, "mano_d")
    for (x, y, rr) in ((50, 28, 2), (46, 24, 2.5), (51, 20, 2), (47, 15, 1.5)): r.bola(x, y, rr, rr, MIASMA, "_miasma%d" % y, grano=0)
    resplandor(r, 48, 30, 10, (150, 230, 120), 0.3, salvo=("ampolla",))
    return r

def umbral():
    """Custodia Aldenvar (Dolbred, Colegio del Umbral): una anciana alta y seria. La armadura de tiras de pergamino rúnico
    superpuestas, cada una con sus runas violetas; la trenza gris larga; y el grimorio grande embrazado como un escudo, con
    el círculo de runas encendido en la tapa. La otra mano sostiene la vara de mando."""
    r = Retrato(hexc(OJOS["umbral"])); r.fuerte += ("grimorio", "vara")
    PERG = (220, 206, 170); PERG_O = (170, 150, 112); RUNA = (190, 140, 255); CANA = (190, 188, 184); TOGA = (80, 66, 130)
    torso_v(r, 30, 46, 18, 12, TOGA, "torso")
    # las tiras de pergamino superpuestas, con sus runas
    for i, y in enumerate(range(50, 76, 5)):
        r.forma([(14 - i % 2, y), (46 + i % 2, y), (45, y + 5), (15, y + 5)], PERG if i % 2 == 0 else mezcla(PERG, PERG_O, 0.4), "pergamino%d" % i, suave=False)
        r.trazo([(15, y + 5), (45, y + 5)], 1, PERG_O, "_borde_perg%d" % i)
        for x in range(18 + (i % 2) * 3, 44, 6): r.pon(x, y + 2, RUNA, "_runa%d" % i); r.pon(x + 1, y + 3, RUNA, "_runa%d" % i)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="sereno")
    for (x, y) in ((25, 39), (35, 39), (24, 35), (36, 35), (23, 28), (37, 28)): r.pon(x, y, mezcla(PIEL, (40, 24, 20), 0.35), "_arruga")
    r.forma([(22, 26), (22, 19), (26, 15), (34, 15), (38, 19), (38, 26), (35, 22), (25, 22)], CANA, "pelo", suave=False)
    # la capucha blanca de su retrato del juego, que enmarca la cara y cae sobre los hombros; la trenza asoma por delante
    r.forma([(12, 58), (15, 48), (17, 32), (21, 20), (30, 14), (39, 20), (43, 32), (45, 48), (48, 58), (38, 54), (38, 30), (30, 22), (22, 30), (22, 54)], BLANCO, "capucha", suave=False)
    r.trazo([(22, 30), (30, 22), (38, 30)], 1, (190, 140, 255), "_ribete_runas")
    r.trazo([(37, 34), (39, 44), (38, 54)], 3, CANA, "trenza")
    for y in (38, 44, 50): r.pon(38, y, mezcla(CANA, (0, 0, 0), 0.35), "_cruce_trenza")
    # los brazos; la vara y el grimorio; luego la mano de la vara
    brazo(r, (12, 53), (6, 64), (18, 62), TOGA, "brazo_i", ancho=7)
    brazo(r, (48, 53), (55, 62), (49, 50), TOGA, "brazo_d", ancho=7)
    r.trazo([(50, 76), (50, 12)], 2, (110, 90, 70), "vara"); r.bola(50, 10, 3, 3, RUNA, "vara_cristal", grano=0); r.pon(49, 9, (240, 230, 255), "vara_cristal")
    mano(r, (49, 50), (55, 62), PIEL, "mano_d")
    r.forma([(4, 52), (28, 52), (28, 74), (4, 74)], (90, 50, 60), "grimorio", suave=False)
    r.trazo([(4, 52), (4, 74)], 2, ORO_O, "_lomo"); r.trazo([(5, 52), (27, 52)], 1, ORO, "_canto")
    for k in range(16):
        a = k * math.pi / 8; r.pon(16 + math.cos(a) * 7, 63 + math.sin(a) * 7, RUNA, "_circulo")
    for (x, y) in ((16, 58), (13, 63), (19, 63), (16, 68), (16, 63)): r.pon(x, y, RUNA, "_runa_tapa")
    resplandor(r, 16, 63, 11, (190, 140, 255), 0.3, salvo=("_circulo", "_runa_tapa"))
    return r

def vigilante():
    """El Vigilante (Santos de Asmodeo, Custodio de la Catedral de la Vigilia): la armadura blanca sin rostro (el yelmo
    liso, solo una rendija de luz), las seis alas de metal plegadas detrás, tres a cada lado, y la espada de llama de pie
    delante, agarrada a dos manos."""
    r = Retrato(hexc(OJOS["vigilante"])); r.fuerte += ("espada",)
    ALA = (214, 210, 198); ALA_S = (160, 154, 140); LLAMA = (255, 190, 90)
    # las seis alas de metal plegadas, tres a cada lado, escalonadas
    for lado in (-1, 1):
        for i in range(3):
            X = lambda d: 30 + lado * d
            top = 8 + i * 10
            r.forma([(X(14), 50), (X(18 + i * 3), top), (X(24 + i * 3), top + 4), (X(26 + i * 2), top + 22), (X(18), 58)], mezcla(ALA, (0, 0, 0), 0.08 * i), "ala%d%d" % (lado, i), suave=False)
            for k in range(3): r.linea((X(18 + i * 3 + k * 2), top + 4 + k * 4), (X(17 + k), 52), ALA_S, "_pluma%d%d%d" % (lado, i, k))
            r.trazo([(X(18 + i * 3), top), (X(24 + i * 3), top + 4)], 1, ORO, "_filo_ala%d%d" % (lado, i))
    torso_v(r, 30, 45, 18, 13, ACERO_B, "coraza")
    # el tabardo rojo de su retrato del juego, con la cruz de oro
    r.forma([(23, 76), (23, 50), (37, 50), (37, 76)], ROJO, "tabardo", suave=False)
    r.trazo([(30, 52), (30, 74)], 2, ORO, "_cruz_v"); r.trazo([(25, 58), (35, 58)], 2, ORO, "_cruz_h")
    gorjal(r, 30, 38, 48, 7, 13, ACERO_B)
    # el yelmo liso, sin rostro: solo la rendija de luz
    r.forma([(20, 42), (20, 22), (23, 15), (30, 12), (37, 15), (40, 22), (40, 42), (30, 45)], ACERO_B, "yelmo", suave=False)
    r.trazo([(24, 17), (22, 24)], 1, (250, 252, 255), "_brillo")
    r.trazo([(24, 28), (36, 28)], 1, hexc(OJOS["vigilante"]), "ojos")
    resplandor(r, 30, 28, 7, (255, 240, 180), 0.25, salvo=("ojos",))
    r.trazo([(30, 13), (30, 44)], 1, mezcla(ACERO_B, (0, 0, 0), 0.12), "_cresta_yelmo")
    for k in range(20):
        a = k * math.pi / 10; r.pon(30 + math.cos(a) * 11, 8 + math.sin(a) * 3, ORO, "halo")
    # los brazos; la espada de llama de pie delante; luego las manos
    brazo(r, (13, 52), (9, 64), (27, 60), ACERO_B, "brazo_i", ancho=8)
    brazo(r, (47, 52), (51, 64), (33, 63), ACERO_B, "brazo_d", ancho=8)
    r.trazo([(30, 58), (30, 76)], 3, CUERO, "_puno_espada")
    r.trazo([(22, 57), (38, 57)], 2, ORO, "espada_cruz")
    r.trazo([(30, 56), (30, 30)], 3, ACERO_B, "espada")
    for (x, y) in ((28, 52), (32, 47), (28, 42), (32, 37), (29, 32), (31, 29)): r.pon(x, y, LLAMA, "_llama_hoja"); r.pon(x, y - 1, (255, 230, 150), "_llama_hoja")
    resplandor(r, 30, 42, 10, (255, 190, 90), 0.3, salvo=("espada", "_llama_hoja"))
    mano(r, (30, 61), (9, 64), ACERO, "manopla_i", guante=True)
    mano(r, (30, 65), (51, 64), ACERO, "manopla_d", guante=True)
    return r

def genichiro():
    """Genichiro Nakamuro (Seosan, Escuela del Río Rojo), según la referencia del usuario: un dragón de oriente rojo, de
    frente. Las astas rojo oscuro que se ramifican, la melena blanca larga que cae a los dos lados, los bigotes largos, el
    hocico de escamas con los colmillos, un ojo amarillo y el otro cerrado por una cicatriz; el cuerpo de serpiente rojo
    con las placas claras del vientre."""
    r = Retrato(hexc(OJOS["genichiro"])); r.fuerte += ("asta", "hocico")
    ROJO_D = (176, 40, 34); ROJO_O = (110, 24, 24); ASTA = (110, 30, 30); MELENA = (228, 222, 200); VIENTRE = (214, 120, 100)
    escamas = lambda x, y, k, c: mezcla(c, (60, 10, 10), 0.3) if (x + (y // 2) * 2) % 4 == 0 and y % 2 == 0 else None
    # la melena blanca, como en el dibujo del usuario: un halo de pelo de punta alrededor de la cabeza y, a los dos lados,
    # los mechones largos que caen casi rectos, pegados al cuerpo, hasta abajo
    for k in range(13):
        a = math.pi * (0.95 + 1.1 * k / 12.0)
        r.trazo([(30 + math.cos(a) * 9, 26 + math.sin(a) * 9), (30 + math.cos(a) * (16 + (k % 2) * 3), 26 + math.sin(a) * (15 + (k % 2) * 3))], 2, MELENA, "punta%d" % k)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(10), 22), (X(16), 26), (X(18), 44), (X(19), 76), (X(10), 76), (X(11), 46)], MELENA, "melena%d" % lado, suave=False)
        for k, dx in enumerate((11, 13, 15, 17)):
            r.trazo([(X(dx - 1), 28), (X(dx + (1 if k % 2 else -1)), 50), (X(dx), 76)], 1, mezcla(MELENA, (130, 120, 104), 0.45), "_mechon%d%d" % (lado, k))
        for y in (76, 72): r.pon(X(19), y, MELENA, "_punta_baja%d" % lado)
    # el cuerpo de serpiente con las placas del vientre
    r.forma([(16, 76), (18, 56), (23, 46), (37, 46), (42, 56), (44, 76)], ROJO_D, "cuerpo", suave=False, textura=escamas)
    for y in range(50, 76, 4): r.forma([(24, y), (36, y), (35, y + 3), (25, y + 3)], VIENTRE, "_placa%d" % y, suave=False)
    # las astas que se ramifican
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.trazo([(X(5), 18), (X(10), 8), (X(14), 0)], 2, ASTA, "asta%d" % lado)
        r.trazo([(X(8), 11), (X(15), 8)], 1, ASTA, "asta_r1%d" % lado); r.trazo([(X(11), 5), (X(17), 3)], 1, ASTA, "asta_r2%d" % lado)
    # la cabeza de frente: la frente de escamas, el hocico, los colmillos, la barba blanca
    r.forma([(19, 30), (20, 20), (25, 15), (35, 15), (40, 20), (41, 30), (38, 40), (33, 46), (27, 46), (22, 40)], ROJO_D, "hocico", suave=False, textura=escamas)
    for lado in (-1, 1): r.forma([(30 + lado * 9, 18), (30 + lado * 13, 14), (30 + lado * 11, 22)], ROJO_D, "oreja%d" % lado, suave=False)
    r.forma([(25, 36), (35, 36), (34, 44), (26, 44)], mezcla(ROJO_D, (255, 200, 180), 0.2), "_morro", suave=False)
    for x in (27, 33): r.pon(x, 38, (40, 10, 10), "_ollar")
    r.trazo([(24, 42), (36, 42)], 1, ROJO_O, "_boca")
    for x in (24, 36): r.pon(x, 43, (244, 236, 214), "_colmillo"); r.pon(x, 44, (244, 236, 214), "_colmillo")
    r.forma([(25, 45), (35, 45), (33, 50), (30, 52), (27, 50)], MELENA, "barba", suave=False)
    # un ojo amarillo y el otro cerrado por la cicatriz
    r.ojos([(24, 27)], 2, estilo="fiero")
    r.trazo([(33, 26), (37, 28)], 1, (40, 10, 10), "_ojo_cerrado"); r.trazo([(34, 23), (36, 31)], 1, (230, 180, 170), "_cicatriz")
    # los bigotes largos
    r.trazo([(24, 40), (14, 36), (6, 38), (2, 46)], 1, ROJO_O, "_bigote_i"); r.trazo([(36, 40), (46, 36), (54, 38), (58, 46)], 1, ROJO_O, "_bigote_d")
    return r

def dientesal():
    """Capitana Dientesal (Pelgiria, la voz de Cala Ronca), según la referencia del usuario: la cabeza de pulpo verde agua,
    con los tentáculos que caen como una barba, un ojo rojo encendido y el otro pálido; el tricornio negro con percebes;
    la casaca oscura de cuello alto con percebes en el hombro, los botones y el broche de oro y el cinto."""
    r = Retrato(hexc(OJOS["dientesal"])); r.fuerte += ("tentaculo",)
    PULPO = (100, 170, 170); PULPO_O = (60, 110, 116); CASACA = (56, 42, 36); PERCEBE = (226, 222, 210)
    r.forma([(2, 76), (4, 54), (12, 44), (22, 42), (38, 42), (48, 44), (56, 54), (58, 76)], CASACA, "casaca", suave=False)
    for lado in (-1, 1):
        r.forma([(30 + lado * 4, 44), (30 + lado * 14, 38), (30 + lado * 18, 52), (30 + lado * 12, 76), (30 + lado * 6, 76)], mezcla(CASACA, (0, 0, 0), 0.25), "solapa%d" % lado, suave=False)
        for y in range(56, 76, 5): r.pon(30 + lado * 9, y, ORO, "_boton")
    r.forma([(24, 44), (36, 44), (35, 76), (25, 76)], (40, 54, 48), "chaleco", suave=False)
    r.trazo([(18, 66), (42, 66)], 3, (30, 26, 24), "_cinto"); r.forma([(28, 64), (33, 64), (33, 68), (28, 68)], ORO, "_hebilla", suave=False)
    r.forma([(30, 50), (34, 48), (33, 54)], ORO, "_broche", suave=False)
    for (x, y) in ((10, 50), (13, 47), (8, 54), (12, 55)): r.bola(x, y, 1.4, 1.2, PERCEBE, "_percebe%d%d" % (x, y), grano=0)
    # la cabeza de pulpo y los tentáculos que caen
    r.forma([(20, 32), (20, 22), (24, 17), (36, 17), (40, 22), (40, 32), (36, 36), (24, 36)], PULPO, "cabeza", suave=False)
    for k, x in enumerate((23, 26, 29, 32, 35)):
        largo = 50 + (k % 2) * 6 - abs(k - 2)
        r.trazo([(x, 34), (x + (1 if k % 2 else -1), 42), (x, largo)], lambda t: 2 if t < 0.6 else 1, PULPO if k % 2 else PULPO_O, "tentaculo%d" % k)
        r.pon(x, 40, mezcla(PULPO, (255, 255, 255), 0.4), "_ventosa%d" % k)
    r.trazo([(22, 28), (25, 26)], 1, PULPO_O, "_ceja"); r.trazo([(35, 26), (38, 28)], 1, PULPO_O, "_ceja2")
    r.bola(25, 29, 2, 1.6, (220, 224, 220), "_ojo_palido", grano=0); r.pon(25, 29, (160, 164, 160), "_ojo_palido")
    r.ojos([(34, 29)], 2, estilo="fiero")
    r.trazo([(30, 24), (31, 32)], 1, (170, 130, 190), "_cicatriz")
    tricornio(r, 30, 16, color=(34, 30, 34), ribete=(90, 80, 70))
    for (x, y) in ((22, 16), (36, 13), (40, 18)): r.bola(x, y, 1.4, 1.2, PERCEBE, "_percebe_s%d" % x, grano=0)
    return r

def reinhardt():
    """Reinhardt Shield (Balutia, general de la Legión Negra), según la referencia del usuario: agachado hacia delante, a
    punto de descargar, con la alabarda alzada por encima de la cabeza y agarrada a dos manos (la hoja de oro en media luna
    a la derecha). La cara de tres cuartos, girada a la izquierda: el ceño fruncido, el ojo claro y fiero, la cicatriz roja
    junto al ojo, el pelo cobre corto peinado hacia atrás y la barba cobre cerrada. La armadura negra con los ribetes de oro
    en llama y las hombreras grandes con su cuerno de oro curvo; la capa negra que ondea."""
    r = Retrato(hexc(OJOS["reinhardt"])); r.fuerte += ("alabarda", "alabarda_hoja", "hombrera", "brazo")
    NEGRA = (54, 50, 58); NEGRA_C = (92, 86, 98); COBRE_P = (208, 108, 52); COBRE_O = (150, 70, 36); ORO_C = (250, 214, 120)
    PIEL_R = mezcla(PIEL, (200, 150, 120), 0.2)
    # la capa negra que ondea detrás, a la derecha
    r.forma([(34, 50), (52, 44), (60, 50), (60, 76), (40, 76)], (30, 26, 32), "capa", suave=False)
    # el cuerpo agachado hacia delante: la coraza inclinada con los ribetes de oro en llama
    r.forma([(4, 76), (6, 62), (12, 52), (24, 48), (40, 50), (48, 56), (50, 76)], NEGRA, "coraza", suave=False)
    for pts in (((12, 62), (18, 58), (20, 64), (16, 70)), ((32, 60), (38, 56), (42, 62), (38, 68)), ((22, 74), (28, 68), (34, 74))):
        r.trazo(list(pts), 1, ORO, "_llama%d" % pts[0][0])
    # los brazos alzados por encima de la cabeza (antes que la cabeza, que va delante)
    brazo(r, (10, 54), (3, 34), (16, 14), NEGRA, "brazo_i", ancho=8)
    brazo(r, (44, 52), (52, 32), (36, 12), NEGRA, "brazo_d", ancho=8)
    for (x, y) in ((4, 38), (51, 36)): r.trazo([(x - 2, y), (x + 2, y - 2)], 1, ORO, "_ribete_brazo%d" % x)
    # las hombreras grandes con el cuerno de oro curvo
    for (cx, lado) in ((12, -1), (42, 1)):
        r.forma([(cx - 8, 58), (cx - 9, 50), (cx - 3, 44), (cx + 5, 44), (cx + 9, 49), (cx + 7, 56)], NEGRA, "hombrera%d" % lado, suave=False)
        r.trazo([(cx - 6, 48), (cx, 45), (cx + 6, 46)], 1, NEGRA_C, "_luz_hombrera%d" % lado)
        r.trazo([(cx - 4, 52), (cx + 2, 46), (cx + 8 * lado, 40), (cx + 9 * lado, 35)], 2, ORO, "_cuerno%d" % lado)
    # la alabarda alzada en horizontal por encima de la cabeza, la hoja de oro en media luna a la derecha
    r.trazo([(0, 17), (54, 9)], 2, (40, 36, 40), "alabarda")
    r.forma([(48, 10), (52, 0), (60, 1), (59, 10), (60, 20), (52, 20)], ORO, "alabarda_hoja", suave=False)
    r.forma([(53, 5), (57, 4), (57, 16), (53, 15)], mezcla(ORO, (0, 0, 0), 0.25), "_hueco_hoja", suave=False)
    r.trazo([(59, 2), (60, 18)], 1, ORO_C, "_filo")
    r.forma([(46, 9), (44, 2), (49, 7)], ORO, "alabarda_punta", suave=False)
    mano(r, (16, 14), (3, 34), (74, 68, 78), "manopla_i", ancho=3.2, guante=True)
    mano(r, (36, 12), (52, 32), (74, 68, 78), "manopla_d", ancho=3.2, guante=True)
    # la cabeza de tres cuartos, girada a la izquierda y algo baja: la mandíbula fuerte, la barba, el ceño, la cicatriz
    r.forma([(20, 34), (22, 24), (27, 20), (35, 20), (39, 25), (39, 34), (36, 42), (29, 45), (23, 41)], PIEL_R, "cara", suave=False)
    r.forma([(20, 34), (24, 36), (28, 38), (33, 37), (38, 34), (37, 42), (32, 47), (26, 46), (21, 41)], COBRE_P, "barba", suave=False)
    r.forma([(24, 35), (28, 34), (32, 35), (31, 37), (25, 37)], COBRE_O, "_bigote", suave=False)
    r.trazo([(25, 39), (30, 39)], 1, (110, 50, 40), "_boca")
    r.trazo([(21, 28), (22, 32)], 1, mezcla(PIEL_R, (60, 30, 20), 0.4), "_nariz")
    r.trazo([(22, 26), (27, 28)], 2, COBRE_O, "_ceja_i"); r.trazo([(29, 28), (34, 26)], 2, COBRE_O, "_ceja_d")
    r.ojos([(23, 29), (30, 29)], 2, estilo="fiero")
    r.trazo([(31, 24), (33, 31)], 1, (200, 50, 50), "_cicatriz")
    # el pelo cobre corto, peinado hacia atrás, con los mechones
    r.forma([(22, 25), (22, 19), (27, 14), (35, 13), (42, 16), (44, 22), (41, 26), (38, 22), (32, 20), (26, 21)], COBRE_P, "pelo", suave=False)
    for pts in (((25, 18), (33, 15), (42, 18)), ((27, 21), (35, 18), (43, 22))): r.trazo(list(pts), 1, COBRE_O, "_mechon%d" % pts[0][1])
    r.trazo([(42, 17), (47, 15), (48, 19)], 2, COBRE_P, "_punta_pelo")
    r.forma([(39, 25), (42, 27), (40, 32), (38, 30)], PIEL_R, "oreja", suave=False)
    return r

def rykerd():
    """Rykerd, el Imperdonable (Hijos del Acero), según las referencias del usuario: detrás, el aro rojo; las alas que son
    brazos largos con un nudo en espiral en la muñeca y los dedos larguísimos que cuelgan; la cara ancha y pálida, de
    simio león, con la cresta de placas en llama de puntas rojas, los ojos amarillos de pupila roja que no parpadean y la
    boca enorme abierta, de labios morados y colmillos; el cuello largo de pelo; el pecho amarillo pálido con los huecos
    oscuros en óvalo."""
    r = Retrato(hexc(OJOS["rykerd"])); r.fuerte += ("cabeza", "brazo_ala")
    CREMA = (240, 232, 218); PELO = (200, 182, 168); PECHO = (232, 212, 146); HUECO = (90, 60, 90); ALA = (150, 120, 92); ALA_O = (96, 74, 58)
    LABIO = (140, 110, 186); BOCA = (60, 30, 60); CRESTA = (226, 112, 74)
    # el aro rojo detrás de la cabeza
    for k in range(48):
        a = k * math.pi / 24; r.pon(30 + math.cos(a) * 17, 22 + math.sin(a) * 17, (210, 40, 40), "_aro")
    # las alas-brazo: suben de los hombros a las esquinas, el nudo en espiral y los dedos que cuelgan
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.trazo([(X(14), 52), (X(20), 34), (X(25), 16)], lambda t: 6 if t < 0.5 else 5, ALA, "brazo_ala%d" % lado)
        r.bola(X(25), 16, 4, 4, ALA, "nudo%d" % lado, grano=0)
        for rr in (3, 1.5): r.bola(X(25), 16, rr, rr, ALA_O, "_espiral%d%d" % (lado, rr), grano=0)
        for k, (dx, dy) in enumerate(((29, 40), (26, 46), (22, 38))):
            r.trazo([(X(25 + k), 19), (X(dx), dy)], lambda t: 2 if t < 0.6 else 1, ALA_O, "dedo%d%d" % (lado, k))
    # el pecho amarillo pálido con los huecos oscuros
    torso_v(r, 30, 50, 22, 16, PECHO, "pecho")
    for (x, y, rx) in ((22, 58, 3), (38, 58, 3), (16, 64, 3), (44, 64, 3), (24, 70, 4), (36, 70, 4), (30, 62, 2)):
        r.bola(x, y, rx, 1.6, HUECO, "_hueco%d%d" % (x, y), grano=0)
    # el cuello largo de pelo
    r.forma([(22, 52), (23, 38), (37, 38), (38, 52), (30, 56)], PELO, "cuello_r", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (120, 100, 96), 0.35) if (x * 2 + y) % 5 == 0 else None)
    # la cresta de placas en llama alrededor de la cabeza
    for k in range(9):
        a = math.pi * (1.05 + 0.9 * k / 8.0)
        bx, by = 30 + math.cos(a) * 11, 22 + math.sin(a) * 11
        tx, ty = 30 + math.cos(a) * 17, 22 + math.sin(a) * 17
        r.forma([(bx - 2, by + 1), (tx, ty), (bx + 2, by + 1)], CRESTA if k % 2 else mezcla(CRESTA, CREMA, 0.4), "cresta%d" % k, suave=False)
    # la cara ancha de simio león
    r.forma([(18, 26), (20, 16), (26, 11), (34, 11), (40, 16), (42, 26), (40, 36), (34, 42), (26, 42), (20, 36)], CREMA, "cabeza", suave=False)
    r.trazo([(30, 12), (30, 20)], 1, mezcla(CREMA, (120, 90, 80), 0.3), "_frente")
    for cx in (25, 35):
        r.bola(cx, 23, 2.6, 2.2, (60, 30, 30), "_cuenca%d" % cx, grano=0)
    r.ojos([(24, 23), (34, 23)], 2, estilo="abierto")
    for cx in (25, 35): r.pon(cx, 23, (200, 40, 30), "_pupila")
    # la boca enorme abierta, los labios morados y los colmillos
    r.forma([(22, 29), (38, 29), (36, 39), (30, 41), (24, 39)], LABIO, "labios", suave=False)
    r.forma([(24, 31), (36, 31), (34, 37), (30, 39), (26, 37)], BOCA, "boca", suave=False)
    for x in range(25, 36, 2): r.pon(x, 31, (244, 240, 230), "_colmillo"); r.pon(x, 32, (244, 240, 230), "_colmillo")
    for x in (26, 34): r.pon(x, 36, (244, 240, 230), "_colmillo_bajo"); r.pon(x, 35, (244, 240, 230), "_colmillo_bajo")
    return r

# el fuego de Brasalba: guardar() apaga y reduce los colores; para que las llamas no salgan pardas, se repintan con su
# color vivo encima del PNG ya guardado (solo los píxeles de llama)
FUEGO = {"melena", "_lengua", "_llama", "_grieta", "_mota"}
def avivar_fuego(r, ruta):
    from PIL import Image
    im = Image.open(ruta).convert("RGBA"); p = im.load()
    for (x, y), (c, pz) in r.px.items():
        if 0 <= x < 60 and 0 <= y < 76 and any(pz.startswith(f) for f in FUEGO) and p[x, y][3]: p[x, y] = c + (255,)
    im.save(ruta)

TROPAS = [("mano_de_oro", "Mano de Oro", mano_de_oro), ("engranaje", "Engranaje", engranaje), ("brasa", "Brasalba", brasa),
          ("humores", "Verruguilla", humores), ("umbral", "Aldenvar", umbral), ("vigilante", "Vigilante", vigilante),
          ("genichiro", "Genichiro", genichiro), ("dientesal", "Dientesal", dientesal), ("reinhardt", "Reinhardt", reinhardt), ("rykerd", "Rykerd", rykerd)]
NO_TOCAR = {"genichiro", "reinhardt", "mano_de_oro", "engranaje", "brasa", "humores", "umbral", "vigilante", "dientesal", "rykerd"}   # genichiro y reinhardt: maqueta del usuario; el resto: heroes_busto.py   # sacados de la maqueta del usuario (retoques-de-una-vez/heroes/): no se regeneran
TONO_TROPA = {"mano_de_oro": "tostado", "engranaje": "claro", "brasa": "claro", "humores": "claro", "umbral": "rosado", "vigilante": "claro",
              "genichiro": "claro", "dientesal": "oliva", "reinhardt": "rosado", "rykerd": "claro"}

if __name__ == "__main__":
    correr(sys.modules[__name__], TROPAS, CARPETA, OJOS, TONO_TROPA, "heroes_a_mano.png", NO_TOCAR)
    from faccion_comun import DEST
    if not [a for a in sys.argv[1:] if not a.startswith("-")] or "brasa" in sys.argv:
        avivar_fuego(brasa(), os.path.join(DEST, CARPETA, "brasa.png"))
