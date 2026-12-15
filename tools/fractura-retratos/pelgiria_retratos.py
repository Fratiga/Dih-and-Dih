"""Hermandad de Cala Ronca (Pelgiria), a mano. Piratas del archipiélago: verde azulado del mar y azul marino, camisas
crudas y a rayas, pañuelos rojos, cuero, latón y pólvora. Mismo método que las demás facciones:
- caras tapadas o en sombra (pañuelos al cuello subidos, tricornios, capuchas enceradas);
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
- las manos agarran; torsos con esquinas.
Uso: python pelgiria_retratos.py [clave ...]   (escribe en assets/fractura/retratos/pelgiria/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import Retrato, mezcla, hexc
from nikaalia_retratos import cuello, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
from dolbred_retratos import cara_neutra, motas, TONOS
from compania_retratos import panuelo, morrion
from faccion_comun import correr

CARPETA = "pelgiria"
OJO = "#8ff4ea"
CLAVES = ("guerrero", "cazador", "arcanista", "paladin", "picaro", "barrilero", "tortuga", "cirujano", "lider", "piquero")
OJOS = {k: OJO for k in CLAVES}
OJOS.update({"barrilero": "#ffb060", "tortuga": "#f0e080"})

PIEL = TONOS["tostado"]
MAR = (54, 160, 168); MARINO = (30, 52, 70); ROJO = (172, 52, 44); CRUDO = (222, 210, 184); CUERO = (112, 76, 50); CUERO_O = (70, 48, 34)
NEGRO = (40, 36, 42); LATON = (206, 164, 82); ACERO = (170, 174, 184); ACERO_B = (214, 218, 224); MADERA = (126, 90, 56); MADERA_O = (84, 58, 38)

def rayas(x, y, k, c):
    return MAR if y % 4 < 2 else None

def pañoleta(r, cx, top, color=ROJO, pieza="pañoleta"):
    """pañuelo atado a la cabeza, con el nudo y las puntas a un lado"""
    r.forma([(cx - 9, top + 8), (cx - 8, top + 2), (cx - 3, top - 1), (cx + 4, top - 1), (cx + 9, top + 3), (cx + 9, top + 8)], color, pieza, suave=False,
            textura=lambda x, y, k, c: mezcla(c, (255, 255, 255), 0.35) if (x * 3 + y * 5) % 11 == 0 else None)
    r.trazo([(cx + 9, top + 6), (cx + 13, top + 10), (cx + 14, top + 15)], 2, color, pieza + "_punta")

def tricornio(r, cx, top, color=NEGRO, ribete=LATON, pieza="tricornio"):
    """tricornio: el ala doblada en tres picos, con el ribete"""
    r.forma([(cx - 15, top + 7), (cx - 8, top + 1), (cx, top - 2), (cx + 8, top + 1), (cx + 15, top + 7), (cx + 6, top + 9), (cx, top + 11), (cx - 6, top + 9)], color, pieza, suave=False)
    r.trazo([(cx - 15, top + 7), (cx - 6, top + 9), (cx, top + 11), (cx + 6, top + 9), (cx + 15, top + 7)], 1, ribete, "_" + pieza + "_ribete")
    r.forma([(cx - 7, top + 3), (cx - 6, top - 4), (cx, top - 6), (cx + 6, top - 4), (cx + 7, top + 3)], color, pieza + "_copa", suave=False)

def sombra_ala(r, cx, y, ancho=7):
    r.forma([(cx - ancho, y), (cx + ancho, y), (cx + ancho, y + 3), (cx - ancho, y + 3)], (40, 34, 34), "_sombra_ala", suave=False)

# ---------------- las tropas ----------------
def guerrero():
    """Marinero de abordaje (12 de vida, 2 de defensa: firme), saltando al abordaje: la camisa a rayas con las mangas
    remangadas, el chaleco abierto, la faja roja a la cintura, el pañuelo en la cabeza con las puntas al viento y otro en
    la boca, el aro en la oreja. El sable alzado por encima de la cabeza, con el brazo entero (el codo abierto hacia el
    borde y el puño arriba), y la rodela delante, embrazada en el otro antebrazo, con su bloca y el borde mellado."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("sable", "rodela")
    # el cuerpo: la camisa a rayas, el chaleco abierto encima y la faja roja
    r.forma([(6, 76), (7, 60), (13, 51), (22, 47), (38, 47), (47, 51), (53, 60), (54, 76)], CRUDO, "torso", suave=False, textura=rayas)
    for lado in (-1, 1):
        r.forma([(30 + lado * 4, 48), (30 + lado * 13, 50), (30 + lado * 16, 58), (30 + lado * 14, 76), (30 + lado * 5, 76)], CUERO, "chaleco%d" % lado, suave=False)
        r.trazo([(30 + lado * 4, 48), (30 + lado * 5, 76)], 1, mezcla(CUERO, (255, 230, 190), 0.3), "_ribete%d" % lado)
    r.forma([(13, 64), (47, 64), (47, 69), (13, 69)], ROJO, "faja", suave=False)
    r.trazo([(40, 69), (43, 76)], 2, ROJO, "_punta_faja")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="fiero")
    panuelo(r, 30, 33, MARINO, ancho=8)
    pañoleta(r, 30, 20)
    r.pon(37, 32, LATON, "_aro"); r.pon(37, 33, LATON, "_aro")
    # los brazos primero; luego el sable y la rodela; luego las manos
    MANGA = CRUDO
    brazo(r, (46, 53), (57, 40), (49, 22), MANGA, "brazo_d", ancho=7)
    brazo(r, (14, 53), (4, 62), (15, 66), MANGA, "brazo_i", ancho=7)
    r.trazo([(49, 20), (46, 9), (40, 2)], lambda t: 3 if t < 0.5 else 2, ACERO_B, "sable")
    r.trazo([(46, 21), (53, 21)], 2, LATON, "_guarda"); r.trazo([(53, 21), (54, 25)], 1, LATON, "_guarda")
    mano(r, (49, 22), (57, 40), PIEL, "mano_d")
    # la rodela, embrazada: el puño cierra la manija detrás de la bloca y asoma por el borde, con el antebrazo que entra
    r.bola(22, 64, 8, 8, ACERO, "rodela", grano=0); r.bola(22, 64, 2.5, 2.5, LATON, "_umbo", grano=0)
    import math as _m
    for k in range(16):
        a = k * 3.14159 / 8
        r.pon(22 + _m.cos(a) * 7.5, 64 + _m.sin(a) * 7.5, mezcla(ACERO, (255, 255, 255), 0.3) if k % 3 else (60, 60, 66), "_borde_rodela")
    r.trazo([(17, 59), (20, 57)], 1, ACERO_B, "_brillo_rodela")
    mano(r, (14, 66), (4, 62), PIEL, "mano_i")
    return r

