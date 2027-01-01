"""Escuelas de Seosan, a mano. Escuelas marciales: verde de jade y verde hondo, laca negra y roja, azafrán de los monjes,
paja de los sombreros. Mismo método que las demás facciones:
- caras cubiertas o en sombra (máscaras de demonio, paños, sombreros de paja, el cesto del monje);
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
  magia = mística;
- las manos agarran; torsos con esquinas; el caballo del arquero montado es el del Jinete de Brurland del usuario.
Uso: python seosan_retratos.py [clave ...]   (escribe en assets/fractura/retratos/seosan/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import Retrato, mezcla, hexc
from nikaalia_retratos import cuello, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
from dolbred_retratos import cara_neutra, motas, TONOS
from compania_retratos import panuelo, caballo
from faccion_comun import correr

CARPETA = "seosan"
OJO = "#a8f0c8"
CLAVES = ("guerrero", "cazador", "arcanista", "paladin", "picaro", "maestro", "monje", "lider", "piquero", "hostigador", "kirin")
OJOS = {k: OJO for k in CLAVES}
OJOS.update({"paladin": "#ff8a5a", "lider": "#ffd36a", "kirin": "#f0f0a0"})

PIEL = TONOS["oliva"]
VERDE = (70, 160, 118); VERDE_O = (34, 74, 56); LACA = (46, 42, 48); LACA_R = (156, 44, 38); AZAFRAN = (222, 146, 54)
PAJA = (204, 174, 112); BLANCO = (228, 224, 212); ACERO = (176, 182, 192); ACERO_B = (214, 220, 226); ORO = (216, 178, 84)
MADERA = (118, 86, 56); PELO = (40, 32, 30); OSCURO = (26, 24, 28)

def laminas(x, y, k, c):
    """armadura de láminas lacadas: filas con su cordón"""
    return mezcla(c, (0, 0, 0), 0.4) if y % 4 == 0 else (mezcla(c, (255, 255, 255), 0.15) if y % 4 == 1 and k <= 1 else None)

def tejido(x, y, k, c):
    """paja trenzada"""
    return mezcla(c, (60, 40, 20), 0.3) if (x + y) % 3 == 0 or (x - y) % 5 == 0 else None

def kasa(r, cx, y, ancho=17, alto=9, color=PAJA, pieza="kasa"):
    """sombrero de paja cónico, ancho, con la sombra que tapa la cara"""
    r.forma([(cx - ancho, y + 2), (cx - 4, y - alto + 1), (cx, y - alto), (cx + 4, y - alto + 1), (cx + ancho, y + 2), (cx, y + 4)], color, pieza, suave=False,
            textura=lambda x, yy, k, c: mezcla(c, (60, 40, 20), 0.25) if (x - cx) % 4 == 0 else None)
    r.trazo([(cx - ancho + 2, y + 2), (cx, y + 4), (cx + ancho - 2, y + 2)], 1, mezcla(color, (40, 30, 20), 0.4), "_" + pieza + "_borde")

def sombra_cara(r, cx, top, ancho=8, alto=16, col=(36, 32, 34)):
    r.forma([(cx - ancho, top), (cx + ancho, top), (cx + ancho, top + alto - 5), (cx, top + alto), (cx - ancho, top + alto - 5)], col, "sombra_cara", suave=False)

def mascara_oni(r, cx, top, color=LACA_R):
    """menpo de demonio: frente fruncida, nariz ganchuda, boca abierta con colmillos"""
    r.forma([(cx - 9, top), (cx + 9, top), (cx + 10, top + 8), (cx + 6, top + 14), (cx - 6, top + 14), (cx - 10, top + 8)], color, "menpo", suave=False)
    r.trazo([(cx - 8, top + 2), (cx - 2, top + 4)], 1, mezcla(color, (0, 0, 0), 0.5), "_ceno"); r.trazo([(cx + 8, top + 2), (cx + 2, top + 4)], 1, mezcla(color, (0, 0, 0), 0.5), "_ceno")
    r.forma([(cx - 1, top + 5), (cx + 1, top + 5), (cx + 2, top + 8), (cx - 2, top + 8)], mezcla(color, (255, 255, 255), 0.2), "_nariz_oni", suave=False)
    r.forma([(cx - 5, top + 10), (cx + 5, top + 10), (cx + 4, top + 12), (cx - 4, top + 12)], OSCURO, "_boca_oni", suave=False)
    for x in (cx - 4, cx + 4): r.pon(x, top + 11, BLANCO, "_colmillo"); r.pon(x, top + 10, BLANCO, "_colmillo")
    return [(cx - 6, top + 3), (cx + 3, top + 3)]

def kabuto(r, cx, top, color=LACA, pieza="kabuto"):
    """casco de copa con el cubrenuca de láminas abierto"""
    r.forma([(cx - 16, top + 22), (cx - 12, top + 12), (cx, top + 9), (cx + 12, top + 12), (cx + 16, top + 22), (cx + 9, top + 19), (cx - 9, top + 19)], color, pieza + "_nuca", suave=False, textura=laminas)
    r.forma([(cx - 11, top + 14), (cx - 10, top + 5), (cx - 5, top), (cx + 5, top), (cx + 10, top + 5), (cx + 11, top + 14)], color, pieza, suave=False)
    for x in range(cx - 9, cx + 10, 3): r.trazo([(x, top + 2), (x, top + 13)], 1, mezcla(color, (255, 255, 255), 0.18), "_" + pieza + "_gajo%d" % x)
    r.trazo([(cx - 11, top + 13), (cx + 11, top + 13)], 1, ORO, "_" + pieza + "_borde")

# ---------------- las tropas ----------------
def guerrero():
    """Discípulo de escuela (12 de vida, 2 de defensa: firme): ropa ceñida verde, la cinta blanca en la frente con las
    puntas al aire, un paño que tapa la boca y el sable en guardia, a dos manos."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("katana",)
    torso_recto(r, 30, 46, 17, VERDE_O, "torso", caida=4, cuello=5)
    r.forma([(24, 47), (30, 60), (36, 47), (33, 47), (30, 55), (27, 47)], BLANCO, "_cruce", suave=False)
    r.trazo([(13, 66), (47, 66)], 2, LACA, "_obi")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="sereno")
    r.forma([(22, 27), (22, 19), (26, 15), (34, 15), (38, 19), (38, 27), (34, 23), (26, 23)], PELO, "pelo", suave=False)
    r.bola(30, 12, 3, 2.5, PELO, "mono", grano=0)
    r.forma([(22, 22), (38, 22), (38, 25), (22, 25)], BLANCO, "cinta", suave=False)
    r.trazo([(38, 23), (44, 27), (47, 33)], 2, BLANCO, "cinta_punta"); r.trazo([(38, 24), (43, 30), (44, 36)], 1, mezcla(BLANCO, (0, 0, 0), 0.2), "cinta_punta2")
    panuelo(r, 30, 33, VERDE, ancho=8)
    # el sable en guardia: la hoja sube en diagonal a la derecha, las dos manos en el puño
    r.trazo([(34, 56), (53, 8)], lambda t: 2 if t < 0.85 else 1, ACERO_B, "katana")
    r.bola(33, 57, 2.5, 1.5, ORO, "katana_tsuba", grano=0)
    r.trazo([(32, 59), (27, 69)], 3, LACA, "katana_puno")
    brazo(r, (13, 53), (15, 68), (27, 67), VERDE_O, "brazo_i", ancho=7)
    mano(r, (28, 67), (15, 68), PIEL, "mano_i")
    brazo(r, (47, 53), (45, 67), (31, 62), VERDE_O, "brazo_d", ancho=7)
    mano(r, (31, 62), (45, 67), PIEL, "mano_d")
    return r

