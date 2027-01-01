"""Hijos del Acero, a mano. Mercenarios que solo cazan monstruos (origen internacional): cuero, pieles, trofeos de caza,
acero y el gris pizarra de su bandera. Mismo método que Dolbred y la Compañía:
- caras cubiertas o ambiguas (celadas, máscara de filtros, pañuelos, alas de sombrero, cuellos de piel);
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
  magia = mística;
- las manos agarran; torsos con esquinas; tonos de piel variados (la mayoría claros y medios) y calibrados con
  guardar_piel; los jinetes llevan el caballo del Jinete de Brurland del usuario con su color.
Uso: python hijos_retratos.py [clave ...]   (escribe en assets/fractura/retratos/hijos-del-acero/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, hoja, W, H
from nikaalia_retratos import cuello, sombrero, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto, hacha
import dolbred_retratos as DR
from dolbred_retratos import cara_neutra, en, motas, TONOS
from compania_retratos import panuelo, caballo, jinete_base

SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos")
CARPETA = "hijos-del-acero"
OJOS = {k: "#ffd27a" for k in ("guerrero", "cazador", "paladin", "picaro", "ballestero", "halconero", "curandero", "lider", "piquero", "jinete", "hostigador")}
OJOS["arcanista"] = "#9af27a"

PIEL = TONOS["tostado"]
CUERO = (114, 84, 58); CUERO_O = (82, 60, 44); PIZARRA = (70, 84, 98); ACERO = (150, 156, 166); LOBO = (112, 106, 98)
MONTE = (80, 90, 62); MADERA = (120, 88, 56); HUESO = (218, 204, 172); SANGRE = (124, 40, 36); BLANCO = (220, 214, 200)

def piel_bestia(r, pts, color, pieza):
    """una piel de animal: borde dentado, planos lisos y alguna veta suelta (como el pelo del Acechador del usuario)"""
    return r.forma(pts, color, pieza, suave=False,
                   textura=lambda x, y, k, c: mezcla(c, (20, 14, 12), 0.35) if (x * 2 - y) % 11 == 0 and (x * 5 + y * 3) % 7 < 3 else None)

def acolchado(x, y, k, c):
    """gambesón acolchado: las costuras verticales hunden la tela y cada franja abulta"""
    if x % 4 == 0: return mezcla(c, (0, 0, 0), 0.35)
    if x % 4 == 1: return mezcla(c, (255, 255, 255), 0.15)
    return None

def cinto(r, x0, x1, y, hebilla_x=None, bolsa_x=None):
    """el cinto de cuero con su hebilla y, si se pide, una bolsa colgando"""
    r.trazo([(x0, y), (x1, y)], 2, (60, 44, 32), "_cinto%d" % y)
    hx = hebilla_x if hebilla_x is not None else (x0 + x1) // 2
    r.forma([(hx - 2, y - 1), (hx + 2, y - 1), (hx + 2, y + 2), (hx - 2, y + 2)], (176, 150, 96), "_hebilla%d" % y, suave=False)
    r.pon(hx, y, (60, 44, 32), "_hebilla%d" % y)
    if bolsa_x is not None:
        r.forma([(bolsa_x - 3, y + 1), (bolsa_x + 3, y + 1), (bolsa_x + 3, y + 8), (bolsa_x - 3, y + 8)], CUERO_O, "_bolsa%d" % bolsa_x, suave=False)
        r.trazo([(bolsa_x - 3, y + 3), (bolsa_x + 3, y + 3)], 1, mezcla(CUERO_O, (0, 0, 0), 0.4), "_solapa%d" % bolsa_x)

def brazal(r, a, b, color=CUERO_O):
    """un brazal de cuero sobre el antebrazo (de a hacia b), con sus correas"""
    r.trazo([a, b], 4, color, "_brazal%d" % int(a[0]))
    for t in (0.3, 0.7):
        x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        r.pon(x, y, mezcla(color, (255, 255, 255), 0.35), "_correa_brazal%d" % int(a[0]))

def cuerpo_capa(r, cx, color, pliegue=None):
    """el cuerpo del Ballestero montado, de pie: hombros estrechos pegados a la cabeza y la capa que se abre hacia abajo
    como una A, con sus pliegues verticales"""
    pl = pliegue or mezcla(color, (0, 0, 0), 0.35)
    r.forma([(cx - 10, 45), (cx + 10, 45), (cx + 17, 53), (cx + 22, 64), (cx + 25, 76), (cx - 25, 76), (cx - 22, 64), (cx - 17, 53)], color, "torso", suave=False)
    for dx, y0 in ((-12, 58), (-5, 54), (6, 56), (14, 60)): r.trazo([(cx + dx, y0), (cx + dx * 1.3, 76)], 1, pl, "_pliegue%d" % dx)

def sombra_bajo_brazo(r, pts, color, f=0.75):
    """el forro de la capa (como en el Ballestero montado retocado por el usuario): al alzar el brazo, la capa se levanta y
    deja ver el interior, muy oscuro, con un pliegue suelto; el canto de la capa, algo más claro, lo separa de la tela de
    fuera. Así el brazo destaca encima y el cuerpo se lee como una capa"""
    pix = r.mascara(pts, suave=False)
    FORRO = mezcla(color, (18, 14, 26), f)
    for (x, y) in pix:
        if r.px.get((x, y), (None, ""))[1] == "torso": r.pon(x, y, FORRO, "_forro")
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    cx = (min(xs) + max(xs)) // 2
    r.trazo([(cx, min(ys) + 8), (cx - 1, max(ys))], 1, mezcla(FORRO, (0, 0, 0), 0.5), "_pliegue_forro")
    # el canto de la capa: el borde del lado de dentro (el más cercano al centro del cuerpo)
    canto = sorted(pts, key=lambda p: abs(p[0] - 30))[:2]
    canto.sort(key=lambda p: p[1])
    r.trazo(canto, 1, mezcla(color, (255, 255, 255), 0.25), "_canto_capa")

def capucha_alta(r, cx, top, color):
    """la capucha del Ballestero montado: enmarca la cara y baja hasta los hombros, sin cuello a la vista"""
    r.forma([(cx - 10, top + 30), (cx - 10, top + 12), (cx - 6, top + 3), (cx, top), (cx + 7, top + 3), (cx + 11, top + 12), (cx + 11, top + 30),
             (cx + 7, top + 24), (cx + 7, top + 12), (cx, top + 8), (cx - 7, top + 12), (cx - 7, top + 24)], color, "capucha", suave=False)

def capacete_ala(r, cx, y, color=ACERO, pieza="capacete"):
    """capacete de ala ancha (sombrero de hierro), con la copa redonda"""
    r.forma([(cx - 14, y + 1), (cx - 8, y - 1), (cx, y - 1), (cx + 8, y - 1), (cx + 14, y + 1), (cx + 8, y + 3), (cx, y + 3), (cx - 8, y + 3)], color, pieza + "_ala", suave=False)
    r.forma([(cx - 8, y), (cx - 7, y - 7), (cx - 3, y - 10), (cx + 3, y - 10), (cx + 7, y - 7), (cx + 8, y)], color, pieza + "_copa", suave=False)
    r.trazo([(cx - 4, y - 9), (cx - 6, y - 3)], 1, mezcla(color, (255, 255, 255), 0.4), "_" + pieza + "_luz")

# ---------------- las tropas ----------------
def guerrero():
    """Alanceador de caza (12 de vida, 2 de defensa: firme): abrigo largo de cuero con trofeos (un collar de garras y
    colmillos, la piel de un lobo al hombro), capucha corta y pañuelo, y la lanza de jabalí con su travesaño, agarrada
    a la altura del pecho."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("lanza",)
    torso_recto(r, 30, 46, 18, CUERO, "torso", caida=4, cuello=5)
    for lado in (-1, 1): r.forma([(30 + lado * 2, 48), (30 + lado * 9, 50), (30 + lado * 7, 76), (30 + lado * 3, 76)], CUERO_O, "solapa%d" % lado, suave=False)
    piel_bestia(r, [(9, 60), (10, 50), (16, 45), (26, 45), (24, 52), (18, 56), (14, 62)], LOBO, "piel_hombro")
    # el collar de trofeos: garras y colmillos colgando de una cuerda
    for i in range(9):
        x = 22 + i * 2; y = 51 + round(4 * (1 - ((i - 4) / 4.0) ** 2))
        r.pon(x, y, CUERO_O, "_cuerda")
        if i % 2 == 0: r.pon(x, y + 1, HUESO, "_trofeo"); r.pon(x, y + 2, mezcla(HUESO, (0, 0, 0), 0.3), "_trofeo")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, gesto="fiero")
    panuelo(r, 30, 34, PIZARRA)
    r.forma([(19, 46), (19, 28), (23, 18), (30, 15), (37, 18), (41, 28), (41, 46), (37, 40), (37, 27), (30, 23), (23, 27), (23, 40)], CUERO_O, "capucha", suave=False)
    # la lanza de jabalí: hoja de hoja de laurel y el travesaño atado debajo
    r.trazo([(49, 76), (49, 12)], 3, MADERA, "lanza")
    r.forma([(49, 0), (52, 6), (49, 14), (46, 6)], ACERO, "lanza_hoja", suave=False)
    r.trazo([(49, 1), (49, 12)], 1, mezcla(ACERO, (255, 255, 255), 0.4), "_lanza_arista")
    r.trazo([(43, 16), (55, 16)], 2, ACERO, "lanza_travesano"); r.trazo([(48, 17), (50, 19)], 1, CUERO, "_atadura")
    brazo(r, (12, 53), (9, 68), (12, 84), CUERO, "brazo_i", ancho=7)
    brazo(r, (47, 53), (55, 64), (49, 58), CUERO, "brazo_d", ancho=7)
    mano(r, (49, 56), (55, 64), PIEL, "mano_d", guante=True)
    return r