def cazador():
    """Arcabucero de cubierta (a distancia: dinámico): tricornio, pañuelo al cuello subido y el arcabuz largo cruzado en
    diagonal, recién disparado: la boca arriba a la derecha echa humo."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("arcabuz", "arcabuz_culata")
    torso_recto(r, 30, 47, 16, MARINO, "torso", caida=4, cuello=5)
    for lado in (-1, 1): r.trazo([(30 + lado * 3, 48), (30 + lado * 5, 76)], 1, LATON, "_botones%d" % lado)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="entornado")
    panuelo(r, 30, 33, ROJO, ancho=8)
    tricornio(r, 30, 21)
    sombra_ala(r, 30, 29)
    r.ojos([(26, 31), (32, 31)], 2, estilo="entornado")
    # el arcabuz en diagonal: la culata abajo a la izquierda, el cañón largo hasta arriba a la derecha
    brazo(r, (14, 54), (10, 66), (26, 62), MARINO, "brazo_i", ancho=7)
    brazo(r, (46, 54), (52, 64), (42, 45), MARINO, "brazo_d", ancho=7)
    r.forma([(8, 74), (12, 66), (24, 60), (26, 64), (14, 76)], MADERA, "arcabuz_culata", suave=False)
    r.trazo([(24, 62), (40, 50)], 3, MADERA, "arcabuz_caja")
    r.trazo([(24, 61), (58, 16)], 2, ACERO, "arcabuz")
    r.pon(58, 16, NEGRO, "arcabuz"); r.pon(30, 58, LATON, "_llave"); r.pon(31, 57, LATON, "_llave")
    for (x, y) in ((59, 13), (57, 10), (59, 7), (56, 5), (58, 2)): r.pon(x, y, (200, 196, 190), "_humo")
    mano(r, (27, 61), (10, 66), PIEL, "mano_i", guante=True)
    mano(r, (42, 45), (52, 64), PIEL, "mano_d", guante=True)
    return r

def arcanista():
    """Cañonero (a distancia y de pólvora: dinámico, con el fuego de la mecha). Su brazo derecho es un cañón, como el brazo
    tesla del Artificiero de Nernib, y apunta con él a la pantalla, a tres cuartos para que se lea entero: el tubo de
    bronce atado al antebrazo con sus abrazaderas y anillos, que sube del codo en diagonal hacia arriba a la izquierda
    hasta la boca negra, echando humo; la mecha chisporrotea en el oído, junto al codo. La otra mano sostiene el cañón por
    debajo, a media caña, para aguantar el peso.
    Chaleco, gorro de lana y pañuelo en la boca."""
    r = Retrato(hexc(OJOS["arcanista"])); r.fuerte += ("cañon_brazo", "botafuego", "brocal")
    torso_recto(r, 30, 47, 16, CRUDO, "torso", caida=4, cuello=5)
    r.forma([(14, 76), (15, 52), (24, 48), (36, 48), (45, 52), (46, 76)], MAR, "chaleco", suave=False)
    r.trazo([(14, 66), (46, 66)], 2, CUERO_O, "_cinto")
    for x in (20, 24, 28): r.forma([(x, 67), (x + 2, 67), (x + 2, 71), (x, 71)], (80, 70, 60), "_saquete%d" % x, suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="abierto")
    panuelo(r, 30, 33, MARINO, ancho=8)
    r.forma([(21, 26), (21, 19), (25, 14), (35, 14), (39, 19), (39, 26)], ROJO, "gorro", suave=False)
    r.trazo([(21, 25), (39, 25)], 2, mezcla(ROJO, (0, 0, 0), 0.3), "_vuelta_gorro")
    # el brazo cañón: del codo derecho sube en diagonal hacia arriba a la izquierda, apuntando; la otra mano lo sostiene por
    # debajo, a media caña, para aguantar el peso; la mecha chisporrotea en el oído, junto al codo
    HOMBRO, CODO, BOCA = (45, 51), (42, 61), (7, 36)
    brazo(r, (15, 52), (9, 62), (22, 52), CRUDO, "brazo_i", ancho=7)
    brazo(r, HOMBRO, (50, 60), CODO, CRUDO, "brazo_d", ancho=8)
    ux, uy = BOCA[0] - CODO[0], BOCA[1] - CODO[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L; vx, vy = -uy, ux
    tubo = [(CODO[0] + vx * 5, CODO[1] + vy * 5), (BOCA[0] + vx * 5.5, BOCA[1] + vy * 5.5), (BOCA[0] - vx * 5.5, BOCA[1] - vy * 5.5), (CODO[0] - vx * 5, CODO[1] - vy * 5)]
    r.forma(tubo, LATON, "cañon_brazo", suave=False)
    for t in (0.12, 0.45, 0.8):
        cx, cy = CODO[0] + ux * L * t, CODO[1] + uy * L * t
        r.trazo([(cx + vx * 5.5, cy + vy * 5.5), (cx - vx * 5.5, cy - vy * 5.5)], 2, mezcla(LATON, (0, 0, 0), 0.35), "_anillo%d" % int(t * 100))
    for t in (0.25, 0.32):
        cx, cy = CODO[0] + ux * L * t, CODO[1] + uy * L * t
        r.trazo([(cx + vx * 5.5, cy + vy * 5.5), (cx - vx * 5.5, cy - vy * 5.5)], 1, CUERO_O, "_abrazadera%d" % int(t * 100))
    r.bola(BOCA[0], BOCA[1], 5, 6, mezcla(LATON, (255, 255, 255), 0.15), "brocal", grano=0)
    r.bola(BOCA[0], BOCA[1], 3, 3.5, (20, 16, 18), "_boca", grano=0)
    for (x, y, rr) in ((4, 28, 2), (8, 25, 2.5), (5, 21, 2), (9, 18, 1.5)): r.bola(x, y, rr, rr, (196, 192, 186), "_humo%d" % y, grano=0)
    oido = (CODO[0] + ux * 5 + vx * 4, CODO[1] + uy * 5 + vy * 4)
    r.trazo([oido, (oido[0] + 2, oido[1] - 4)], 1, (60, 50, 40), "_mecha")
    for (dx, dy, c) in ((2, -5, (255, 220, 120)), (3, -5, (255, 170, 70)), (2, -6, (255, 140, 60)), (4, -7, (255, 200, 90))): r.pon(oido[0] + dx, oido[1] + dy, c, "_brasa")
    resplandor(r, oido[0] + 2, oido[1] - 5, 7, (255, 170, 80), 0.35, salvo=("_brasa",))
    mano(r, (22, 53), (9, 62), PIEL, "mano_i")
    return r

def paladin():
    """Jinete de escudonte (el más pesado: 16 de vida y 4 de defensa): la composición de los jinetes. Detrás, el jinete con
    morrión y pañuelo, dentro del castillete de tablas; delante, la cabeza de la tortuga gigante, ganchuda y vieja, y el
    borde del caparazón."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("chuzo", "cabeza_t")
    VERDE = (100, 130, 92); VERDE_O = (58, 80, 60); PLACA = (138, 116, 74); PANZA = (214, 196, 140)
    r.trazo([(6, 76), (6, 0)], 2, MADERA, "chuzo"); r.forma([(5, 5), (6, 0), (7, 5)], ACERO_B, "chuzo_punta", suave=False)
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], MARINO, "cuerpo", suave=False)
    cuello(r, 20, 36, 46, 4, PIEL)
    cara_neutra(r, 20, 20, ancho=7)
    panuelo(r, 20, 31, ROJO, ancho=8)
    morrion(r, 20, 22)
    brazo(r, (8, 50), (2, 46), (7, 40), MARINO, "brazo", ancho=6); mano(r, (6, 39), (2, 46), PIEL, "mano", guante=True)
    # el castillete: la baranda de tablas a la altura del pecho
    r.forma([(0, 76), (0, 56), (3, 56), (3, 53), (8, 53), (8, 56), (24, 56), (24, 53), (29, 53), (29, 56), (40, 56), (40, 76)], MADERA, "castillete", suave=False,
            textura=lambda x, y, k, c: MADERA_O if x % 5 == 0 else None)
    # el borde del caparazón abajo
    r.forma([(0, 76), (2, 70), (20, 66), (44, 66), (56, 72), (58, 76)], VERDE_O, "caparazon", suave=False,
            textura=lambda x, y, k, c: PLACA if (x + y) % 11 in (0, 1) or (x - y) % 13 in (0, 1) else None)
    # la cabeza de la tortuga, delante a la derecha, mirando a la izquierda
    r.forma([(60, 76), (46, 76), (44, 62), (48, 50), (60, 46)], VERDE, "cuello_t", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.25) if (x + y * 2) % 7 == 0 else None)
    r.forma([(28, 44), (30, 36), (36, 31), (46, 30), (54, 33), (57, 40), (54, 48), (46, 52), (36, 53), (30, 50)], VERDE, "cabeza_t", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (30, 40, 30), 0.3) if (x % 6 == 0 and y % 5 == 0) else None)
    r.forma([(27, 43), (35, 43), (39, 46), (36, 50), (30, 51), (26, 47)], (196, 184, 116), "pico", suave=False)
    r.trazo([(27, 47), (34, 47), (40, 49)], 1, VERDE_O, "_boca_t")
    r.bola(40, 39, 3.5, 3, VERDE_O, "_cuenca", grano=0)
    r.trazo([(36, 35), (44, 35)], 1, mezcla(VERDE, (255, 255, 255), 0.3), "_ceja")
    r.ojos([(39, 39)], 3, gesto=False)
    return r