def cazador():
    """Arquero de Yumigaoka (a distancia: dinámico): armadura de láminas verde oliva con la hombrera grande, el sombrero de
    paja cónico y el paño en la boca. Tensa el arco largo, más largo por arriba, que queda de pie a la izquierda: el brazo
    del arco estirado, la mano de la cuerda junto a la barbilla y el codo alzado atrás; la flecha cruza delante."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("arco", "flecha")
    ARM = (116, 120, 86); CX = 34
    r.forma([(CX - 20, 76), (CX - 19, 56), (CX - 14, 50), (CX + 8, 50), (CX + 13, 56), (CX + 14, 76)], ARM, "do", suave=False, textura=laminas)
    r.trazo([(CX - 19, 66), (CX + 14, 66)], 2, LACA_R, "_cordon")
    r.forma([(CX + 6, 70), (CX + 7, 52), (CX + 13, 47), (CX + 22, 49), (CX + 24, 66)], ARM, "sode", suave=False, textura=laminas)
    cuello(r, CX - 2, 40, 50, 4, PIEL)
    cara_neutra(r, CX - 2, 24, ancho=7, gesto="entornado")
    panuelo(r, CX - 2, 35, VERDE_O, ancho=8)
    kasa(r, CX - 2, 26, ancho=17, alto=11)
    r.forma([(CX - 9, 29), (CX + 5, 29), (CX + 5, 32), (CX - 9, 32)], (40, 34, 30), "_sombra_ala", suave=False)
    r.ojos([(CX - 6, 31), (CX, 31)], 2, estilo="entornado")
    # el arco de pie a la izquierda, asimétrico: el agarre por debajo del centro
    PUNTA_A, PUNTA_B, NUDO = (9, 0), (9, 76), (CX - 3, 44)
    r.trazo([PUNTA_A, (4, 20), (3, 47), (5, 64), PUNTA_B], 2, (150, 100, 60), "arco")
    r.linea(PUNTA_A, NUDO, BLANCO, "_cuerda"); r.linea(PUNTA_B, NUDO, BLANCO, "_cuerda")
    # el brazo del arco, estirado hacia la izquierda, y el puño cerrado en el agarre
    brazo(r, (CX - 16, 53), (11, 50), (5, 47), ARM, "brazo_arco", ancho=6)
    mano(r, (4, 47), (11, 50), PIEL, "mano_arco", guante=True)
    # la flecha, de la mano de la cuerda hasta pasar el arco
    r.trazo([NUDO, (0, 46)], 1, (196, 166, 116), "flecha")
    for (x, y) in ((NUDO[0] - 1, 43), (NUDO[0] - 2, 45)): r.pon(x, y, BLANCO, "_pluma")
    # el brazo de la cuerda: del hombro derecho, el codo alzado atrás y el antebrazo que vuelve hasta la barbilla
    brazo(r, (CX + 10, 52), (CX + 18, 42), (NUDO[0] + 1, NUDO[1]), ARM, "brazo_cuerda", ancho=6)
    mano(r, NUDO, (CX + 18, 42), PIEL, "mano_cuerda", guante=True)
    return r

def arcanista():
    """Monje de Senkai (magia: místico): túnica azafrán con la estola oscura cruzada, el sombrero de cesta que tapa toda la
    cabeza (los ojos brillan entre la trenza) y el rosario grande entre las manos, con la cuenta de jade encendida."""
    r = Retrato(hexc(OJOS["arcanista"]))
    torso_recto(r, 30, 47, 16, AZAFRAN, "torso", caida=5, cuello=4)
    r.forma([(16, 50), (24, 48), (40, 76), (30, 76)], mezcla(AZAFRAN, (60, 20, 10), 0.45), "estola", suave=False)
    r.forma([(19, 44), (18, 16), (22, 9), (38, 9), (42, 16), (41, 44), (30, 46)], PAJA, "cesto", suave=False, textura=tejido)
    r.forma([(23, 25), (37, 25), (37, 29), (23, 29)], (60, 46, 30), "_rejilla", suave=False)
    r.ojos([(26, 27), (32, 27)], 2, gesto=False)
    brazo(r, (15, 53), (14, 68), (27, 63), AZAFRAN, "brazo_i", ancho=7)
    brazo(r, (45, 53), (46, 68), (33, 63), AZAFRAN, "brazo_d", ancho=7)
    mano(r, (28, 63), (14, 68), PIEL, "mano_i"); mano(r, (32, 63), (46, 68), PIEL, "mano_d")
    # el rosario: cuelga del cuello hasta las manos y sigue colgando bajo ellas, cuentas gruesas de madera
    for i, (x, y) in enumerate(((22, 49), (21, 52), (21, 55), (22, 58), (24, 61), (38, 49), (39, 52), (39, 55), (38, 58), (36, 61),
                                (27, 69), (27, 72), (29, 74), (31, 74), (33, 72), (33, 69))):
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)): r.pon(x + dx, y + dy, (40, 26, 22) if dy else (190, 140, 84), "_cuenta%d" % i)
    r.bola(30, 67, 2.2, 2.2, VERDE, "cuenta_jade", grano=0); r.pon(29, 66, (200, 255, 220), "cuenta_jade")
    resplandor(r, 30, 66, 10, (140, 255, 190), 0.3, salvo=("cuenta_jade",))
    motas(r, [(22, 60), (38, 58), (18, 50), (42, 50), (26, 54), (36, 72)], (190, 255, 214))
    return r

def paladin():
    """Guardián de templo (el más pesado: 16 de vida y 4 de defensa): armadura de láminas lacadas, ancha, con las
    hombreras grandes y rojas; el casco con su cubrenuca y la máscara de demonio; la lanza de hoja curva de pie."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("naginata",)
    r.forma([(9, 76), (11, 54), (20, 47), (40, 47), (49, 54), (51, 76)], LACA, "do", suave=False, textura=laminas)
    r.forma([(1, 72), (2, 50), (15, 45), (21, 49), (19, 72)], LACA_R, "sode_i", suave=False, textura=laminas)
    r.forma([(59, 72), (58, 50), (45, 45), (39, 49), (41, 72)], LACA_R, "sode_d", suave=False, textura=laminas)
    r.trazo([(30, 50), (30, 76)], 1, ORO, "_cordon")
    kabuto(r, 30, 13)
    r.forma([(25, 12), (30, 15), (35, 12), (38, 6), (34, 10), (30, 12), (26, 10), (22, 6)], ORO, "maedate", suave=False)
    ojos = mascara_oni(r, 30, 27)
    r.ojos(ojos, 3)
    # la naginata de pie a la derecha, la mano en el asta
    r.trazo([(52, 76), (52, 14)], 2, LACA, "naginata")
    r.forma([(51, 15), (53, 15), (56, 6), (54, 0), (51, 7)], ACERO_B, "naginata_hoja", suave=False)
    r.trazo([(50, 16), (54, 16)], 1, ORO, "_naginata_tsuba")
    brazo(r, (46, 54), (55, 62), (52, 52), LACA_R, "brazo_d", ancho=8)
    mano(r, (52, 50), (55, 62), ACERO, "manopla_d", guante=True)
    brazo(r, (14, 54), (20, 70), (49, 68), LACA_R, "brazo_i", ancho=8)
    mano(r, (52, 68), (20, 70), ACERO, "manopla_i", guante=True)
    return r