def cazador():
    """Batidor de caza (a distancia y rápido: dinámico). El cuerpo del Ballestero montado: la capucha que enmarca la cara
    y baja a los hombros (el sombrero de ala encima, con su pluma), hombros estrechos y la capa que se abre hacia abajo con
    sus pliegues; la aljaba a la espalda asoma por el hombro. Tensa el arco, de pie a la izquierda: el brazo del arco
    estirado y grueso con su brazal, el puño en el agarre; la otra mano tira de la cuerda hasta la barbilla con el codo
    alzado atrás; la flecha cruza por delante."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("arco", "flecha")
    CX = 34
    r.trazo([(42, 58), (50, 30)], 4, CUERO_O, "aljaba")
    for i, x in enumerate((47, 50, 53)): r.trazo([(x - 1, 32), (x, 26)], 2, (230, 222, 200) if i != 1 else (170, 60, 50), "_pluma%d" % i)
    cuerpo_capa(r, CX - 2, CUERO)
    sombra_bajo_brazo(r, [(CX - 12, 47), (CX - 6, 52), (CX - 8, 76), (CX - 28, 76), (CX - 23, 60), (CX - 18, 51)], CUERO)
    sombra_bajo_brazo(r, [(CX + 8, 49), (CX + 15, 53), (CX + 22, 76), (CX + 10, 76), (CX + 6, 58)], CUERO, f=0.4)
    cinto(r, CX - 21, CX + 17, 68, bolsa_x=CX + 8)
    cuello(r, CX - 2, 40, 48, 4, PIEL)
    cara_neutra(r, CX - 2, 24, ancho=7, gesto="entornado")
    panuelo(r, CX - 2, 35, (96, 74, 52), ancho=8)
    capucha_alta(r, CX - 2, 17, MONTE)
    sombrero(r, CX - 2, 24, 15, 7, 8, (78, 66, 52), inclina=-2, banda=MONTE, curva=1)
    r.trazo([(CX + 6, 16), (CX + 12, 8)], 2, (196, 190, 170), "pluma")
    PUNTA_A, PUNTA_B, NUDO = (9, 2), (9, 76), (CX - 3, 44)
    brazo(r, (CX - 13, 51), (12, 50), (5, 47), CUERO, "brazo_arco", ancho=8); brazal(r, (12, 50), (7, 48))
    brazo(r, (CX + 9, 51), (CX + 20, 40), (NUDO[0] + 1, NUDO[1]), CUERO, "brazo_cuerda", ancho=8)
    r.trazo([PUNTA_A, (4, 22), (3, 47), (5, 64), PUNTA_B], 2, (140, 102, 62), "arco")
    r.linea(PUNTA_A, NUDO, BLANCO, "_cuerda"); r.linea(PUNTA_B, NUDO, BLANCO, "_cuerda")
    mano(r, (4, 47), (12, 50), PIEL, "mano_arco", guante=True)
    r.trazo([NUDO, (0, 46)], 1, (196, 166, 116), "flecha")
    for (x, y) in ((NUDO[0] - 1, 43), (NUDO[0] - 2, 45)): r.pon(x, y, BLANCO, "_pluma_flecha")
    mano(r, NUDO, (CX + 20, 40), PIEL, "mano_cuerda", guante=True)
    return r

def arcanista():
    """Alquimista de cazadores (magia: místico): capucha de cuero y la máscara de filtros que tapa toda la cara (gafas de
    cristal verde y dos filtros a los lados de la boca), la bandolera de frascos, y un frasco alzado que suelta vapor verde."""
    r = Retrato(hexc(OJOS["arcanista"])); r.fuerte += ("frasco",)
    VAPOR = (150, 230, 140)
    torso_recto(r, 30, 46, 16, CUERO_O, "torso", caida=4, cuello=5)
    r.trazo([(16, 50), (44, 74)], 3, CUERO, "bandolera")
    for i in range(4):
        x = 21 + i * 6; y = 55 + i * 5
        r.forma([(x, y - 2), (x + 2, y - 2), (x + 2, y + 2), (x, y + 2)], (120, 210, 120) if i % 2 == 0 else (90, 160, 140), "frasco_b%d" % i, suave=False)
    r.forma([(17, 48), (18, 28), (23, 17), (30, 14), (37, 17), (42, 28), (43, 48)], CUERO, "capucha", suave=False)
    # la máscara de filtros
    r.forma([(22, 24), (38, 24), (39, 34), (35, 43), (25, 43), (21, 34)], (96, 90, 80), "mascara", suave=False)
    for cx in (26, 34):
        r.bola(cx, 29, 3.2, 3, (50, 46, 40), "montura%d" % cx, grano=0)
        r.bola(cx, 29, 2.2, 2, (90, 150, 90), "cristal%d" % cx, grano=0)
    r.ojos([(25, 29), (33, 29)], 2, gesto=False)
    for lado in (-1, 1):
        r.forma([(30 + lado * 4, 36), (30 + lado * 9, 35), (30 + lado * 10, 41), (30 + lado * 5, 42)], ACERO, "filtro%d" % lado, suave=False)
        for y in (37, 39): r.pon(30 + lado * 7, y, (60, 62, 70), "_rejilla")
    r.forma([(28, 36), (32, 36), (32, 41), (28, 41)], (70, 66, 60), "boquilla", suave=False)
    # el frasco alzado y el vapor
    brazo(r, (44, 53), (52, 60), (46, 44), CUERO_O, "brazo_d", ancho=6)
    r.forma([(44, 36), (48, 36), (50, 42), (42, 42)], (160, 210, 170), "frasco", suave=False)
    r.forma([(43, 39), (49, 39), (50, 42), (42, 42)], (110, 220, 110), "frasco_liquido", suave=False)
    mano(r, (46, 44), (52, 60), PIEL, "mano_d", guante=True)
    motas(r, [(45, 33), (47, 30), (44, 27), (48, 25), (46, 22), (50, 28)], VAPOR)
    resplandor(r, 46, 38, 11, (120, 230, 110), 0.3, salvo=("frasco", "frasco_liquido"))
    brazo(r, (15, 53), (11, 68), (14, 84), CUERO_O, "brazo_i", ancho=6)
    return r

def paladin():
    """Escudero de cacería (16 de vida, 4 de defensa: muy pesado): ancho y plantado, capacete de ala con babera, y el escudo
    de torre delante, pintado de pizarra, con tres zarpazos que han arrancado la pintura; el hacha alzada en la derecha, apoyada en el hombro, y una piel de lobo sobre el otro hombro."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("escudo", "hacha")
    r.forma([(2, 76), (3, 58), (8, 50), (18, 46), (30, 46), (42, 46), (52, 50), (57, 58), (58, 76)], ACERO, "coraza", suave=False)
    for lado in (-1, 1):
        for i, y in enumerate((46, 50)):
            X = lambda d: 30 + lado * d
            r.forma([(X(13), y + 6), (X(15), y), (X(25), y - 2), (X(30), y + 2), (X(29), y + 7), (X(17), y + 8)], mezcla(ACERO, (0, 0, 0), 0.1 * i), "hombrera%d%d" % (lado, i), suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 25, gesto="sereno")
    r.forma([(21, 46), (21, 36), (30, 37), (39, 36), (39, 46), (30, 48)], ACERO, "babera", suave=False)
    capacete_ala(r, 30, 27)
    piel_bestia(r, [(30, 46), (44, 44), (54, 48), (58, 56), (52, 56), (46, 52), (38, 50)], LOBO, "piel_hombro")
    # el hacha alzada, apoyada en el hombro derecho, la mano en el mango
    brazo(r, (48, 54), (58, 66), (48, 60), ACERO, "brazo_d", ancho=8); brazal(r, (56, 65), (50, 61))
    hacha(r, (44, 74), (55, 30), (55, 34), lado=1, grande=0.75)
    mano(r, (47, 60), (58, 66), CUERO_O, "manopla_d", ancho=3, guante=True)
    # el escudo de torre delante, con los zarpazos
    r.forma([(4, 76), (4, 44), (8, 40), (30, 40), (34, 44), (34, 76)], PIZARRA, "escudo", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (30, 36, 44), 0.35) if x in (11, 19, 27) else None)
    for (x, y) in ((5, 42), (33, 42), (5, 74), (33, 74), (19, 41)): r.pon(x, y, (190, 192, 200), "_clavo")
    r.trazo([(5, 41), (33, 41)], 2, ACERO, "_borde")
    for x in (4, 33): r.trazo([(x, 44), (x, 76)], 1, ACERO, "_borde_lado%d" % x)
    r.bola(19, 58, 3, 3, ACERO, "_bloca", grano=0); r.pon(18, 57, (220, 224, 230), "_bloca")
    for k in range(3):
        r.trazo([(12 + k * 5, 46), (20 + k * 5, 66)], 1, (176, 140, 96), "_zarpazo%d" % k)
        r.trazo([(13 + k * 5, 46), (21 + k * 5, 66)], 1, (96, 70, 46), "_zarpazo%d" % k)
    return r