def picaro():
    """Contrabandista (movimiento 4: ágil): delgado, la capa encerada con la capucha y la cara en sombra, inclinado hacia
    delante; el farol ciego en una mano echando su rayo de luz y el puñal en la otra."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("puñal", "farol")
    CAPA = (64, 74, 66)
    r.forma([(10, 76), (14, 56), (22, 49), (32, 47), (42, 50), (48, 60), (50, 76)], CAPA, "capa", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (255, 255, 255), 0.22) if (x - y) % 9 == 0 and k <= 1 else None)
    r.off = (-2, 3)
    r.forma([(16, 48), (18, 30), (23, 20), (31, 16), (39, 20), (44, 30), (46, 48), (39, 44), (38, 29), (31, 24), (24, 29), (23, 44)], CAPA, "capucha", suave=False)
    r.forma([(24, 28), (38, 28), (38, 40), (31, 44), (24, 40)], (30, 28, 30), "sombra_cara", suave=False)
    r.ojos([(27, 33), (33, 33)], 2, estilo="astuto")
    r.off = (0, 0)
    # el farol ciego en la izquierda, con su rayo de luz hacia abajo a la izquierda
    for i in range(10):
        for j in range(-i // 3, i // 3 + 1): r.pon(10 - i, 66 + i + j, mezcla((250, 220, 140), (60, 56, 50), i / 10.0), "_rayo")
    brazo(r, (17, 55), (6, 64), (13, 60), CAPA, "brazo_i", ancho=6)
    r.forma([(10, 60), (17, 60), (17, 68), (10, 68)], LATON, "farol", suave=False)
    r.forma([(10, 62), (12, 62), (12, 66), (10, 66)], (255, 226, 150), "_cristal", suave=False)
    mano(r, (14, 59), (6, 64), PIEL, "mano_i", guante=True)
    # el puñal en la derecha, adelantado
    brazo(r, (44, 55), (54, 64), (44, 60), CAPA, "brazo_d", ancho=6)
    r.trazo([(44, 58), (47, 46)], lambda t: 2 if t < 0.5 else 1, ACERO_B, "puñal")
    mano(r, (44, 60), (54, 64), PIEL, "mano_d", guante=True)
    return r

def barrilero():
    """Barrilero (6 de vida: frágil y suicida): flaco, con el barril de pólvora atado a la espalda que asoma ladeado por
    encima del hombro, la mecha encendida chisporroteando, el pañuelo en la boca y las manos en las correas."""
    r = Retrato(hexc(OJOS["barrilero"]))
    # el barril a la espalda, más alto que la cabeza
    # el barril atado a la espalda, ladeado: asoma por encima del hombro derecho, más alto que la cabeza
    r.forma([(30, 44), (36, 8), (40, 4), (56, 6), (58, 10), (54, 46)], MADERA, "barril", suave=False,
            textura=lambda x, y, k, c: MADERA_O if (x * 6 - y) % 7 == 0 else None)
    for (a, b) in (((35, 14), (57, 16)), ((31, 38), (55, 40))): r.trazo([a, b], 2, mezcla(ACERO, (0, 0, 0), 0.3), "_aro%d" % a[1])
    r.forma([(38, 5), (56, 7), (56, 9), (38, 8)], MADERA_O, "_tapa", suave=False)
    r.trazo([(50, 6), (52, 2), (55, 1)], 1, (70, 60, 50), "_mecha")
    for (x, y, c) in ((56, 1, (255, 230, 140)), (57, 1, (255, 170, 70)), (56, 0, (255, 140, 60)), (58, 0, (255, 200, 90))): r.pon(x, y, c, "_chispa")
    resplandor(r, 56, 1, 8, (255, 170, 80), 0.35, salvo=("_chispa",))
    torso_recto(r, 30, 48, 13, CRUDO, "torso", caida=3, cuello=4)
    for lado in (-1, 1): r.trazo([(30 + lado * 9, 48), (30 + lado * 7, 76)], 2, CUERO_O, "correa%d" % lado)
    cuello(r, 30, 41, 49, 3, PIEL)
    cara_neutra(r, 30, 23, ancho=6, gesto="abierto")
    panuelo(r, 30, 34, ROJO, ancho=7)
    pañoleta(r, 30, 21, color=MARINO)
    brazo(r, (18, 53), (14, 66), (21, 60), CRUDO, "brazo_i", ancho=5); mano(r, (21, 59), (14, 66), PIEL, "mano_i")
    brazo(r, (42, 53), (46, 66), (39, 60), CRUDO, "brazo_d", ancho=5); mano(r, (39, 59), (46, 66), PIEL, "mano_d")
    return r

def tortuga():
    """Tortuga de guerra (18 de vida y 4 de defensa, la más pesada), encuadrada entera y grande: de perfil, avanzando hacia
    la izquierda. La cabeza vieja de perfil, entera dentro del cuadro: el cráneo redondeado, el pico ganchudo, la comisura,
    el ojo de lado con su párpado pesado y las arrugas del cuello. El caparazón alto con los escudos, las aletas y, encima,
    el fortín de tablas con su tronera y la bandera."""
    r = Retrato(hexc(OJOS["tortuga"])); r.fuerte += ("cabeza_t", "aleta_d", "fortin")
    VERDE = (104, 134, 96); VERDE_O = (60, 84, 62); ESCUDO = (120, 100, 62); ESCUDO_C = (164, 140, 88); PANZA = (214, 196, 140); PICO = (196, 184, 116)
    r.trazo([(40, 18), (40, 2)], 1, MADERA_O, "_mastil")
    r.forma([(41, 2), (52, 4), (48, 7), (52, 10), (41, 10)], MAR, "bandera", suave=False)
    r.forma([(26, 34), (26, 18), (30, 18), (30, 15), (35, 15), (35, 18), (46, 18), (46, 15), (51, 15), (51, 18), (55, 18), (55, 34)], MADERA, "fortin", suave=False,
            textura=lambda x, y, k, c: MADERA_O if x % 5 == 0 else None)
    r.forma([(37, 23), (43, 23), (43, 28), (37, 28)], (30, 26, 24), "_tronera", suave=False)
    r.trazo([(24, 34), (58, 34)], 2, CUERO_O, "_cinchas")
    r.forma([(52, 62), (59, 64), (60, 72), (54, 70)], VERDE_O, "aleta_t", suave=False)
    r.forma([(14, 62), (16, 48), (24, 38), (37, 33), (50, 36), (58, 44), (60, 56), (59, 64)], ESCUDO, "caparazon", suave=False)
    for (cx, cy) in ((27, 45), (40, 41), (51, 46), (21, 55), (34, 53), (47, 54), (57, 57)):
        r.forma([(cx - 6, cy), (cx - 3, cy - 4), (cx + 3, cy - 4), (cx + 6, cy), (cx + 3, cy + 4), (cx - 3, cy + 4)], ESCUDO_C, "_escudo%d%d" % (cx, cy), suave=False)
    r.forma([(12, 62), (60, 62), (58, 67), (16, 67)], PANZA, "_borde", suave=False, textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.3) if x % 5 == 0 else None)
    r.forma([(18, 66), (30, 66), (28, 72), (16, 76), (8, 76), (12, 71)], VERDE, "aleta_d", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.25) if (x * 2 + y) % 6 == 0 else None)
    # el cuello, con sus arrugas, y la cabeza de perfil entera
    r.forma([(20, 62), (18, 52), (12, 46), (9, 50), (10, 58), (15, 64)], VERDE, "cuello_t", suave=False)
    for (a, b) in (((12, 52), (17, 54)), ((12, 56), (17, 58)), ((13, 60), (17, 61))): r.trazo([a, b], 1, VERDE_O, "_arruga%d" % a[1])
    r.forma([(17, 48), (16, 40), (12, 35), (7, 34), (3, 36), (1, 41), (2, 46), (6, 50), (12, 52)], VERDE, "cabeza_t", suave=True)
    r.forma([(1, 41), (6, 41), (8, 44), (5, 47), (2, 48), (1, 45)], PICO, "pico", suave=False)
    r.pon(2, 48, mezcla(PICO, (0, 0, 0), 0.4), "pico"); r.pon(1, 47, mezcla(PICO, (0, 0, 0), 0.3), "pico")
    r.trazo([(3, 45), (8, 45), (12, 47)], 1, VERDE_O, "_comisura")
    r.forma([(1, 46), (7, 47), (9, 50), (4, 50)], mezcla(VERDE, PANZA, 0.4), "_mandibula", suave=False)
    # el ojo de lado, con el párpado pesado encima
    r.trazo([(6, 37), (11, 38)], 1, VERDE_O, "_parpado")
    r.ojos([(8, 39)], 2, gesto=False)
    r.pon(7, 39, (30, 30, 24), "_borde_ojo"); r.pon(10, 39, (30, 30, 24), "_borde_ojo")
    for (x, y) in ((12, 37), (14, 42), (10, 44)): r.pon(x, y, mezcla(VERDE, (255, 255, 255), 0.2), "_escama_cabeza")
    return r

def cirujano():
    """Cirujano de a bordo (apoyo): pañuelo en la cabeza y otro en la boca, anteojos redondos, el delantal manchado y la
    sierra de amputar alzada."""
    r = Retrato(hexc(OJOS["cirujano"])); r.fuerte += ("sierra",)
    torso_recto(r, 30, 47, 16, CRUDO, "torso", caida=4, cuello=5)
    r.forma([(17, 76), (18, 54), (24, 50), (36, 50), (42, 54), (43, 76)], (196, 186, 160), "delantal", suave=False,
            textura=lambda x, y, k, c: (130, 50, 44) if (x * 7 + y * 3) % 23 == 0 or (x * 5 + y) % 29 == 0 else None)
    r.trazo([(24, 50), (22, 44)], 1, (150, 140, 120), "_tira"); r.trazo([(36, 50), (38, 44)], 1, (150, 140, 120), "_tira")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7)
    panuelo(r, 30, 33, CRUDO, ancho=8)
    pañoleta(r, 30, 20, color=MAR)
    for cx in (25, 33):
        for (dx, dy) in ((-2, 0), (2, 0), (0, -2), (0, 2), (-1, -1), (1, -1), (-1, 1), (1, 1)): r.pon(cx + dx, 31 + dy, LATON, "_anteojos")
    r.ojos([(24, 31), (32, 31)], 2, gesto=False)
    # la sierra alzada en la derecha
    brazo(r, (46, 53), (54, 46), (50, 34), CRUDO, "brazo_d", ancho=7)
    r.forma([(47, 32), (53, 32), (54, 10), (49, 10)], ACERO_B, "sierra", suave=False,
            textura=lambda x, y, k, c: ACERO if x == 49 and y % 2 == 0 else None)
    for y in range(10, 32, 2): r.pon(48, y, ACERO, "sierra")
    r.forma([(48, 32), (53, 32), (53, 38), (48, 38)], MADERA, "sierra_mango", suave=False)
    mano(r, (50, 35), (54, 46), PIEL, "mano_d")
    # la otra mano sostiene la botella de ron, para el paciente o para él
    brazo(r, (14, 53), (8, 64), (18, 66), CRUDO, "brazo_i", ancho=7)
    r.forma([(16, 60), (21, 60), (22, 72), (15, 72)], (70, 100, 60), "botella", suave=False)
    r.forma([(17, 56), (20, 56), (20, 60), (17, 60)], (70, 100, 60), "botella_cuello", suave=False); r.pon(18, 55, CUERO, "_corcho")
    r.trazo([(17, 62), (17, 70)], 1, (150, 190, 130), "_brillo_botella")
    mano(r, (18, 66), (8, 64), PIEL, "mano_i")
    return r

def lider():
    """Capitán de la Hermandad (18 de vida: imponente): casaca larga de vuelta ancha con los galones de latón, tricornio
    con pluma, la cara con el ala echada sobre los ojos y el sable apoyado en el hombro."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("sable",)
    r.forma([(2, 76), (4, 56), (12, 48), (22, 46), (38, 46), (48, 48), (56, 56), (58, 76)], MARINO, "casaca", suave=False)
    for lado in (-1, 1):
        r.forma([(30 + lado * 3, 48), (30 + lado * 12, 50), (30 + lado * 10, 76), (30 + lado * 4, 76)], MAR, "vuelta%d" % lado, suave=False)
        for y in range(54, 76, 5): r.pon(30 + lado * 8, y, LATON, "_boton")
    r.forma([(24, 48), (30, 60), (36, 48)], CRUDO, "_chorrera", suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="astuto")
    r.forma([(23, 38), (37, 38), (35, 44), (30, 46), (25, 44)], (70, 50, 40), "barba", suave=False)
    tricornio(r, 30, 21)
    sombra_ala(r, 30, 29)
    r.ojos([(26, 31), (32, 31)], 2, estilo="astuto")
    r.trazo([(36, 18), (44, 10), (54, 8), (58, 12)], lambda t: 3 if t < 0.6 else 2, CRUDO, "pluma")
    # el sable apoyado en el hombro izquierdo
    r.trazo([(38, 64), (12, 34)], lambda t: 2, ACERO_B, "sable")
    r.forma([(36, 62), (42, 60), (44, 66), (38, 68)], LATON, "_cazoleta", suave=False)
    brazo(r, (48, 52), (50, 66), (40, 65), MARINO, "brazo_d", ancho=8)
    mano(r, (40, 65), (50, 66), PIEL, "mano_d", anillos=1)
    # la izquierda en la culata de la pistola, al cinto
    r.forma([(14, 66), (20, 64), (22, 70), (16, 72)], MADERA, "pistola", suave=False); r.trazo([(20, 66), (28, 64)], 2, ACERO, "pistola_cañon")
    brazo(r, (12, 52), (8, 64), (16, 66), MARINO, "brazo_i", ancho=8)
    mano(r, (16, 66), (8, 64), PIEL, "mano_i")
    return r