def picaro():
    """Sombra de Tetsumura (movimiento 4: ágil): de negro, encogida y adelantada, el paño que deja solo la franja de los
    ojos, la malla que asoma en el cuello, las vendas grises de los antebrazos y las puntas largas del paño al viento.
    La derecha agarra la hoja corta al revés delante del pecho; la izquierda alza una estrella de lanzar."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("tanto", "estrella")
    NEG = (40, 40, 46); VENDA = (96, 98, 106); MALLA = (88, 92, 100)
    r.forma([(10, 76), (12, 58), (19, 51), (34, 49), (44, 52), (49, 62), (48, 76)], NEG, "torso", suave=False)
    r.forma([(22, 50), (36, 50), (34, 56), (24, 56)], MALLA, "_malla", suave=False, textura=lambda x, y, k, c: mezcla(c, (20, 20, 26), 0.5) if (x + y) % 2 == 0 else None)
    r.trazo([(13, 66), (48, 62)], 2, VERDE_O, "_faja"); r.forma([(36, 63), (41, 62), (41, 67), (36, 68)], (70, 56, 44), "_bolsa", suave=False)
    r.off = (-3, 3)
    r.trazo([(40, 40), (48, 38), (55, 34), (60, 37)], 2, NEG, "paño_punta"); r.trazo([(40, 42), (47, 43), (54, 42), (59, 46)], 1, NEG, "paño_punta2")
    r.forma([(19, 46), (19, 26), (23, 17), (31, 14), (39, 17), (43, 26), (43, 46), (31, 48)], NEG, "capucha", suave=False)
    r.trazo([(22, 22), (30, 16)], 1, (70, 70, 80), "_luz_capucha")
    r.forma([(22, 27), (40, 27), (40, 32), (22, 32)], PIEL, "cara", suave=False)
    r.ojos([(24, 29), (34, 29)], 3, estilo="astuto")
    r.trazo([(23, 26), (39, 26)], 1, VERDE_O, "_cinta")
    r.off = (0, 0)
    # la izquierda alzada con la estrella de lanzar
    brazo(r, (15, 56), (6, 50), (10, 38), NEG, "brazo_i", ancho=6)
    r.trazo([(7, 48), (9, 42)], 3, VENDA, "_venda_i")
    mano(r, (10, 38), (6, 50), PIEL, "mano_i", guante=True)
    for (dx, dy) in ((0, -3), (0, -2), (0, 2), (0, 3), (-3, 0), (-2, 0), (2, 0), (3, 0), (0, 0), (-1, -1), (1, 1), (1, -1), (-1, 1)):
        r.pon(10 + dx, 33 + dy, ACERO_B if (dx, dy) != (0, 0) else NEG, "estrella")
    # la derecha cruza delante del pecho con la hoja corta al revés
    brazo(r, (45, 56), (50, 66), (34, 62), NEG, "brazo_d", ancho=6)
    r.trazo([(46, 64), (40, 62)], 3, VENDA, "_venda_d")
    r.trazo([(34, 64), (26, 72)], lambda t: 2 if t < 0.6 else 1, ACERO_B, "tanto"); r.trazo([(34, 60), (36, 57)], 2, VERDE_O, "tanto_puno")
    mano(r, (34, 62), (50, 66), PIEL, "mano_d", guante=True)
    return r

def maestro():
    """Maestro de escuela (ataque 5, movimiento 4: ágil y peligroso): kimono con el emblema de su escuela, el sombrero de
    paja bajo que tapa la mirada, la coleta, y la mano en el puño del sable, a la cintura, a punto de desenvainar."""
    r = Retrato(hexc(OJOS["maestro"])); r.fuerte += ("saya", "saya2")
    torso_recto(r, 30, 46, 17, VERDE, "torso", caida=4, cuello=5)
    r.forma([(23, 47), (30, 62), (37, 47), (34, 47), (30, 56), (26, 47)], VERDE_O, "_cruce", suave=False)
    r.bola(41, 56, 3, 3, BLANCO, "_mon", grano=0); r.trazo([(39, 56), (43, 56)], 1, VERDE_O, "_mon_raya"); r.trazo([(41, 54), (41, 58)], 1, VERDE_O, "_mon_raya2")
    r.trazo([(13, 67), (47, 67)], 3, LACA, "_obi")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="entornado")
    r.trazo([(36, 22), (42, 30), (44, 42)], 2, PELO, "coleta")
    kasa(r, 30, 26, ancho=16, alto=9, color=mezcla(PAJA, (80, 70, 50), 0.35))
    r.forma([(23, 29), (37, 29), (37, 32), (23, 32)], (40, 34, 30), "_sombra_ala", suave=False)
    r.ojos([(26, 31), (32, 31)], 2, estilo="entornado")
    # los dos sables a la cintura, el puño hacia delante; la derecha cruza y agarra el puño del largo
    r.trazo([(4, 74), (24, 62)], 3, LACA, "saya"); r.trazo([(24, 62), (30, 58)], 3, BLANCO, "puno_largo")
    r.trazo([(6, 70), (20, 61)], 2, LACA_R, "saya2"); r.trazo([(20, 61), (24, 58)], 2, BLANCO, "puno_corto")
    r.bola(24, 62, 1.6, 1.6, ORO, "_tsuba", grano=0)
    brazo(r, (46, 53), (42, 68), (28, 60), VERDE, "brazo_d", ancho=7)
    mano(r, (28, 60), (42, 68), PIEL, "mano_d")
    brazo(r, (14, 53), (8, 66), (16, 70), VERDE, "brazo_i", ancho=7)
    mano(r, (16, 69), (8, 66), PIEL, "mano_i")
    return r

def monje():
    """Monje herbolario (apoyo): hábito azafrán, sombrero de paja que tapa la mirada y el cesto de hierbas en brazos, con
    las hojas que asoman."""
    r = Retrato(hexc(OJOS["monje"]))
    torso_recto(r, 30, 47, 16, AZAFRAN, "torso", caida=5, cuello=4)
    r.forma([(24, 48), (30, 56), (36, 48)], mezcla(AZAFRAN, (0, 0, 0), 0.3), "_cruce", suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, ancho=7, gesto="sereno")
    kasa(r, 30, 27, ancho=17, alto=12)
    r.forma([(23, 30), (37, 30), (37, 33), (23, 33)], (40, 34, 30), "_sombra_ala", suave=False)
    r.ojos([(26, 32), (32, 32)], 2, estilo="sereno")
    # las hierbas que asoman y el cesto
    for i, (x, h) in enumerate(((22, 9), (26, 12), (30, 8), (34, 11), (38, 9))):
        r.trazo([(x, 62), (x + (i - 2), 62 - h)], 2, (90, 150, 70) if i % 2 else (120, 170, 80), "hierba%d" % i)
        r.pon(x + (i - 2), 61 - h, (200, 220, 120), "_flor%d" % i)
    r.forma([(17, 62), (43, 62), (41, 74), (19, 74)], PAJA, "cesto", suave=False, textura=tejido)
    brazo(r, (15, 53), (12, 68), (20, 70), AZAFRAN, "brazo_i", ancho=7); mano(r, (20, 69), (12, 68), PIEL, "mano_i")
    brazo(r, (45, 53), (48, 68), (40, 70), AZAFRAN, "brazo_d", ancho=7); mano(r, (40, 69), (48, 68), PIEL, "mano_d")
    return r

def lider():
    """Gran Maestro de Kaishoto (18 de vida: pesado y solemne): armadura lacada de verde y oro con hombreras anchas, el
    casco con los cuernos dorados en V, la máscara negra con el bigote de hierro y el abanico de mando alzado."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("gunbai",)
    r.forma([(8, 76), (10, 54), (20, 47), (40, 47), (50, 54), (52, 76)], VERDE_O, "do", suave=False, textura=laminas)
    r.forma([(0, 72), (1, 50), (14, 44), (21, 49), (19, 72)], LACA, "sode_i", suave=False, textura=laminas)
    r.forma([(60, 72), (59, 50), (46, 44), (39, 49), (41, 72)], LACA, "sode_d", suave=False, textura=laminas)
    for y in (56, 64): r.trazo([(12, y), (48, y)], 1, ORO, "_ribete%d" % y)
    r.bola(30, 60, 3, 3, ORO, "_mon", grano=0)
    kabuto(r, 30, 14, color=VERDE_O)
    r.trazo([(26, 15), (20, 8), (14, 0)], lambda t: 3 if t < 0.5 else 2, ORO, "cuerno_i"); r.trazo([(34, 15), (40, 8), (46, 0)], lambda t: 3 if t < 0.5 else 2, ORO, "cuerno_d")
    r.bola(30, 15, 2, 2, LACA_R, "_joya", grano=0)
    r.forma([(21, 28), (39, 28), (40, 36), (36, 42), (24, 42), (20, 36)], LACA, "menpo", suave=False)
    r.trazo([(24, 38), (28, 37), (30, 38), (32, 37), (36, 38)], 1, ACERO, "_bigote")
    r.ojos([(24, 31), (33, 31)], 3, estilo="fiero")
    # el abanico de mando alzado a la derecha
    r.trazo([(50, 58), (50, 28)], 2, LACA, "gunbai_mango")
    r.forma([(43, 28), (44, 18), (50, 12), (56, 18), (57, 28), (50, 32)], LACA, "gunbai", suave=False)
    r.bola(50, 22, 3.5, 3.5, ORO, "_gunbai_sol", grano=0); r.bola(50, 22, 1.5, 1.5, LACA_R, "_gunbai_sol2", grano=0)
    brazo(r, (47, 54), (56, 62), (50, 52), VERDE_O, "brazo_d", ancho=8)
    mano(r, (50, 50), (56, 62), LACA, "manopla_d", guante=True)
    # la izquierda en el puño del sable, a la cintura
    r.trazo([(4, 76), (16, 68)], 3, LACA, "saya"); r.trazo([(16, 68), (24, 63)], 3, BLANCO, "puno_sable"); r.bola(16, 68, 1.6, 1.6, ORO, "_tsuba", grano=0)
    brazo(r, (12, 54), (8, 66), (20, 66), VERDE_O, "brazo_i", ancho=8)
    mano(r, (20, 66), (8, 66), LACA, "manopla_i", guante=True)
    return r