def picaro():
    """Rastreador (movimiento 4: ágil): agazapado bajo la capucha hecha con la cabeza de un lobo (orejas y hocico sobre la
    frente), capa de pieles y pañuelo; un cuchillo de desollar en cada mano, uno al revés."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("cuchillo",)
    piel_bestia(r, [(6, 76), (8, 58), (14, 50), (30, 47), (46, 50), (53, 56), (58, 66), (54, 66), (57, 74), (52, 72), (54, 76)], LOBO, "capa")
    r.forma([(16, 76), (17, 58), (21, 53), (30, 51), (39, 53), (43, 60), (43, 76)], CUERO_O, "torso", suave=False)
    r.off = (0, 4)
    piel_bestia(r, [(15, 48), (16, 32), (21, 22), (30, 18), (39, 22), (44, 32), (45, 48), (38, 42), (37, 30), (30, 26), (23, 30), (22, 42)], LOBO, "capucha")
    for lado in (-1, 1): r.forma([(30 + lado * 6, 22), (30 + lado * 10, 13), (30 + lado * 11, 24)], LOBO, "oreja%d" % lado, suave=False)
    r.forma([(25, 22), (35, 22), (34, 28), (30, 30), (26, 28)], mezcla(LOBO, (40, 34, 30), 0.3), "hocico", suave=False)
    r.forma([(28, 27), (32, 27), (31, 29), (29, 29)], (24, 20, 20), "trufa", suave=False)
    r.forma([(23, 31), (37, 31), (37, 38), (23, 38)], (36, 30, 28), "sombra_cara", suave=False)
    r.ojos([(26, 33), (32, 33)], 2, estilo="astuto")
    panuelo(r, 30, 36, (90, 70, 52), ancho=7)
    r.off = (0, 0)
    # los cuchillos de desollar: hoja corta y curva
    for lado, (hx, hy), codo, alreves in ((-1, (14, 60), (10, 71), True), (1, (46, 50), (52, 63), False)):
        brazo(r, (20 if lado < 0 else 40, 55), codo, (hx, hy + 1), CUERO_O, "brazo_%d" % lado, ancho=5)
        ux, uy = codo[0] - hx, codo[1] - hy; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
        if alreves: a, b, m = (hx + ux * 2, hy + uy * 2), (hx + ux * 9 - uy * 3, hy + uy * 9 + ux * 3), (hx + ux * 6 - uy * 2.5, hy + uy * 6 + ux * 2.5)
        else: a, b, m = (hx - ux * 2, hy - uy * 2), (hx - ux * 9 + uy * 2, hy - uy * 9 - ux * 2), (hx - ux * 6 + uy * 2.5, hy - uy * 6 - ux * 2.5)
        r.trazo([a, m, b], lambda t: 2 if t < 0.6 else 1, (214, 216, 222), "cuchillo%d" % lado)
        mano(r, (hx, hy), codo, PIEL, "mano_%d" % lado, guante=True)
    return r

def ballestero():
    """Ballestero pesado (a distancia: dinámico): la celada cerrada (solo la ranura de la vista) con sus remaches, asentada
    sobre el gorjal de malla que baja hasta los hombros (la cabeza no flota); el gambesón acolchado bajo el peto remachado
    y una hombrera; la ballesta pesada cruzada en diagonal y lista, apuntando arriba a la izquierda: la mano de delante bajo
    la caja, la de atrás en la empuñadura junto a la cadera; la pala de acero gruesa con el estribo, la cuerda montada, el
    virote puesto y el torno en la culata. La aljaba al costado."""
    r = Retrato(hexc(OJOS["ballestero"])); r.fuerte += ("ballesta_caja", "ballesta_pala", "aljaba")
    MALLA = (118, 124, 134)
    r.forma([(46, 56), (53, 54), (55, 76), (47, 76)], CUERO_O, "aljaba", suave=False)
    for x in (47, 49, 51): r.trazo([(x, 56), (x + 1, 48)], 1, (150, 120, 80), "_virote_aljaba"); r.pon(x + 1, 47, BLANCO, "_pluma_virote")
    r.forma([(6, 76), (7, 58), (12, 51), (22, 47), (38, 47), (47, 51), (50, 58), (50, 76)], PIZARRA, "torso", suave=False, textura=acolchado)
    r.forma([(15, 76), (15, 56), (20, 50), (38, 50), (43, 56), (43, 76)], ACERO, "peto", suave=False)
    for y in range(52, 76): r.pon(29, y, mezcla(ACERO, (255, 255, 255), 0.35), "_arista")
    for x in range(17, 42, 4): r.pon(x, 57, (210, 214, 222), "_remache_peto")
    r.trazo([(15, 56), (20, 50), (38, 50), (43, 56)], 1, mezcla(ACERO, (0, 0, 0), 0.4), "_borde_peto")
    cinto(r, 15, 43, 68, hebilla_x=29)
    # el gorjal de malla: baja de la celada y se abre sobre los hombros
    r.forma([(19, 38), (39, 38), (42, 46), (47, 51), (36, 53), (29, 54), (22, 53), (11, 51), (16, 46)], MALLA, "gorjal", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (40, 44, 52), 0.45) if y % 2 == 0 and (x + y // 2) % 2 == 0 else None)
    r.trazo([(11, 51), (22, 53), (29, 54), (36, 53), (47, 51)], 1, mezcla(MALLA, (0, 0, 0), 0.45), "_borde_gorjal")
    # la celada, asentada sobre el gorjal
    r.forma([(17, 42), (16, 28), (20, 19), (27, 15), (35, 17), (40, 24), (43, 36), (41, 42), (29, 44)], ACERO, "celada", suave=False)
    r.forma([(18, 28), (37, 28), (37, 31), (18, 31)], (30, 30, 36), "ranura", suave=False)
    r.ojos([(22, 29), (30, 29)], 2, estilo="entornado")
    r.trazo([(18, 34), (37, 34)], 1, mezcla(ACERO, (0, 0, 0), 0.3), "_borde_visera")
    r.trazo([(22, 18), (19, 24)], 1, mezcla(ACERO, (255, 255, 255), 0.45), "_luz_celada")
    for (x, y) in ((18, 33), (37, 33), (40, 38), (27, 17)): r.pon(x, y, (210, 214, 222), "_remache")
    # los brazos primero: la ballesta va delante de ellos y las manos la agarran encima
    brazo(r, (14, 53), (6, 62), (19, 50), PIZARRA, "brazo_i", ancho=6); brazal(r, (7, 60), (17, 51))
    r.forma([(45, 48), (52, 49), (53, 56), (47, 57)], ACERO, "hombrera", suave=False)
    brazo(r, (46, 54), (52, 67), (38, 65), PIZARRA, "brazo_d", ancho=6); brazal(r, (50, 66), (40, 65))
    CULATA, PUNTA = (42, 70), (10, 40)
    r.trazo([CULATA, PUNTA], 4, (132, 94, 60), "ballesta_caja")
    r.trazo([(20, 30), (10, 38), (3, 50)], 3, ACERO, "ballesta_pala")
    r.trazo([(8, 37), (5, 34), (8, 32), (11, 35)], 1, (110, 112, 120), "_estribo")
    NUEZ = (29, 58)
    r.linea((20, 30), NUEZ, BLANCO, "_cuerda"); r.linea((3, 50), NUEZ, BLANCO, "_cuerda")
    r.trazo([NUEZ, (9, 38)], 2, (150, 120, 80), "_virote"); r.pon(8, 37, (210, 214, 222), "_virote")
    r.bola(43, 71, 3, 3, (90, 86, 84), "torno", grano=0); r.pon(43, 71, (190, 190, 196), "torno")
    mano(r, (19, 49), (6, 62), PIEL, "mano_i", guante=True)
    mano(r, (38, 65), (52, 67), PIEL, "mano_d", guante=True)
    return r

def halconero():
    """Halconero (a distancia: dinámico). El cuerpo del Ballestero montado: capucha que enmarca la cara y baja a los
    hombros, hombros estrechos y la capa que se abre hacia abajo con sus pliegues. El brazo alzado es grueso: el hombro
    pegado a la capucha, el codo abierto hacia el borde y el antebrazo que sube con el guante hasta el codo; en el puño, el
    halcón con las alas medio abiertas, la caperuza con su penacho, el pico ganchudo y las garras sobre el guante. La otra
    mano voltea el señuelo de plumas de su cordel."""
    r = Retrato(hexc(OJOS["halconero"])); r.fuerte += ("halcon", "ala", "guante_largo")
    PARDO = (124, 84, 52); CLARO = (216, 200, 170); OSC = (70, 48, 32); CX = 32
    cuerpo_capa(r, CX, MONTE)
    sombra_bajo_brazo(r, [(CX - 10, 47), (CX - 4, 52), (CX - 6, 76), (CX - 26, 76), (CX - 21, 60), (CX - 16, 51)], MONTE)
    r.trazo([(CX - 14, 52), (CX + 16, 74)], 2, CUERO, "_correa")
    cinto(r, CX - 19, CX + 19, 66, bolsa_x=CX + 10)
    cuello(r, CX, 38, 46, 4, PIEL)
    cara_neutra(r, CX, 22, gesto="alerta")
    panuelo(r, CX, 33, (104, 80, 56))
    capucha_alta(r, CX, 14, (96, 84, 62))
    # el brazo alzado a la izquierda, grueso, con el guante hasta el codo
    brazo(r, (CX - 11, 50), (5, 43), (11, 29), MONTE, "brazo_i", ancho=8)
    r.trazo([(6, 41), (11, 29)], 6, (150, 110, 68), "guante_largo")
    r.trazo([(4, 39), (9, 38)], 1, (110, 80, 50), "_vuelta_guante")
    mano(r, (11, 28), (5, 43), (150, 110, 68), "guante", ancho=3.2, guante=True)
    r.off = (-1, -9)    # el halcón, posado en el puño alzado
    for lado in (-1, 1):
        r.forma([(13 + lado * 2, 26), (13 + lado * 12, 14), (13 + lado * 15, 18), (13 + lado * 13, 28), (13 + lado * 6, 34)], PARDO, "ala%d" % lado, suave=False)
        for k in range(3): r.linea((13 + lado * 3, 30), (13 + lado * (10 + k * 2), 16 + k * 4), OSC, "_remera%d%d" % (lado, k))
    r.forma([(9, 36), (8, 26), (10, 20), (13, 18), (16, 20), (18, 26), (17, 36)], PARDO, "halcon", suave=False)
    r.forma([(10, 26), (13, 24), (16, 26), (17, 31), (13, 36), (9, 31)], CLARO, "pecho", suave=False, textura=lambda x, y, k, c: OSC if (x * 2 + y * 3) % 7 == 0 and y > 26 else None)
    r.forma([(10, 21), (12, 16), (16, 17), (16, 22)], (110, 40, 36), "caperuza", suave=False)
    r.trazo([(13, 16), (13, 12)], 1, (220, 200, 120), "_penacho")
    r.forma([(10, 21), (7, 22), (8, 24), (10, 23)], (60, 60, 66), "pico", suave=False)
    for x in (11, 14): r.trazo([(x, 36), (x, 38)], 1, (210, 180, 70), "_garra")
    r.off = (0, 0)
    # la otra mano voltea el señuelo
    brazo(r, (CX + 12, 51), (CX + 20, 62), (CX + 15, 70), MONTE, "brazo_d", ancho=8)
    mano(r, (CX + 15, 70), (CX + 20, 62), PIEL, "mano_d", guante=True)
    r.linea((CX + 15, 72), (56, 58), (190, 180, 160), "_cordel")
    r.forma([(54, 56), (58, 54), (60, 58), (57, 61)], (150, 110, 70), "señuelo", suave=False)
    for (x, y) in ((56, 53), (59, 55), (58, 52)): r.pon(x, y, CLARO, "_pluma_senuelo")
    return r

def curandero():
    """Curandero de cacería (apoyo): capucha de lana y pañuelo, la bolsa de hierbas con las ramas asomando, el cuchillo de
    desollar al cinto, las vendas manchadas en los antebrazos y un rollo de venda en la mano."""
    r = Retrato(hexc(OJOS["curandero"]))
    LANA = (120, 104, 82)
    torso_recto(r, 30, 46, 16, LANA, "torso", caida=4, cuello=5)
    r.trazo([(14, 50), (44, 70)], 2, CUERO, "_correa")
    r.forma([(38, 62), (48, 61), (49, 72), (37, 72)], CUERO, "bolsa", suave=False)
    for (x, y, c) in ((40, 60), (42, 58), (45, 59), (47, 60)) and [(40, 60, (90, 140, 70)), (42, 58, (110, 160, 80)), (45, 59, (80, 120, 60)), (47, 60, (120, 150, 70))]:
        r.trazo([(x, y + 2), (x, y - 2)], 1, c, "_hierba%d" % x)
    r.trazo([(18, 62), (26, 72)], 2, (60, 50, 44), "cuchillo_mango"); r.trazo([(26, 72), (30, 76)], 1, (200, 202, 210), "cuchillo")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, gesto="cansado")
    panuelo(r, 30, 34, (176, 166, 140))
    r.forma([(19, 46), (19, 28), (23, 18), (30, 15), (37, 18), (41, 28), (41, 46), (37, 40), (37, 27), (30, 23), (23, 27), (23, 40)], LANA, "capucha", suave=False)
    # los brazos: las vendas manchadas en los antebrazos y el rollo de venda en la mano derecha
    brazo(r, (14, 53), (10, 68), (14, 84), LANA, "brazo_i", ancho=6)
    brazo(r, (46, 53), (53, 64), (44, 56), LANA, "brazo_d", ancho=6)
    for (a, b) in (((10, 68), (13, 78)), ((52, 63), (45, 57))):
        for t in (0.2, 0.5, 0.8):
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            r.trazo([(x - 3, y), (x + 3, y)], 1, BLANCO, "_venda");
        r.pon((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1, SANGRE, "_mancha")
    r.bola(42, 53, 3, 2.5, BLANCO, "rollo", grano=0); r.pon(42, 53, (190, 182, 166), "rollo")
    mano(r, (44, 56), (53, 64), PIEL, "mano_d")
    return r

def lider():
    """Maestro Cazador (18 de vida: pesado): ancho, con el abrigo largo y el cuello alto de piel hasta la nariz, el sombrero
    de ala ancha, y la cabeza de un monstruo colgada del cinto, agarrada por un cuerno."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("cabeza_monstruo",)
    torso_recto(r, 30, 45, 21, CUERO_O, "torso", caida=3, cuello=6)
    for lado in (-1, 1): r.forma([(30 + lado * 3, 50), (30 + lado * 10, 52), (30 + lado * 8, 76), (30 + lado * 4, 76)], CUERO, "solapa%d" % lado, suave=False)
    r.trazo([(9, 66), (51, 66)], 2, (60, 48, 36), "_cinto"); r.bola(30, 66, 1.5, 1.5, ACERO, "_hebilla", grano=0)
    cuello(r, 30, 40, 47, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, sombra_y=30, gesto="fiero")
    piel_bestia(r, [(16, 50), (18, 36), (24, 33), (30, 35), (36, 33), (42, 36), (44, 50), (36, 48), (30, 50), (24, 48)], LOBO, "cuello_piel")
    sombrero(r, 30, 24, 19, 7, 10, (66, 54, 42), inclina=-2, banda=(110, 40, 36), curva=1)
    # la cabeza del monstruo al cinto: verdosa, con cuernos, colmillos y la lengua fuera
    MON = (104, 112, 84)
    r.forma([(42, 66), (52, 66), (54, 72), (51, 76), (43, 76), (41, 71)], MON, "cabeza_monstruo", suave=False)
    for lado in (-1, 1): r.trazo([(47 + lado * 4, 67), (47 + lado * 7, 62), (47 + lado * 6, 58)], 2, HUESO, "cuerno_m%d" % lado)
    for (x, y) in ((44, 70), (49, 70)): r.pon(x, y, (30, 30, 24), "_ojo_cerrado"); r.pon(x + 1, y, (30, 30, 24), "_ojo_cerrado")
    r.pon(45, 74, HUESO, "_colmillo_m"); r.pon(49, 74, HUESO, "_colmillo_m"); r.trazo([(47, 74), (47, 77)], 1, (150, 70, 80), "_lengua")
    brazo(r, (50, 51), (56, 62), (52, 58), CUERO_O, "brazo_d", ancho=8)
    mano(r, (52, 59), (56, 62), PIEL, "mano_d", guante=True)
    brazo(r, (10, 51), (6, 68), (9, 84), CUERO_O, "brazo_i", ancho=8)
    return r

