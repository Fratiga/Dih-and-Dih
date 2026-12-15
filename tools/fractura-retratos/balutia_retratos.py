"""Imperio de Balutia, a mano. Las legiones: rojo de las túnicas y los escudos, hierro de las láminas, bronce de los
yelmos, púrpura de los mandos y el águila de oro. Mismo método que las demás facciones:
- caras en sombra o tapadas por las carrilleras de los yelmos, capuchas de toga, máscaras de jinete;
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
- las manos agarran; torsos con esquinas; los jinetes llevan el caballo del Jinete de Brurland del usuario.
Uso: python balutia_retratos.py [clave ...]   (escribe en assets/fractura/retratos/balutia/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import Retrato, mezcla, hexc
from nikaalia_retratos import cuello, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
from dolbred_retratos import cara_neutra as _cara_neutra, motas, TONOS
def cara_neutra(r, cx, top, **kw):
    kw.setdefault("abre", 1)        # en Balutia, los ojos un píxel más separados a cada lado
    return _cara_neutra(r, cx, top, **kw)
from compania_retratos import panuelo, caballo
from faccion_comun import correr

CARPETA = "balutia"
OJO = "#ffd08a"
CLAVES = ("guerrero", "cazador", "arcanista", "paladin", "picaro", "condenado", "escorpion", "medicus", "lider", "piquero", "jinete", "catafracto", "eco")
OJOS = {k: OJO for k in CLAVES}
OJOS.update({"arcanista": "#ffb060", "eco": "#fff0c0"})

PIEL = TONOS["oliva"]
ROJO = (190, 56, 52); ROJO_O = (112, 32, 36); BRONCE = (198, 150, 78); HIERRO = (160, 164, 174); HIERRO_B = (210, 214, 222)
PURPURA = (112, 52, 108); ORO = (226, 186, 90); TOGA = (178, 174, 166); CUERO = (118, 82, 54); CUERO_O = (78, 54, 38)
BLANCO = (232, 228, 216); MADERA = (124, 90, 58); NEGRO = (34, 30, 32)

def laminas(x, y, k, c):
    """lorica de láminas: cada banda solapa la de abajo; arriba el canto con luz, abajo la sombra que echa sobre la siguiente"""
    f = y % 4
    if f == 0: return mezcla(c, (0, 0, 0), 0.45)
    if f == 1: return mezcla(c, (255, 255, 255), 0.25)
    if f == 3: return mezcla(c, (0, 0, 0), 0.15)
    return None

def escamas(x, y, k, c):
    """cota de escamas de verdad: cada escama es una placa redondeada (4 × 3) que solapa la de debajo, con su canto de luz
    arriba a la izquierda y el borde oscuro abajo; las filas van al tresbolillo"""
    fila = y // 3; xo = (x + (fila % 2) * 2) % 4; yo = y % 3
    if yo == 0: return mezcla(c, (255, 255, 255), 0.3) if xo < 2 else None
    if yo == 1: return mezcla(c, (0, 0, 0), 0.2) if xo == 3 else None
    return mezcla(c, (0, 0, 0), 0.5) if xo in (0, 3) else mezcla(c, (0, 0, 0), 0.25)

def galea(r, cx, top, color=BRONCE, cresta=None, pieza="galea"):
    """yelmo de legión: la copa, el guardanuca y las carrilleras que tapan las mejillas; la sombra del borde sobre los ojos"""
    r.forma([(cx - 11, top + 12), (cx - 10, top + 5), (cx - 5, top), (cx + 5, top), (cx + 10, top + 5), (cx + 11, top + 12)], color, pieza, suave=False)
    r.trazo([(cx - 11, top + 11), (cx + 11, top + 11)], 2, mezcla(color, (0, 0, 0), 0.3), "_" + pieza + "_visera")
    r.forma([(cx - 13, top + 18), (cx - 11, top + 12), (cx - 9, top + 14), (cx - 10, top + 18)], color, pieza + "_nuca_i", suave=False)
    r.forma([(cx + 13, top + 18), (cx + 11, top + 12), (cx + 9, top + 14), (cx + 10, top + 18)], color, pieza + "_nuca_d", suave=False)
    for lado in (-1, 1):   # las carrilleras bajan por los lados de la cara, sin tapar los ojos
        r.forma([(cx + lado * 11, top + 13), (cx + lado * 7, top + 16), (cx + lado * 6, top + 23), (cx + lado * 8, top + 28), (cx + lado * 11, top + 23)], color, pieza + "_carrillera%d" % lado, suave=False)
    r.trazo([(cx - 3, top + 2), (cx - 7, top + 9)], 1, mezcla(color, (255, 255, 255), 0.4), "_" + pieza + "_luz")
    r.trazo([(cx - 9, top + 8), (cx, top + 6), (cx + 9, top + 8)], 1, ORO if color != ORO else BRONCE, "_" + pieza + "_refuerzo")
    for lado in (-1, 1): r.pon(cx + lado * 8, top + 19, ORO if color != ORO else BRONCE, "_" + pieza + "_remache")
    if cresta:   # el penacho de crin, alto y en arco de delante atrás, con las hebras
        r.forma([(cx - 2, top + 1), (cx - 6, top - 6), (cx - 2, top - 12), (cx + 5, top - 13), (cx + 11, top - 9), (cx + 14, top - 2), (cx + 10, top), (cx + 4, top - 6), (cx, top - 3)], cresta, pieza + "_cresta", suave=False,
                textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.3) if (x + y) % 3 == 0 else (mezcla(c, (255, 255, 255), 0.2) if (x + y) % 3 == 1 and k <= 1 else None))
        r.trazo([(cx, top + 1), (cx, top - 3)], 2, ORO, "_" + pieza + "_portapenacho")
    else:
        r.bola(cx, top - 1, 1.8, 1.8, color, pieza + "_pomo", grano=0)

def aguila(r, cx, cy, col=ORO, pieza="_aguila"):
    """el águila de la legión, con las alas abiertas, en pequeño"""
    pts = [(0, -3), (-1, -2), (0, -2), (1, -2), (0, -1), (0, 0), (0, 1), (-1, 2), (1, 2)]
    for d in range(1, 6):
        pts += [(-d, -1 - (d > 3)), (d, -1 - (d > 3)), (-d, 0 - (d > 4)), (d, 0 - (d > 4))]
    for (dx, dy) in pts: r.pon(cx + dx, cy + dy, col, pieza)

def escudo_rect(r, x0, y0, x1, y1, color=ROJO):
    r.forma([(x0, y1), (x0, y0 + 2), (x0 + 2, y0), (x1 - 2, y0), (x1, y0 + 2), (x1, y1)], color, "escudo", suave=False)
    r.trazo([(x0 + 1, y0 + 1), (x1 - 1, y0 + 1)], 1, ORO, "_escudo_borde")
    for x in (x0 + 1, x1 - 1): r.trazo([(x, y0 + 1), (x, y1)], 1, ORO, "_escudo_borde%d" % x)
    cx = (x0 + x1) // 2
    r.bola(cx, (y0 + y1) // 2 + 3, 3, 3, HIERRO, "_umbo", grano=0)
    aguila(r, cx, y0 + 7)

# ---------------- las tropas ----------------
def guerrero():
    """Legionario (12 de vida, 2 de defensa: firme): la lorica de láminas con las hombreras de bandas, el pañuelo rojo al
    cuello, el yelmo con refuerzo de latón; detrás del escudo rojo con el águila y los rayos, la espada corta asoma por el
    borde, de punta, a punto de picar."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("gladius",)
    torso_recto(r, 30, 46, 17, HIERRO, "torso", caida=4, cuello=5)
    r.forma([(13, 76), (14, 54), (46, 54), (47, 76)], HIERRO, "lorica", suave=False, textura=laminas)
    for lado in (-1, 1):
        for i, y in enumerate((47, 50, 53)):
            r.forma([(30 + lado * 9, y), (30 + lado * 18, y + 1), (30 + lado * 19, y + 4), (30 + lado * 10, y + 3)], mezcla(HIERRO, (0, 0, 0), 0.08 * i), "hombrera%d%d" % (lado, i), suave=False)
    r.forma([(21, 46), (39, 46), (37, 52), (30, 54), (23, 52)], ROJO, "panuelo_cuello", suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, ancho=7, gesto="sereno")
    galea(r, 30, 18)
    # la espada asoma por el borde del escudo, de punta, y la mano en el puño
    brazo(r, (46, 54), (56, 62), (46, 66), HIERRO, "brazo_d", ancho=7)
    r.trazo([(42, 64), (34, 56)], lambda t: 3 if t < 0.8 else 1, HIERRO_B, "gladius"); r.trazo([(43, 61), (47, 67)], 2, BRONCE, "_guarda")
    mano(r, (47, 66), (56, 62), PIEL, "mano_d")
    escudo_rect(r, 4, 48, 34, 76)
    for (a, b) in (((8, 66), (13, 61)), ((30, 66), (25, 61))): r.trazo([a, b, (a[0] + (b[0] - a[0]) // 2, b[1] + 3), b], 1, ORO, "_rayo%d" % a[0])
    return r

def cazador():
    """Auxiliar de provincias (a distancia: dinámico): túnica parda, gorro de cuero y un paño en la boca; echa atrás la
    jabalina para lanzarla, el escudo ovalado en el otro brazo y otras dos jabalinas detrás."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("jabalina",)
    TUN = (140, 110, 70)
    r.trazo([(8, 76), (16, 20)], 1, MADERA, "_jabalina_res1"); r.trazo([(11, 76), (19, 22)], 1, MADERA, "_jabalina_res2")
    torso_recto(r, 30, 47, 16, TUN, "torso", caida=4, cuello=5)
    r.trazo([(14, 62), (46, 62)], 2, CUERO_O, "_cinto")
    r.off = (-1, 1)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="fiero")
    panuelo(r, 30, 33, ROJO_O, ancho=8)
    r.forma([(21, 29), (21, 20), (25, 15), (35, 15), (39, 20), (39, 29), (35, 26), (25, 26)], CUERO, "gorro", suave=False)
    r.off = (0, 0)
    # la jabalina echada atrás por encima del hombro derecho, la punta adelante a la izquierda
    r.trazo([(60, 30), (22, 8)], 1, MADERA, "jabalina"); r.forma([(22, 8), (17, 5), (21, 6), (20, 3)], HIERRO_B, "jabalina_punta", suave=False)
    brazo(r, (46, 53), (56, 44), (52, 25), TUN, "brazo_d", ancho=6)
    mano(r, (52, 25), (56, 44), PIEL, "mano_d")
    # el escudo ovalado en la izquierda
    brazo(r, (14, 53), (10, 64), (18, 62), TUN, "brazo_i", ancho=6)
    r.bola(17, 64, 10, 12, (170, 150, 90), "escudo_oval", grano=0)
    r.trazo([(17, 53), (17, 75)], 1, ROJO_O, "_espina"); r.bola(17, 64, 2.5, 2.5, HIERRO, "_umbo", grano=0)
    return r

def arcanista():
    """Pirotecnista del Yunque (de pólvora y fuego: dinámico, con el brillo del fuego): mandil de herrero, la capucha de
    cuero con los anteojos de vidrio ahumado, y el tubo de fuego en las manos echando una lengua de llamas."""
    r = Retrato(hexc(OJOS["arcanista"])); r.fuerte += ("tubo",)
    torso_recto(r, 30, 47, 16, ROJO_O, "torso", caida=4, cuello=5)
    r.forma([(17, 76), (18, 52), (42, 52), (43, 76)], CUERO, "mandil", suave=False, textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.3) if (x * 5 + y * 3) % 17 == 0 else None)
    r.forma([(17, 50), (18, 30), (23, 19), (30, 16), (37, 19), (42, 30), (43, 50), (30, 52)], CUERO_O, "capucha", suave=False)
    r.forma([(23, 27), (37, 27), (37, 32), (23, 32)], (40, 30, 26), "_banda_ojos", suave=False)
    for x in (26, 33): r.bola(x, 29, 2.5, 2, (70, 50, 30), "_cristal%d" % x, grano=0)
    r.ojos([(25, 29), (32, 29)], 2, gesto=False)
    # el tubo de fuego: de la cadera hacia arriba a la derecha, con la llama
    r.trazo([(26, 66), (50, 40)], 3, BRONCE, "tubo")
    r.forma([(20, 70), (26, 62), (30, 66), (24, 74)], MADERA, "tubo_deposito", suave=False)
    # la lengua de fuego: sale ancha de la boca del tubo y se abre hacia arriba a la derecha, blanca por dentro
    r.forma([(50, 40), (52, 34), (56, 26), (60, 18), (60, 30), (57, 38), (53, 42)], (255, 120, 40), "_llama0", suave=False)
    r.forma([(51, 39), (54, 33), (58, 25), (59, 31), (55, 38)], (255, 190, 70), "_llama1", suave=False)
    r.forma([(52, 38), (55, 33), (56, 36)], (255, 244, 190), "_llama2", suave=False)
    for (x, y) in ((58, 14), (55, 20), (60, 10), (53, 26)): r.pon(x, y, (255, 200, 90), "_llama3")
    resplandor(r, 55, 32, 13, (255, 160, 70), 0.35, salvo=("_llama0", "_llama1", "_llama2", "_llama3"))
    brazo(r, (14, 53), (14, 68), (28, 63), ROJO_O, "brazo_i", ancho=7); mano(r, (29, 62), (14, 68), PIEL, "mano_i", guante=True)
    brazo(r, (46, 53), (50, 62), (42, 50), ROJO_O, "brazo_d", ancho=7); mano(r, (42, 50), (50, 62), PIEL, "mano_d", guante=True)
    return r

def paladin():
    """Pretoriano (el más pesado: 16 de vida y 4 de defensa): coraza musculada de bronce, ancha, con las hombreras de
    tiras de cuero; la capa púrpura, el yelmo con el penacho y las carrilleras, y la lanza de pie."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("lanza",)
    r.forma([(1, 76), (2, 56), (10, 47), (22, 45), (38, 45), (50, 47), (58, 56), (59, 76)], PURPURA, "capa", suave=False)
    r.forma([(12, 76), (13, 54), (20, 48), (40, 48), (47, 54), (48, 76)], BRONCE, "coraza", suave=False)
    for (a, b) in (((22, 56), (29, 58)), ((38, 56), (31, 58)), ((24, 64), (29, 66)), ((36, 64), (31, 66))): r.trazo([a, b], 1, mezcla(BRONCE, (0, 0, 0), 0.35), "_musculo%d%d" % a)
    r.trazo([(30, 52), (30, 72)], 1, mezcla(BRONCE, (0, 0, 0), 0.3), "_linea_alba")
    r.bola(30, 55, 3, 3, ORO, "gorgona", grano=0); r.pon(29, 55, (60, 40, 30), "gorgona"); r.pon(31, 55, (60, 40, 30), "gorgona")
    for (x, y) in ((26, 52), (34, 52), (27, 58), (33, 58)): r.pon(x, y, ORO, "_serpiente")
    for lado in (-1, 1):
        for i in range(4):
            x = 30 + lado * (14 + i * 3); r.trazo([(x, 48 + i), (x + lado, 60 + i)], 2, CUERO, "tira%d%d" % (lado, i)); r.pon(x + lado, 59 + i, ORO, "_tachon")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, ancho=7, gesto="sereno")
    galea(r, 30, 18, cresta=PURPURA)
    r.trazo([(52, 76), (52, 4)], 2, MADERA, "lanza"); r.forma([(50, 10), (52, 0), (54, 10), (52, 12)], HIERRO_B, "lanza_punta", suave=False)
    brazo(r, (47, 54), (56, 62), (52, 50), BRONCE, "brazo_d", ancho=8)
    mano(r, (52, 49), (56, 62), PIEL, "mano_d")
    brazo(r, (13, 54), (22, 70), (49, 68), BRONCE, "brazo_i", ancho=8)
    mano(r, (52, 68), (22, 70), PIEL, "mano_i")
    return r

def picaro():
    """Delator de la Corte (movimiento 4: ágil): toga gris con la cabeza cubierta por el pliegue y la cara en sombra, la
    tablilla de cera y el punzón en una mano, y el puñal que asoma de la manga en la otra."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("puñal",)
    r.forma([(12, 76), (15, 56), (22, 49), (32, 47), (42, 50), (47, 58), (48, 76)], TOGA, "toga", suave=False)
    r.trazo([(14, 52), (44, 76)], 3, mezcla(TOGA, (0, 0, 0), 0.25), "_pliegue")
    r.off = (-2, 3)
    r.forma([(16, 48), (18, 30), (23, 20), (31, 16), (39, 20), (44, 30), (46, 48), (39, 44), (38, 29), (31, 24), (24, 29), (23, 44)], TOGA, "capucha", suave=False)
    r.forma([(24, 28), (38, 28), (38, 40), (31, 44), (24, 40)], (38, 34, 34), "sombra_cara", suave=False)
    r.ojos([(27, 33), (33, 33)], 2, estilo="astuto")
    r.off = (0, 0)
    brazo(r, (18, 54), (12, 66), (18, 60), TOGA, "brazo_i", ancho=5)
    r.forma([(11, 55), (22, 54), (23, 62), (12, 63)], (140, 100, 60), "tablilla", suave=False)
    r.forma([(13, 56), (21, 56), (21, 61), (13, 61)], (60, 50, 40), "_cera", suave=False)
    r.trazo([(14, 58), (19, 58)], 1, (110, 90, 70), "_letras")
    mano(r, (17, 62), (12, 66), PIEL, "mano_i")
    brazo(r, (44, 54), (52, 64), (45, 52), TOGA, "brazo_d", ancho=5)
    r.trazo([(46, 53), (50, 44)], lambda t: 2 if t < 0.4 else 1, HIERRO_B, "puñal")
    mano(r, (45, 53), (52, 64), PIEL, "mano_d")
    return r

def condenado():
    """Condenado de la Ergástula (8 de vida: frágil): demacrado y molido a palos. Sin cara de enfado: las cejas caídas, la
    mirada cansada; un ojo morado e hinchado (casi cerrado), el corte de la frente con el hilo de sangre, el labio
    partido, moratones en la mejilla, el pecho y los brazos, la túnica rota con las costillas a la vista. Agarra la espada
    vieja a dos manos: los dos puños cerrados uno encima del otro en el puño de la espada, que asoma entre ellos y por
    debajo, con la cruz encima; los grilletes rotos en las muñecas."""
    r = Retrato(hexc(OJOS["condenado"])); r.fuerte += ("espada", "puño_espada")
    TUN = (96, 88, 76); HUNDIDO = mezcla(PIEL, (40, 24, 20), 0.45)
    MORADO = (170, 90, 180); MORADO_O = (110, 50, 120); SANGRE = (150, 30, 30); AMARILLENTO = mezcla(PIEL, (150, 140, 60), 0.35)
    torso_recto(r, 30, 48, 12, TUN, "torso", caida=3, cuello=3)
    for (x, y) in ((22, 66), (38, 58), (34, 72)): r.pon(x, y, (110, 40, 36), "_mancha"); r.pon(x + 1, y, (110, 40, 36), "_mancha")
    # el pecho al aire por el desgarrón, con las costillas y los moratones
    r.forma([(22, 49), (34, 49), (35, 56), (28, 59), (21, 56)], PIEL, "pecho", suave=False)
    for y in (52, 55): r.trazo([(22, y), (27, y + 1)], 1, HUNDIDO, "_costilla%d" % y); r.trazo([(29, y + 1), (34, y)], 1, HUNDIDO, "_costilla_d%d" % y)
    r.trazo([(28, 50), (28, 57)], 1, HUNDIDO, "_esternon")
    for (x, y) in ((31, 53), (32, 53), (31, 54), (24, 55)): r.pon(x, y, MORADO, "_moraton")
    for (x, y) in ((40, 66), (18, 72)): r.forma([(x, y), (x + 3, y - 3), (x + 5, y)], (40, 36, 40), "_roto%d" % x, suave=False)
    cuello(r, 30, 41, 49, 3, PIEL)
    cara_neutra(r, 30, 22, ancho=6, gesto=False)
    r.forma([(23, 27), (23, 21), (26, 18), (34, 18), (37, 21), (37, 27)], mezcla(PIEL, (40, 30, 30), 0.35), "_rapado", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.25) if (x * 7 + y * 5) % 11 == 0 else None)
    # las cejas caídas hacia fuera: cansancio, no enfado
    CEJA = mezcla(PIEL, (30, 20, 24), 0.55)
    for x in range(23, 37): 
        if r.px.get((x, 29), (None, ""))[1].startswith("_ceja") or r.px.get((x, 29), (None, ""))[1] == "cejas": r.pon(x, 29, PIEL, "cara")
    for (x, y) in ((24, 30), (25, 29), (26, 28), (33, 28), (34, 29), (35, 30)): r.pon(x, y, CEJA, "_ceja_caida")
    for x in (25, 26, 33, 34): r.pon(x, 33, HUNDIDO, "_ojera")
    for (x, y) in ((24, 36), (24, 37), (25, 38), (35, 37), (34, 38)): r.pon(x, y, HUNDIDO, "_mejilla")
    # el ojo morado e hinchado, casi cerrado
    for (x, y) in ((23, 30), (24, 31), (23, 32), (24, 33), (25, 33), (26, 33), (27, 32), (27, 31), (27, 30), (26, 29)): r.pon(x, y, MORADO, "_ojo_morado")
    for (x, y) in ((24, 32), (25, 32), (26, 32), (25, 30), (26, 30)): r.pon(x, y, MORADO_O, "_ojo_morado")
    r.trazo([(24, 31), (26, 31)], 1, MORADO_O, "_parpado_cerrado")
    # el moratón amarillento de la mejilla, el corte de la frente con el hilo de sangre, el labio partido
    for (x, y) in ((34, 35), (35, 35), (35, 36)): r.pon(x, y, AMARILLENTO, "_moraton_viejo")
    r.trazo([(29, 23), (32, 25)], 1, SANGRE, "_corte")
    for (x, y) in ((32, 26), (32, 27), (33, 28)): r.pon(x, y, (130, 30, 30), "_sangre")
    r.pon(31, 40, SANGRE, "_labio"); r.pon(31, 41, (120, 26, 26), "_labio")
    # la espada vieja: la hoja mellada en diagonal, la cruz, el puño entre las dos manos y el pomo; agarrada a la altura
    # del vientre, sobre la túnica oscura, para que las manos se lean
    r.trazo([(36, 60), (50, 18)], 2, (160, 156, 150), "espada")
    for (x, y) in ((45, 32), (41, 44)): r.pon(x + 1, y, (40, 36, 40), "espada")
    r.trazo([(31, 59), (41, 63)], 2, (130, 104, 66), "_cruz")
    r.trazo([(36, 61), (31, 75)], 2, CUERO_O, "puño_espada")
    brazo(r, (42, 53), (47, 62), (38, 64), TUN, "brazo_d", ancho=4)
    brazo(r, (18, 53), (15, 66), (30, 69), TUN, "brazo_i", ancho=4)
    r.pon(16, 61, MORADO, "_moraton"); r.pon(17, 61, MORADO, "_moraton")
    # los dos puños, cerrados y cruzados sobre el puño de la espada, uno encima del otro; el puño asoma entre ellos
    PIEL_S = mezcla(PIEL, (40, 24, 20), 0.35); BORDE = (34, 26, 24)
    for (x0, y0) in ((32, 62), (30, 67)):
        for x in range(x0, x0 + 6):
            r.pon(x, y0, BORDE, "mano"); r.pon(x, y0 + 4, BORDE, "mano")
            r.pon(x, y0 + 1, PIEL, "mano"); r.pon(x, y0 + 2, PIEL if x < x0 + 5 else PIEL_S, "mano"); r.pon(x, y0 + 3, PIEL_S, "mano")
        r.pon(x0 - 1, y0 + 2, BORDE, "mano"); r.pon(x0 + 6, y0 + 2, BORDE, "mano")
        for x in (x0 + 1, x0 + 3): r.pon(x, y0 + 2, PIEL_S, "_nudillo")
    for (x, y) in ((34, 66), (33, 66), (31, 72), (31, 73)): r.pon(x, y, CUERO_O, "puño_espada")
    r.bola(31, 74, 1.6, 1.6, (140, 120, 86), "pomo", grano=0)
    # los grilletes rotos en las muñecas, con la cadena
    for (x0, y0) in ((26, 66), (38, 61)):
        r.forma([(x0, y0), (x0 + 3, y0), (x0 + 3, y0 + 3), (x0, y0 + 3)], HIERRO, "grillete%d" % x0, suave=False)
    for i in range(5): r.pon(22 - i, 71 + i, HIERRO if i % 2 else (100, 104, 112), "_cadena")
    return r

def escorpion():
    """Escorpión de la legión (a distancia 3: la máquina): de frente y simétrico, para que se lea entero. Delante, la
    máquina sobre su trípode: el marco de bronce con los dos haces de cuerda retorcida a los lados, los brazos de madera
    abiertos hacia fuera, la cuerda tensada hasta atrás y la punta de hierro del virote mirándote desde el centro. Detrás,
    el legionario que apunta, con las dos manos en las manivelas."""
    r = Retrato(hexc(OJOS["escorpion"])); r.fuerte += ("marco", "brazo_m_i", "brazo_m_d", "virote_punta")
    # el legionario detrás
    r.forma([(13, 50), (14, 36), (20, 31), (40, 31), (46, 36), (47, 50)], HIERRO, "lorica", suave=False, textura=laminas)
    r.forma([(22, 31), (38, 31), (36, 35), (24, 35)], ROJO, "_panuelo", suave=False)
    cuello(r, 30, 24, 31, 4, PIEL)
    cara_neutra(r, 30, 8, ancho=7, gesto="entornado")
    galea(r, 30, 3)
    # el trípode
    r.trazo([(30, 64), (30, 70)], 4, MADERA, "_pie")
    for p in ((12, 76), (30, 76), (48, 76)): r.trazo([(30, 68), p], 3, MADERA, "_pata%d" % p[0])
    # la caja que va del marco hacia atrás, hasta las manos
    r.forma([(27, 40), (33, 40), (34, 50), (26, 50)], MADERA, "caja", suave=False)
    # los brazos de madera abiertos y la cuerda tensada hacia atrás, hasta la nuez
    r.trazo([(13, 48), (6, 40), (1, 30)], lambda t: 4 if t < 0.5 else 3, MADERA, "brazo_m_i"); r.trazo([(47, 48), (54, 40), (59, 30)], lambda t: 4 if t < 0.5 else 3, MADERA, "brazo_m_d")
    for x in (1, 59): r.pon(x, 29, BRONCE, "_punta_brazo")
    r.linea((1, 30), (30, 41), BLANCO, "_cuerda"); r.linea((59, 30), (30, 41), BLANCO, "_cuerda")
    r.forma([(27, 39), (33, 39), (33, 43), (27, 43)], BRONCE, "_nuez", suave=False)
    # el marco de bronce con los dos haces de cuerda retorcida
    r.forma([(10, 64), (10, 46), (50, 46), (50, 64)], MADERA, "marco", suave=False)
    r.trazo([(10, 46), (50, 46)], 2, BRONCE, "_marco_arriba"); r.trazo([(10, 64), (50, 64)], 2, BRONCE, "_marco_abajo")
    for x in (17, 43):
        r.forma([(x - 4, 63), (x - 4, 47), (x + 4, 47), (x + 4, 63)], (110, 86, 60), "haz%d" % x, suave=False,
                textura=lambda xx, y, k, c: mezcla(c, (0, 0, 0), 0.4) if (xx + y) % 3 == 0 else None)
        r.bola(x, 46, 4, 1.5, BRONCE, "_tapa%d" % x, grano=0); r.bola(x, 62, 4, 1.5, BRONCE, "_tapa2%d" % x, grano=0)
    # el hueco del centro y la punta de hierro del virote, mirándote
    r.forma([(25, 48), (35, 48), (35, 60), (25, 60)], (40, 30, 26), "_hueco", suave=False)
    r.forma([(30, 49), (34, 54), (30, 59), (26, 54)], HIERRO_B, "virote_punta", suave=False)
    r.pon(30, 54, (90, 94, 100), "virote_punta")
    # las manos en las manivelas, a los lados de la caja
    for lado in (-1, 1):
        r.trazo([(30 + lado * 4, 44), (30 + lado * 8, 44)], 1, HIERRO, "_manivela%d" % lado)
        brazo(r, (30 + lado * 14, 38), (30 + lado * 15, 44), (30 + lado * 8, 44), ROJO, "brazo%d" % lado, ancho=5)
        mano(r, (30 + lado * 8, 44), (30 + lado * 15, 44), PIEL, "mano%d" % lado)
    return r

def medicus():
    """Medicus de la legión (apoyo): gorro de fieltro y el paño blanco en la boca, la túnica roja con la vara y la serpiente
    bordadas, el rollo de vendas cruzado al hombro, la bolsa de instrumentos al costado; en una mano las pinzas de bronce y
    en la otra una venda que se desenrolla."""
    r = Retrato(hexc(OJOS["medicus"])); r.fuerte += ("pinzas",)
    torso_recto(r, 30, 46, 17, ROJO, "torso", caida=4, cuello=5)
    r.trazo([(36, 52), (36, 68)], 1, ORO, "_vara")
    for (x, y) in ((35, 54), (37, 56), (35, 58), (37, 60), (35, 62), (37, 64)): r.pon(x, y, (110, 170, 90), "_serpiente")
    r.forma([(10, 54), (16, 46), (44, 72), (38, 76)], BLANCO, "vendas", suave=False, textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.15) if (x + y) % 4 == 0 else None)
    r.forma([(42, 64), (54, 64), (54, 76), (42, 76)], CUERO, "bolsa", suave=False); r.trazo([(42, 68), (54, 68)], 1, CUERO_O, "_solapa")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, ancho=7, gesto="cansado")
    panuelo(r, 30, 34, BLANCO, ancho=8)
    r.forma([(21, 28), (21, 20), (25, 15), (35, 15), (39, 20), (39, 28), (30, 26)], (150, 120, 84), "gorro", suave=False)
    r.trazo([(21, 27), (39, 27)], 2, mezcla((150, 120, 84), (0, 0, 0), 0.3), "_vuelta")
    # las pinzas en la derecha, alzadas; la venda que cuelga de la izquierda
    brazo(r, (46, 53), (54, 60), (48, 46), ROJO, "brazo_d", ancho=7)
    r.trazo([(48, 44), (51, 34)], 1, BRONCE, "pinzas"); r.trazo([(49, 44), (53, 35)], 1, BRONCE, "pinzas")
    mano(r, (48, 46), (54, 60), PIEL, "mano_d")
    brazo(r, (14, 53), (8, 64), (16, 66), ROJO, "brazo_i", ancho=7)
    r.trazo([(16, 67), (18, 74), (15, 76)], 2, BLANCO, "_venda_suelta")
    mano(r, (16, 66), (8, 64), PIEL, "mano_i")
    return r

def lider():
    """Legado del Emperador (18 de vida: pesado y solemne): coraza dorada musculada, capa púrpura ancha con su broche, la
    corona de laurel sobre la cara mayor, sin marcar el sexo, y el cetro rematado por el águila."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("cetro",)
    r.forma([(0, 76), (1, 56), (8, 47), (20, 44), (40, 44), (52, 47), (59, 56), (60, 76)], PURPURA, "capa", suave=False)
    r.forma([(13, 76), (14, 54), (20, 48), (40, 48), (46, 54), (47, 76)], ORO, "coraza", suave=False)
    for (a, b) in (((22, 56), (29, 58)), ((38, 56), (31, 58)), ((24, 64), (29, 66)), ((36, 64), (31, 66))): r.trazo([a, b], 1, mezcla(ORO, (0, 0, 0), 0.35), "_musculo%d%d" % a)
    r.bola(17, 48, 3, 3, ORO, "broche", grano=0); r.pon(17, 48, ROJO, "broche")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="sereno")
    for (x, y) in ((25, 39), (35, 39), (24, 36)): r.pon(x, y, mezcla(PIEL, (40, 24, 20), 0.35), "_arruga")
    r.forma([(22, 26), (22, 20), (26, 16), (34, 16), (38, 20), (38, 26)], (120, 104, 90), "pelo", suave=False)
    # la corona de laurel: una rama a cada lado que rodea la cabeza, con las hojas hacia atrás
    for lado in (-1, 1):
        for i in range(6):
            x = 30 + lado * (2 + i * 1.6); y = 19 + i * 0.9
            r.pon(x, y, (70, 120, 50), "laurel%d" % lado)
            for (dx, dy) in ((lado, -1), (lado * 2, -2), (lado, 1), (lado * 2, 2)): r.pon(x + dx, y + dy, (130, 190, 80) if dy < 0 else (100, 160, 60), "laurel%d" % lado)
    aguila(r, 30, 58, mezcla(ORO, (120, 80, 30), 0.4), "_aguila_coraza")
    r.trazo([(18, 66), (42, 66)], 2, ROJO, "_fajin"); r.forma([(27, 65), (33, 65), (32, 70), (28, 70)], ROJO, "_nudo", suave=False)
    # el cetro con el águila
    r.trazo([(50, 76), (50, 18)], 2, ORO, "cetro")
    aguila(r, 50, 14)
    r.bola(50, 18, 2, 2, ORO, "_cetro_bola", grano=0)
    brazo(r, (47, 52), (56, 62), (50, 52), PURPURA, "brazo_d", ancho=8)
    mano(r, (50, 50), (56, 62), PIEL, "mano_d", anillos=1)
    brazo(r, (12, 52), (8, 64), (18, 66), PURPURA, "brazo_i", ancho=8)
    r.forma([(14, 60), (26, 64), (25, 67), (13, 63)], BLANCO, "rollo", suave=False); r.bola(13, 61, 1.5, 2, (200, 190, 160), "_rollo_punta", grano=0)
    mano(r, (19, 64), (8, 64), PIEL, "mano_i")
    return r

def piquero():
    """Triario (11 de vida, 2 de defensa: firme, el veterano de la última fila): cota de malla, yelmo con las plumas
    altas y las carrilleras, el escudo grande delante y la lanza larga de pie."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("lanza",)
    malla = lambda x, y, k, c: mezcla(c, (40, 40, 52), 0.3) if y % 3 == 0 else None
    torso_recto(r, 30, 46, 17, HIERRO, "torso", caida=4, cuello=5, )
    r.forma([(13, 76), (14, 54), (46, 54), (47, 76)], HIERRO, "malla", suave=False, textura=malla)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, ancho=7, gesto="entornado")
    r.forma([(25, 39), (35, 39), (33, 43), (27, 43)], (190, 186, 176), "barba", suave=False)
    r.trazo([(34, 30), (36, 37)], 1, mezcla(PIEL, (120, 40, 40), 0.5), "_cicatriz")
    for lado in (-1, 1):   # la piel de lobo sobre los hombros, con las garras colgando
        r.forma([(30 + lado * 6, 46), (30 + lado * 19, 48), (30 + lado * 20, 56), (30 + lado * 12, 54)], (120, 110, 100), "piel%d" % lado, suave=False,
                textura=lambda x, y, k, c: mezcla(c, (40, 36, 34), 0.35) if (x * 2 + y) % 5 == 0 else None)
        r.trazo([(30 + lado * 19, 56), (30 + lado * 19, 60)], 1, (226, 216, 190), "_garra_lobo%d" % lado)
    galea(r, 30, 18, color=HIERRO)
    for i, dx in enumerate((-4, 0, 4)): r.trazo([(30 + dx, 17), (30 + dx * 1.8, 4)], 2, (40, 36, 40) if i != 1 else BLANCO, "pluma%d" % i)
    r.trazo([(50, 76), (50, 2)], 2, MADERA, "lanza"); r.forma([(49, 8), (50, 0), (51, 8), (50, 10)], HIERRO_B, "lanza_punta", suave=False)
    brazo(r, (46, 54), (55, 62), (50, 50), HIERRO, "brazo_d", ancho=7)
    mano(r, (50, 49), (55, 62), PIEL, "mano_d")
    escudo_rect(r, 6, 52, 34, 76, color=ROJO_O)
    return r

def jinete():
    """Équite (movimiento 5: ágil): el caballo castaño (el del Jinete de Brurland) y el jinete de túnica roja con el yelmo
    de cresta corta y el pañuelo; la lanza alzada en diagonal por detrás."""
    r = Retrato(hexc(OJOS["jinete"])); r.fuerte += ("lanza",)
    r.trazo([(4, 76), (34, 0)], 2, MADERA, "lanza"); r.forma([(32, 6), (35, 0), (36, 6)], HIERRO_B, "lanza_punta", suave=False)
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], ROJO, "cuerpo", suave=False)
    r.forma([(4, 76), (5, 56), (32, 56), (34, 76)], HIERRO, "_cota", suave=False, textura=lambda x, y, k, c: mezcla(c, (40, 40, 52), 0.3) if y % 3 == 0 else None)
    cuello(r, 20, 36, 46, 4, PIEL)
    cara_neutra(r, 20, 21, ancho=7, gesto="abierto")
    galea(r, 20, 16, cresta=ROJO)
    caballo(r, (60, 32, 20), (196, 118, 70))
    brazo(r, (6, 50), (2, 60), (8, 58), ROJO, "brazo", ancho=6)
    mano(r, (8, 57), (2, 60), PIEL, "mano", guante=True)
    return r

def catafracto():
    """Catafracto (15 de vida y carga: pesado): jinete y caballo cubiertos de escamas de bronce. El caballo bardado (el del
    Jinete de Brurland): la testera remachada; la crinera de bandas que bajan por el cuello; el aro sobre el ojo y las borlas rojas. Las escamas del jinete son placas de verdad,
    al tresbolillo, con su canto de luz y su borde. El jinete con el yelmo de máscara de plata (una cara de metal, seria, con los ojos encendidos por las rendijas)
    y el penacho rojo; alza el estandarte del dragón: la cabeza de bronce con la boca abierta y la manga roja que ondea
    detrás, por encima de todo."""
    r = Retrato(hexc(OJOS["catafracto"])); r.fuerte += ("draco_asta", "draco_cabeza")
    PLATA = (214, 216, 222)
    # la manga del dragón, roja, que ondea por encima, y el asta
    manga = [(12, 7), (22, 4), (32, 7), (42, 4), (52, 8), (58, 6), (56, 12), (46, 13), (36, 16), (26, 13), (14, 14)]
    r.forma(manga, ROJO, "draco_manga", suave=False, textura=lambda x, y, k, c: ORO if (x % 10) in (0, 1) else None)
    r.trazo([(5, 76), (8, 14)], 2, MADERA, "draco_asta")
    # la cabeza de bronce del dragón, de perfil mirando a la izquierda, las fauces abiertas; la manga sale de su nuca
    r.forma([(14, 4), (9, 2), (4, 4), (0, 6), (0, 8), (5, 9), (1, 12), (5, 14), (10, 13), (14, 14)], BRONCE, "draco_cabeza", suave=False)
    r.forma([(0, 8), (5, 9), (1, 12)], (70, 20, 20), "_boca_draco", suave=False)
    r.pon(1, 9, BLANCO, "_diente_draco"); r.pon(2, 11, BLANCO, "_diente_draco")
    r.trazo([(9, 2), (11, 0), (13, 1)], 1, ORO, "_cresta_draco")
    r.pon(7, 5, (255, 210, 100), "_ojo_draco"); r.pon(8, 5, (60, 30, 20), "_ojo_draco")
    # el jinete: escamas de bronce, la capa roja y el yelmo de máscara
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], BRONCE, "coraza", suave=False, textura=escamas)
    r.forma([(0, 76), (0, 52), (6, 46), (10, 60), (6, 76)], ROJO_O, "capa", suave=False)
    r.forma([(10, 44), (9, 24), (13, 15), (20, 12), (27, 15), (31, 24), (30, 44), (20, 46)], BRONCE, "yelmo", suave=False)
    r.trazo([(12, 22), (20, 20), (28, 22)], 1, ORO, "_borde_yelmo"); r.trazo([(14, 17), (18, 14)], 1, mezcla(BRONCE, (255, 255, 255), 0.4), "_luz_yelmo")
    for (x, y) in ((11, 30), (29, 30), (11, 38), (29, 38)): r.pon(x, y, ORO, "_remache")
    r.forma([(12, 22), (28, 22), (28, 36), (24, 41), (16, 41), (12, 36)], PLATA, "mascara", suave=False)
    r.trazo([(13, 25), (19, 26)], 1, mezcla(PLATA, (0, 0, 0), 0.4), "_ceja_i"); r.trazo([(21, 26), (27, 25)], 1, mezcla(PLATA, (0, 0, 0), 0.4), "_ceja_d")
    r.forma([(14, 27), (18, 27), (18, 29), (14, 29)], NEGRO, "_rendija_i", suave=False); r.forma([(21, 27), (25, 27), (25, 29), (21, 29)], NEGRO, "_rendija_d", suave=False)
    r.ojos([(15, 28), (22, 28)], 2, gesto=False)
    r.trazo([(20, 30), (20, 34)], 1, mezcla(PLATA, (0, 0, 0), 0.25), "_nariz_m"); r.trazo([(17, 37), (23, 37)], 1, mezcla(PLATA, (0, 0, 0), 0.45), "_boca_m")
    r.forma([(14, 14), (20, 6), (26, 8), (28, 14), (22, 12)], ROJO, "penacho", suave=False, textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.25) if x % 2 == 0 else None)
    # la mano en el asta del dragón
    brazo(r, (12, 49), (3, 58), (7, 40), BRONCE, "brazo", ancho=7)
    mano(r, (7, 39), (3, 58), (150, 110, 60), "guante", ancho=3.2, guante=True)
    # el caballo bardado, con escamas en la cabeza y el cuello, el aro de la testera y las borlas
    cab = caballo(r, (90, 62, 30), (226, 180, 100), correas=ROJO_O, bardado=True)
    # la crinera: bandas de bronce que bajan por el cuello, cada una con su canto de luz y la sombra sobre la siguiente
    for (x, y) in cab:
        if x < 46 or y < 38 or r.px.get((x, y), (None, ""))[1] != "cabeza_caballo": continue
        f = (y + (x - 46) // 2) % 5
        c = r.px[(x, y)][0]
        if f == 0: r.pon(x, y, mezcla(c, (0, 0, 0), 0.45), "_crinera")
        elif f == 1: r.pon(x, y, mezcla(c, (255, 240, 200), 0.3), "_crinera")
    for (x, y) in ((33, 28), (34, 27), (35, 27), (36, 27), (37, 27), (38, 28), (39, 29), (33, 32), (38, 32)): r.pon(x, y, ORO, "_aro_testera")
    for (x, y) in ((30, 46), (26, 52)): r.trazo([(x, y), (x - 1, y + 5)], 2, ROJO, "_borla%d" % x)
    return r

def eco():
    """Eco del Imperio (magia): la fórmula de los Ecos del usuario (mortaja alta y pálida, capucha en ojiva, vacío por
    cara, algo al cuello). Lo de Balutia: un legionario de luz, con el escudo del águila delante."""
    r = Retrato(hexc(OJOS["eco"])); r.fuerte += ("vacio",)
    LUZ = (236, 218, 196); PLIEGUE = (200, 172, 150); CLARO = (250, 238, 222); VACIO = (40, 24, 22)
    r.forma([(5, 76), (8, 64), (14, 54), (21, 48), (30, 47), (39, 48), (46, 54), (52, 64), (55, 76)], LUZ, "mortaja", suave=False,
            textura=lambda x, y, k, c: PLIEGUE if (x in (16, 23, 37, 44) and y > 54) or (x in (11, 49) and y > 64) else None)
    r.forma([(17, 48), (17, 32), (19, 22), (24, 14), (30, 10), (36, 14), (41, 22), (43, 32), (43, 48), (30, 50)], CLARO, "capucha")
    r.forma([(24, 22), (30, 18), (36, 22), (37, 32), (35, 40), (25, 40), (23, 32)], VACIO, "vacio", suave=False)
    r.ojos([(26, 28), (32, 28)], 2, gesto=False)
    r.forma([(16, 76), (16, 56), (18, 54), (42, 54), (44, 56), (44, 76)], (236, 200, 170), "escudo", suave=False)
    r.trazo([(17, 55), (43, 55)], 1, ORO, "_escudo_borde")
    aguila(r, 30, 63, (210, 160, 70))
    motas(r, [(8, 58), (51, 56), (4, 68), (56, 66), (12, 48), (47, 44)], (255, 236, 200))
    return r

TROPAS = [("guerrero", "Legionario", guerrero), ("cazador", "Auxiliar", cazador), ("arcanista", "Pirotecnista", arcanista),
          ("paladin", "Pretoriano", paladin), ("picaro", "Delator", picaro), ("condenado", "Condenado", condenado),
          ("escorpion", "Escorpion", escorpion), ("medicus", "Medicus", medicus), ("lider", "Legado", lider), ("piquero", "Triario", piquero),
          ("jinete", "Equite", jinete), ("catafracto", "Catafracto", catafracto), ("eco", "Eco", eco)]
NO_TOCAR = set()
TONO_TROPA = {"guerrero": "oliva", "cazador": "moreno", "arcanista": "tostado", "paladin": "rosado", "picaro": "claro", "condenado": "tostado",
              "escorpion": "oliva", "medicus": "claro", "lider": "rosado", "piquero": "oliva", "jinete": "claro", "catafracto": "oliva", "eco": "oliva"}

if __name__ == "__main__":
    correr(sys.modules[__name__], TROPAS, CARPETA, OJOS, TONO_TROPA, "balutia_a_mano.png", NO_TOCAR)