def piquero():
    """Lancero de templo (11 de vida, 2 de defensa: firme): sombrero de hierro lacado y plano, media máscara que tapa la
    boca, armadura lacada y el yari largo de pie, agarrado a dos manos."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("yari",)
    r.forma([(11, 76), (13, 54), (21, 48), (39, 48), (47, 54), (49, 76)], LACA_R, "do", suave=False, textura=laminas)
    for lado in (-1, 1): r.forma([(30 + lado * 19, 70), (30 + lado * 18, 52), (30 + lado * 10, 48), (30 + lado * 8, 52), (30 + lado * 9, 70)], LACA, "sode%d" % lado, suave=False, textura=laminas)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, ancho=7, gesto="alerta")
    r.forma([(22, 35), (38, 35), (38, 41), (33, 45), (27, 45), (22, 41)], LACA, "menpo", suave=False)
    r.forma([(10, 28), (30, 15), (50, 28), (30, 31)], LACA, "jingasa", suave=False)
    r.bola(30, 24, 2.5, 2.5, ORO, "_mon", grano=0)
    r.trazo([(48, 76), (48, 6)], 2, MADERA, "yari")
    r.forma([(47, 7), (48, 0), (49, 7), (48, 9)], ACERO_B, "yari_punta", suave=False)
    brazo(r, (46, 54), (55, 62), (49, 48), LACA_R, "brazo_d", ancho=7)
    mano(r, (48, 47), (55, 62), PIEL, "mano_d", guante=True)
    brazo(r, (14, 54), (22, 70), (45, 66), LACA_R, "brazo_i", ancho=7)
    mano(r, (48, 66), (22, 70), PIEL, "mano_i", guante=True)
    return r

def hostigador():
    """Arquero yabusame (a distancia y rápido: dinámico). La composición del Arquero de estepa de Okran del usuario: el
    arquero a la izquierda tensando el arco, que queda de pie en el borde, y a su lado la cabeza del caballo de frente,
    con la cabezada roja y las borlas de Yumigaoka."""
    r = Retrato(hexc(OJOS["hostigador"])); r.fuerte += ("arco", "flecha", "cabeza_c")
    BAYO = (158, 104, 62); BAYO_O = (82, 52, 32); CRIN = (46, 34, 30); CX = 22
    # el arquero
    r.forma([(CX - 16, 76), (CX - 15, 57), (CX - 10, 51), (CX + 8, 51), (CX + 13, 57), (CX + 14, 76)], VERDE, "torso", suave=False)
    r.forma([(CX - 6, 51), (CX, 62), (CX + 6, 51)], BLANCO, "_cruce", suave=False)
    cuello(r, CX, 41, 51, 4, PIEL)
    cara_neutra(r, CX, 25, ancho=7, gesto="entornado")
    panuelo(r, CX, 36, VERDE_O, ancho=8)
    kasa(r, CX, 27, ancho=15, alto=10)
    r.forma([(CX - 7, 30), (CX + 7, 30), (CX + 7, 33), (CX - 7, 33)], (40, 34, 30), "_sombra_ala", suave=False)
    r.ojos([(CX - 4, 32), (CX + 2, 32)], 2, estilo="entornado")
    PUNTA_A, PUNTA_B, NUDO = (7, 2), (7, 76), (CX - 1, 45)
    r.trazo([PUNTA_A, (3, 22), (2, 48), (4, 64), PUNTA_B], 2, (150, 100, 60), "arco")
    r.linea(PUNTA_A, NUDO, BLANCO, "_cuerda"); r.linea(PUNTA_B, NUDO, BLANCO, "_cuerda")
    brazo(r, (CX - 12, 54), (8, 51), (4, 48), VERDE, "brazo_arco", ancho=5)
    mano(r, (3, 48), (8, 51), PIEL, "mano_arco", guante=True)
    r.trazo([NUDO, (0, 47)], 1, (196, 166, 116), "flecha")
    brazo(r, (CX + 10, 53), (CX + 17, 43), (NUDO[0] + 1, NUDO[1]), VERDE, "brazo_cuerda", ancho=5)
    mano(r, NUDO, (CX + 17, 43), PIEL, "mano_cuerda", guante=True)
    # el caballo, la cabeza de frente a la derecha
    r.forma([(38, 76), (40, 66), (58, 66), (60, 76)], BAYO_O, "cuello_c", suave=False)
    for lado in (-1, 1):
        X = lambda d: 49 + lado * d
        r.forma([(X(4), 22), (X(8), 8), (X(10), 22)], BAYO, "oreja%d" % lado, suave=False)
        r.forma([(X(6), 20), (X(8), 12), (X(9), 20)], BAYO_O, "_oreja_in%d" % lado, suave=False)
    r.forma([(39, 26), (43, 19), (49, 17), (55, 19), (59, 26), (60, 36), (57, 48), (56, 60), (54, 70), (49, 73), (44, 70), (42, 60), (41, 48), (38, 36)], BAYO, "cabeza_c", suave=False)
    r.forma([(44, 18), (49, 14), (54, 18), (52, 24), (49, 22), (46, 24)], CRIN, "copete", suave=False)
    r.forma([(48, 26), (50, 26), (51, 50), (50, 62), (48, 62), (47, 50)], (232, 226, 214), "_lucero", suave=False)
    r.forma([(43, 62), (55, 62), (54, 70), (49, 73), (44, 70)], mezcla(BAYO, (40, 30, 30), 0.35), "_morro", suave=False)
    for x in (45, 52): r.pon(x, 67, (24, 16, 14), "_ollar"); r.pon(x + 1, 67, (24, 16, 14), "_ollar")
    for x in (41, 56):
        r.pon(x, 34, (24, 16, 14), "_ojo_c"); r.pon(x + 1, 34, (24, 16, 14), "_ojo_c"); r.pon(x + (1 if x < 49 else 0), 33, (220, 210, 200), "_brillo_c")
    # la cabezada roja con las borlas
    r.trazo([(40, 28), (58, 28)], 1, LACA_R, "_frontalera"); r.trazo([(42, 56), (56, 56)], 1, LACA_R, "_muserola")
    for x in (40, 58): r.trazo([(x, 28), (x + (2 if x < 49 else -2), 56)], 1, LACA_R, "_carrillera%d" % x)
    for (x, y) in ((40, 58), (58, 58)): r.trazo([(x, y), (x, y + 6)], 2, (200, 60, 50), "_borla%d" % x)
    return r

def kirin():
    """Kirin (vuela, 15 de vida, ataque 5: imponente y místico): ciervo dragón de perfil a tres cuartos, escamas de jade,
    un solo cuerno, la crin de rayos que se levanta detrás y los bigotes largos del morro."""
    r = Retrato(hexc(OJOS["kirin"])); r.fuerte += ("cabeza_k", "cuerno")
    JADE = (88, 176, 128); JADE_O = (40, 96, 70); RAYO = (246, 244, 170); CUERNO = (236, 220, 170)
    escama = lambda x, y, k, c: mezcla(c, (10, 40, 26), 0.35) if (x + (y // 2) * 2) % 4 == 0 and y % 2 == 0 else (mezcla(c, (255, 255, 255), 0.18) if (x + y) % 4 == 1 and k <= 1 else None)
    # la crin de rayos detrás del cuello
    for i, (x0, y0) in enumerate(((42, 24), (47, 30), (51, 38), (54, 47), (56, 57))):
        pts = [(x0, y0), (x0 + 6, y0 - 3), (x0 + 4, y0 - 5), (x0 + 10, y0 - 9)]
        for a, b in zip(pts, pts[1:]): r.linea(a, b, RAYO, "rayo%d" % i)
    r.forma([(24, 76), (28, 52), (36, 40), (46, 36), (56, 44), (60, 60), (60, 76)], JADE, "cuello_k", suave=False, textura=escama)
    r.forma([(28, 76), (32, 58), (38, 50), (44, 76)], mezcla(JADE, (230, 220, 170), 0.5), "_pecho", suave=False, textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.2) if y % 3 == 0 else None)
    # la cabeza mirando a la izquierda, el morro largo
    r.forma([(46, 30), (42, 20), (34, 15), (24, 17), (16, 24), (8, 32), (5, 38), (8, 43), (18, 44), (28, 42), (38, 42), (46, 37)], JADE, "cabeza_k", suave=False, textura=escama)
    r.forma([(6, 39), (18, 40), (28, 40), (28, 43), (18, 45), (8, 44)], JADE_O, "_mandibula", suave=False)
    r.trazo([(8, 40), (20, 41)], 1, (20, 30, 24), "_boca")
    r.pon(8, 35, (20, 30, 24), "_ollar"); r.pon(9, 35, (20, 30, 24), "_ollar")
    r.trazo([(30, 24), (24, 22)], 1, JADE_O, "_ceja")
    r.ojos([(26, 26)], 3, gesto=False)
    # el cuerno único, en espiral, y la oreja
    r.trazo([(32, 17), (34, 9), (38, 2)], lambda t: 3 if t < 0.4 else 2 if t < 0.8 else 1, CUERNO, "cuerno")
    for y in (13, 9, 6): r.pon(34 + (13 - y) * 0.45, y, mezcla(CUERNO, (0, 0, 0), 0.35), "_espiral")
    r.forma([(40, 20), (46, 14), (45, 24)], JADE_O, "oreja", suave=False)
    # los bigotes largos y la barba
    r.trazo([(10, 42), (4, 48), (2, 56), (6, 62)], 1, RAYO, "bigote1"); r.trazo([(14, 43), (12, 52), (16, 58)], 1, RAYO, "bigote2")
    r.forma([(18, 44), (26, 44), (24, 52), (21, 56), (19, 50)], RAYO, "barba", suave=False)
    motas(r, [(4, 14), (12, 8), (52, 10), (58, 22), (2, 26)], RAYO)
    return r

TROPAS = [("guerrero", "Discipulo", guerrero), ("cazador", "Arquero", cazador), ("arcanista", "Monje Senkai", arcanista),
          ("paladin", "Guardian", paladin), ("picaro", "Sombra", picaro), ("maestro", "Maestro", maestro), ("monje", "Herbolario", monje),
          ("lider", "Gran Maestro", lider), ("piquero", "Lancero", piquero), ("hostigador", "Yabusame", hostigador), ("kirin", "Kirin", kirin)]
NO_TOCAR = {"kirin", "guerrero", "cazador", "arcanista", "paladin", "picaro", "maestro", "monje", "lider", "piquero", "hostigador"}   # redibujados por el usuario (24-dic-2026, seosan_recolor.py): no se regeneran
TONO_TROPA = {"guerrero": "oliva", "cazador": "rosado", "arcanista": "claro", "paladin": "tostado", "picaro": "oliva", "maestro": "claro",
              "monje": "tostado", "lider": "oliva", "piquero": "rosado", "hostigador": "claro", "kirin": "claro"}

if __name__ == "__main__":
    correr(sys.modules[__name__], TROPAS, CARPETA, OJOS, TONO_TROPA, "seosan_a_mano.png", NO_TOCAR)