def piquero():
    """Lancero de jabalíes (11 de vida, 2 de defensa: firme): la lanza de cruceta calzada para frenar la carga, en diagonal
    hacia abajo y adelante, agarrada a dos manos; capacete de ala y pañuelo."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("lanza",)
    torso_recto(r, 32, 46, 17, PIZARRA, "torso", caida=4, cuello=5)
    r.forma([(18, 76), (19, 54), (45, 54), (46, 76)], CUERO, "jubon", suave=False)
    for y in range(57, 76, 4):
        for x in range(21, 45, 4): r.pon(x + (2 if (y // 4) % 2 else 0), y, (196, 190, 176), "_remache_brigantina")
    r.trazo([(32, 54), (32, 76)], 1, CUERO_O, "_cierre")
    cinto(r, 19, 45, 68, hebilla_x=32)
    r.trazo([(40, 69), (44, 76)], 2, (60, 50, 44), "_cuchillo_cinto")
    piel_bestia(r, [(15, 54), (18, 48), (26, 45), (38, 45), (46, 48), (49, 54), (40, 52), (32, 53), (24, 52)], LOBO, "cuello_piel")
    cuello(r, 32, 40, 48, 4, PIEL)
    cara_neutra(r, 32, 25, gesto="sereno")
    panuelo(r, 32, 36, CUERO_O)
    capacete_ala(r, 32, 27)
    A, B = (58.0, 64.0), (3.0, 46.0)
    ux, uy = B[0] - A[0], B[1] - A[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
    h1 = (A[0] + ux * 16, A[1] + uy * 16); h2 = (A[0] + ux * 34, A[1] + uy * 34)
    brazo(r, (47, 53), (54, 66), (h1[0] + 1, h1[1] + 2), PIZARRA, "brazo_d", ancho=7)
    brazo(r, (17, 53), (12, 66), (h2[0] + 1, h2[1] + 2), PIZARRA, "brazo_i", ancho=7)
    # la lanza calzada, delante de los brazos: de la cadera derecha (atrás) a la punta abajo a la izquierda (adelante)
    A, B = (58.0, 64.0), (3.0, 46.0)
    r.trazo([A, B], 3, MADERA, "lanza")
    ux, uy = B[0] - A[0], B[1] - A[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L; vx, vy = -uy, ux
    tip = (B[0] - ux * 1, B[1] - uy * 1)
    r.forma([(tip[0] + vx * 2.5 - ux * 6, tip[1] + vy * 2.5 - uy * 6), (tip[0] + ux * 4, tip[1] + uy * 4), (tip[0] - vx * 2.5 - ux * 6, tip[1] - vy * 2.5 - uy * 6)], ACERO, "lanza_hoja", suave=False)
    cr = (tip[0] - ux * 9, tip[1] - uy * 9)
    r.trazo([(cr[0] + vx * 4, cr[1] + vy * 4), (cr[0] - vx * 4, cr[1] - vy * 4)], 2, ACERO, "lanza_cruceta")
    mano(r, h1, (54, 66), PIEL, "mano_d", guante=True)
    mano(r, h2, (12, 66), PIEL, "mano_i", guante=True)
    return r

def jinete():
    """Montero (movimiento 5: ágil): el caballo de monte gris (el del Jinete de Brurland con su color), el jinete con gorra
    de pluma, pañuelo y el cuerno de caza; delante, la cabeza de un perro de presa de la jauría, con su collar de púas."""
    r = Retrato(hexc(OJOS["jinete"]))
    jinete_base(r, MONTE, gesto="abierto")
    r.trazo([(4, 52), (26, 70)], 2, CUERO, "_correa")
    r.trazo([(22, 66), (28, 70), (30, 66)], 2, (200, 180, 130), "cuerno_caza")
    panuelo(r, 20, 31, (110, 84, 58), ancho=8)
    r.forma([(10, 22), (12, 15), (20, 12), (29, 15), (32, 20), (28, 23), (20, 21), (11, 24)], (70, 76, 54), "gorra", suave=False)
    r.trazo([(28, 15), (36, 6)], 2, (200, 194, 176), "pluma")
    caballo(r, (52, 50, 46), (180, 176, 164))
    # el perro de presa delante, abajo a la izquierda: cabeza ancha, belfos, orejas caídas y el collar de púas
    PERRO = (150, 110, 70)
    r.forma([(2, 76), (2, 62), (6, 56), (14, 54), (21, 57), (24, 64), (23, 76)], PERRO, "perro", suave=False)
    for lado, x in ((-1, 4), (1, 21)): r.forma([(x, 58), (x + lado * 3, 62), (x + lado * 1, 68)], mezcla(PERRO, (0, 0, 0), 0.35), "oreja_perro%d" % lado, suave=False)
    r.forma([(8, 64), (17, 64), (18, 70), (13, 73), (7, 70)], mezcla(PERRO, (255, 240, 220), 0.25), "hocico_perro", suave=False)
    r.forma([(11, 64), (14, 64), (14, 66), (11, 66)], (24, 20, 20), "trufa_perro", suave=False)
    for x in (8, 16): r.pon(x, 60, (24, 20, 20), "_ojo_perro"); r.pon(x + 1, 60, (24, 20, 20), "_ojo_perro")
    r.trazo([(2, 74), (23, 74)], 2, CUERO_O, "collar")
    for x in range(4, 23, 4): r.pon(x, 73, ACERO, "_pua")
    return r

def hostigador():
    """Ballestero montado (a distancia y rápido: dinámico): el caballo de monte pardo, el jinete con capucha y pañuelo, y la
    ballesta ligera alzada por el lado libre, a punto de disparar: el brazo entero, del hombro al codo abierto y el
    antebrazo que sube hasta la empuñadura; la caja de pie con la pala arriba, la cuerda montada y el virote."""
    r = Retrato(hexc(OJOS["hostigador"])); r.fuerte += ("ballesta_caja", "ballesta_pala")
    jinete_base(r, PIZARRA, gesto="entornado")
    r.trazo([(2, 52), (30, 74)], 2, CUERO, "_correa")
    panuelo(r, 20, 31, CUERO_O, ancho=8)
    r.forma([(10, 44), (10, 26), (14, 17), (20, 14), (27, 17), (31, 26), (31, 44), (27, 38), (27, 26), (20, 22), (13, 26), (13, 38)], CUERO, "capucha", suave=False)
    caballo(r, (44, 32, 24), (156, 120, 88))
    brazo(r, (12, 50), (1, 40), (6, 23), PIZARRA, "brazo", ancho=6); brazal(r, (2, 38), (5, 27))
    r.trazo([(6, 32), (6, 4)], 3, (140, 100, 64), "ballesta_caja")
    r.trazo([(0, 9), (6, 5), (12, 9)], 2, ACERO, "ballesta_pala")
    r.linea((0, 9), (6, 17), BLANCO, "_cuerda"); r.linea((12, 9), (6, 17), BLANCO, "_cuerda")
    r.trazo([(6, 17), (6, 1)], 1, (200, 200, 206), "_virote"); r.pon(6, 0, (230, 230, 236), "_virote")
    mano(r, (6, 23), (1, 40), PIEL, "mano", guante=True)
    return r

TROPAS = [("guerrero", "Alanceador", guerrero), ("cazador", "Batidor", cazador), ("arcanista", "Alquimista", arcanista),
          ("paladin", "Escudero", paladin), ("picaro", "Rastreador", picaro), ("ballestero", "Ballestero", ballestero),
          ("halconero", "Halconero", halconero), ("curandero", "Curandero", curandero), ("lider", "Maestro", lider),
          ("piquero", "Lancero", piquero), ("jinete", "Montero", jinete), ("hostigador", "Ball. montado", hostigador)]
# desde el 21-dic-2026 los doce son la hoja retocada por el usuario (hijos_desde_hoja.py): ninguno se regenera aquí
NO_TOCAR = {"guerrero", "cazador", "arcanista", "paladin", "picaro", "ballestero", "halconero", "curandero", "lider", "piquero", "jinete", "hostigador"}
# origen internacional: tonos variados, la mayoría claros y medios
TONO_TROPA = {"guerrero": "tostado", "cazador": "rosado", "arcanista": "oliva", "paladin": "claro", "picaro": "oliva", "ballestero": "rosado",
              "halconero": "moreno", "curandero": "claro", "lider": "tostado", "piquero": "oliva", "jinete": "claro", "hostigador": "rosado"}

if __name__ == "__main__":
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave in NO_TOCAR and "--forzar" not in sys.argv: print("salto %s: no se regenera" % clave); continue
        ESCALA[0] = 1.0
        t = TONO_TROPA.get(clave, "tostado"); PIEL = TONOS[t]; DR.poner_tono(t)
        import compania_retratos as CR; CR.PIEL = PIEL
        r = f()
        ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        lista.append((nombre, DR.guardar_piel(r, ruta, hexc(OJOS[clave]), PIEL)))
    if lista: hoja(lista, os.path.join(SP, "hijos_a_mano.png"), E=5 if solo else 4)
    print("ok", len(lista))