def piquero():
    """Abordador de chuzo (11 de vida, 2 de defensa: firme): jubón de cuero, el pañuelo del cuello subido hasta la nariz,
    gorro de lana, y el chuzo de abordaje con su gancho de pie, agarrado a dos manos."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("chuzo",)
    torso_recto(r, 30, 46, 17, CUERO, "torso", caida=4, cuello=5)
    r.trazo([(13, 60), (47, 60)], 1, CUERO_O, "_costura")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="cansado")
    panuelo(r, 30, 33, MAR, ancho=8)
    r.forma([(21, 27), (21, 19), (25, 14), (35, 14), (39, 19), (39, 27)], MARINO, "gorro", suave=False)
    r.trazo([(21, 26), (39, 26)], 2, mezcla(MARINO, (0, 0, 0), 0.3), "_vuelta_gorro")
    brazo(r, (46, 53), (55, 60), (49, 46), CUERO, "brazo_d", ancho=7)
    brazo(r, (14, 53), (22, 70), (45, 66), CUERO, "brazo_i", ancho=7)
    r.trazo([(48, 76), (48, 4)], 2, MADERA, "chuzo")
    r.forma([(47, 6), (48, 0), (49, 6), (48, 8)], ACERO_B, "chuzo_punta", suave=False)
    r.trazo([(49, 10), (53, 9), (54, 12)], 1, ACERO, "_gancho")
    mano(r, (48, 45), (55, 60), PIEL, "mano_d")
    mano(r, (48, 66), (22, 70), PIEL, "mano_i")
    return r

TROPAS = [("guerrero", "Abordaje", guerrero), ("cazador", "Arcabucero", cazador), ("arcanista", "Cañonero", arcanista),
          ("paladin", "Escudonte", paladin), ("picaro", "Contrabandista", picaro), ("barrilero", "Barrilero", barrilero),
          ("tortuga", "Tortuga", tortuga), ("cirujano", "Cirujano", cirujano), ("lider", "Capitan", lider), ("piquero", "Chuzo", piquero)]
NO_TOCAR = {"paladin", "guerrero"}   # retocados por el usuario (paladín 14-dic, marinero 15-dic-2026): no se regeneran
TONO_TROPA = {"guerrero": "tostado", "cazador": "claro", "arcanista": "moreno", "paladin": "oliva", "picaro": "rosado", "barrilero": "claro",
              "tortuga": "claro", "cirujano": "rosado", "lider": "oliva", "piquero": "oscuro"}

if __name__ == "__main__":
    correr(sys.modules[__name__], TROPAS, CARPETA, OJOS, TONO_TROPA, "pelgiria_a_mano.png", NO_TOCAR)
