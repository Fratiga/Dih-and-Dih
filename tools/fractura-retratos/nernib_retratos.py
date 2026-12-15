"""Oligarquía de Nernib, a mano. Gnomos y forjados: azul acero, pizarra, latón y cobre, cuero de taller, vapor y chispas
de éter. Mismo método que las demás facciones:
- caras tapadas (gafas de lentes redondas, escafandras, cascos con lente) y gnomos de hombros estrechos y cabeza grande;
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
  magia = mística (aquí, el éter: chispas azules);
- las manos agarran; torsos con esquinas.
Uso: python nernib_retratos.py [clave ...]   (escribe en assets/fractura/retratos/nernib/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import Retrato, mezcla, hexc
from nikaalia_retratos import cuello, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
from dolbred_retratos import cara_neutra, motas, TONOS
from compania_retratos import panuelo
from faccion_comun import correr

CARPETA = "nernib"
OJO = "#9fe2ff"
CLAVES = ("guerrero", "cazador", "arcanista", "paladin", "picaro", "automata", "carro", "mecanico", "lider", "piquero", "jinete", "volador", "eco")
OJOS = {k: OJO for k in CLAVES}
OJOS.update({"automata": "#ffd27a", "carro": "#ffb060"})

PIEL = TONOS["rosado"]
AZUL = (110, 176, 214); PIZARRA = (52, 66, 82); LATON = (208, 168, 86); COBRE = (186, 112, 66); ACERO = (166, 174, 186); ACERO_B = (212, 220, 228)
CUERO = (118, 82, 54); CUERO_O = (76, 54, 38); NEGRO = (34, 34, 40); VAPOR = (214, 218, 224); ETER = (150, 220, 255); LENTE = (52, 84, 104)

def remaches(r, pts, col=LATON):
    for (x, y) in pts: r.pon(x, y, col, "_remache")

def gafas(r, cx, y, aro=LATON, sep=4, rad=3):
    """gafas de taller: dos lentes redondas con aro de latón y la correa; los ojos brillan dentro"""
    r.trazo([(cx - 9, y), (cx + 9, y)], 2, CUERO_O, "_correa_gafas")
    for dx in (-sep, sep):
        r.bola(cx + dx, y, rad, rad, aro, "gafa%d" % dx, grano=0)
        r.bola(cx + dx, y, rad - 1.2, rad - 1.2, LENTE, "_lente%d" % dx, grano=0)
    r.ojos([(cx - sep - 1, y), (cx + sep - 1, y)], 2, gesto=False)

def gnomo(r, cx, top, ropa, ancho=13, nariz=True):
    """el cuerpo de gnomo: hombros estrechos y bajos, cabeza grande; devuelve la línea de los ojos. La chaqueta lleva sus
    solapas, la fila de botones de latón y el cinto con hebilla, para que no quede plana"""
    torso_recto(r, cx, top + 26, ancho, ropa, "torso", caida=3, cuello=4)
    y0 = top + 27
    for lado in (-1, 1): r.forma([(cx + lado * 2, y0), (cx + lado * 7, y0 + 2), (cx + lado * 4, y0 + 10), (cx + lado * 2, y0 + 8)], mezcla(ropa, (0, 0, 0), 0.3), "_solapa%d" % lado, suave=False)
    for y in range(y0 + 10, 76, 4): r.pon(cx + 3, y, LATON, "_boton")
    r.trazo([(cx - ancho + 2, y0 + 15), (cx + ancho - 2, y0 + 15)], 2, CUERO_O, "_cinto")
    r.forma([(cx - 2, y0 + 14), (cx + 1, y0 + 14), (cx + 1, y0 + 17), (cx - 2, y0 + 17)], LATON, "_hebilla", suave=False)
    cuello(r, cx, top + 18, top + 27, 4, PIEL)
    cara_neutra(r, cx, top, ancho=8)
    if nariz: r.bola(cx - 1, top + 12, 2.2, 2, mezcla(PIEL, (160, 60, 50), 0.2), "_vol", grano=0)
    return top + 9

# ---------------- las tropas ----------------
def guerrero():
    """Operario acorazado (12 de vida, 2 de defensa: firme): el traje de placas remachadas, ancho, con la escafandra
    redonda y su ventanilla donde brillan los ojos del gnomo; el martillo de vapor agarrado a dos manos, cruzado por
    delante del cuerpo con la cabeza arriba a la derecha soltando vapor. Los brazos de placas, gruesos y enteros."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("martillo", "martillo_mango")
    r.forma([(6, 76), (8, 56), (16, 48), (44, 48), (52, 56), (54, 76)], ACERO, "traje", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.3) if y in (58, 68) or x == 30 else None)
    remaches(r, [(x, y) for y in (56, 60, 66, 70) for x in (12, 48)] + [(x, 58) for x in range(16, 46, 6)])
    r.bola(30, 34, 12, 13, ACERO, "escafandra", grano=0)
    r.bola(30, 33, 7, 6, LATON, "_aro_ventana", grano=0); r.bola(30, 33, 5.5, 4.5, LENTE, "_ventana", grano=0)
    r.ojos([(26, 33), (32, 33)], 2, gesto=False)
    remaches(r, [(20, 26), (40, 26), (19, 38), (41, 38), (30, 22)])
    r.trazo([(25, 30), (27, 29)], 1, (180, 220, 236), "_reflejo")
    # los brazos de placas, primero; luego el martillo delante; luego las manoplas encima
    A, B = (12.0, 74.0), (47.0, 20.0)
    ux, uy = B[0] - A[0], B[1] - A[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L; vx, vy = -uy, ux
    h1 = (A[0] + ux * L * 0.22, A[1] + uy * L * 0.22); h2 = (A[0] + ux * L * 0.55, A[1] + uy * L * 0.55)
    brazo(r, (11, 54), (4, 66), h1, ACERO, "brazo_i", ancho=9)
    brazo(r, (49, 54), (56, 46), h2, ACERO, "brazo_d", ancho=9)
    r.trazo([A, B], 3, PIZARRA, "martillo_mango")
    c = (B[0] + ux * 2, B[1] + uy * 2)
    r.forma([(c[0] + vx * 8 - ux * 4, c[1] + vy * 8 - uy * 4), (c[0] + vx * 8 + ux * 4, c[1] + vy * 8 + uy * 4),
             (c[0] - vx * 8 + ux * 4, c[1] - vy * 8 + uy * 4), (c[0] - vx * 8 - ux * 4, c[1] - vy * 8 - uy * 4)], COBRE, "martillo", suave=False)
    r.trazo([(c[0] + vx * 7, c[1] + vy * 7), (c[0] - vx * 7, c[1] - vy * 7)], 1, LATON, "_banda")
    for (x, y) in ((56, 9), (58, 6), (57, 3), (59, 1)): r.pon(x, y, VAPOR, "_vapor")
    mano(r, h1, (4, 66), ACERO_B, "manopla_i", ancho=3.2, guante=True)
    mano(r, h2, (56, 46), ACERO_B, "manopla_d", ancho=3.2, guante=True)
    return r

def cazador():
    """Artillero de Balistrix (a distancia: dinámico): un gnomo pequeño con gorro de cuero, orejeras y gafas, la
    bandolera de cartuchos de latón cruzada, y el fusil largo con su mira, más alto que él, cruzado en diagonal: la mano de
    abajo en la culata, la de arriba bajo el cañón. Primero los brazos, luego el fusil, luego las manos encima."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("fusil", "fusil_culata")
    oy = gnomo(r, 30, 26, AZUL)
    r.trazo([(19, 53), (41, 74)], 2, CUERO, "_bandolera")
    for t in range(6): r.pon(21 + t * 3.6, 55 + t * 3.4, LATON, "_cartucho")
    r.forma([(21, 32), (21, 26), (25, 22), (35, 22), (39, 26), (39, 32)], CUERO, "gorro", suave=False)
    r.forma([(19, 34), (22, 30), (24, 38)], CUERO, "orejera_i", suave=False); r.forma([(41, 34), (38, 30), (36, 38)], CUERO, "orejera_d", suave=False)
    gafas(r, 30, oy)
    panuelo(r, 30, 38, PIZARRA, ancho=7)
    A, B = (10.0, 76.0), (60.0, 6.0)
    h1, h2 = (22, 63), (38, 41)
    brazo(r, (18, 56), (10, 66), h1, AZUL, "brazo_i", ancho=7)
    brazo(r, (42, 56), (50, 58), h2, AZUL, "brazo_d", ancho=7)
    r.forma([(10, 76), (13, 68), (22, 62), (24, 66), (16, 76)], CUERO, "fusil_culata", suave=False)
    r.trazo([(22, 64), B], 2, ACERO, "fusil")
    r.forma([(42, 34), (50, 22), (52, 24), (44, 36)], LATON, "mira", suave=False)
    mano(r, h1, (10, 66), PIEL, "mano_i", guante=True)
    mano(r, h2, (50, 58), PIEL, "mano_d", guante=True)
    return r

def arcanista():
    """Artificiero gnomo (magia: místico, con el éter). Lleva un brazo tesla gigante en el derecho y apunta con él a la
    pantalla, a tres cuartos para que se lea entero: el brazo de latón baja del hombro y cruza por delante, el antebrazo
    con sus espiras de cobre y dos púas encima con el arco entre ellas, y la mano gigante con los dedos de acero abiertos
    y la palma encendida mirándote, de la que saltan los rayos. A la espalda, el mecanismo:
    dos bobinas altas con sus esferas encendidas y los cables gruesos que bajan hasta el brazo. La otra mano sujeta el
    brazo por un anillo, para aguantar el peso."""
    r = Retrato(hexc(OJOS["arcanista"])); r.fuerte += ("emisor", "dedo", "brazo_tesla", "antebrazo_tesla", "codo_tesla", "pua")
    BLANCO_E = (236, 250, 255)
    # el mecanismo de la espalda: dos bobinas que asoman por encima de los hombros, con sus esferas y los arcos entre ellas
    for x in (13, 47):
        r.forma([(x - 5, 50), (x - 5, 22), (x + 5, 22), (x + 5, 50)], COBRE, "bobina%d" % x, suave=False,
                textura=lambda xx, y, k, c: mezcla(c, (0, 0, 0), 0.35) if y % 2 == 0 else None)
        r.forma([(x - 6, 24), (x + 6, 24), (x + 6, 21), (x - 6, 21)], LATON, "_aro%d" % x, suave=False)
        r.bola(x, 16, 5, 5, ACERO_B, "esfera%d" % x, grano=0); r.pon(x - 1, 15, BLANCO_E, "esfera%d" % x)
        resplandor(r, x, 16, 8, (150, 220, 255), 0.3, salvo=("esfera%d" % x,))
    for k in range(9): r.pon(18 + k * 3, 12 + (k % 3) - 1, ETER, "_arco_espalda")
    oy = gnomo(r, 30, 22, PIZARRA)
    r.forma([(20, 28), (21, 20), (30, 17), (39, 20), (40, 28), (36, 24), (24, 24)], (232, 228, 220), "pelo", suave=False)
    gafas(r, 30, oy)
    panuelo(r, 30, 34, CUERO_O, ancho=7)
    # el brazo tesla, a tres cuartos para que se lea entero: del hombro derecho baja y cruza por delante hacia la
    # izquierda, y la mano gigante apunta hacia ti con la palma encendida
    HOMBRO, CODO, MUÑECA = (45, 50), (37, 60), (19, 61)
    r.trazo([(47, 46), (52, 52), HOMBRO], 2, NEGRO, "_cable_d")
    # la otra mano lo sujeta por debajo, para aguantar el peso: el brazo va detrás y solo asoma la mano bajo el antebrazo
    brazo(r, (19, 52), (16, 66), (30, 67), PIZARRA, "brazo_i", ancho=6)
    r.trazo([HOMBRO, CODO], 9, LATON, "brazo_tesla")
    r.bola(CODO[0], CODO[1], 5, 5, COBRE, "codo_tesla", grano=0); r.pon(CODO[0] - 1, CODO[1] - 1, LATON, "codo_tesla")
    r.trazo([CODO, MUÑECA], 10, LATON, "antebrazo_tesla")
    # las espiras de cobre alrededor del antebrazo
    ux, uy = MUÑECA[0] - CODO[0], MUÑECA[1] - CODO[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L; vx, vy = -uy, ux
    for t in range(3, int(L) - 2, 3):
        cx, cy = CODO[0] + ux * t, CODO[1] + uy * t
        r.linea((cx + vx * 4.5, cy + vy * 4.5), (cx - vx * 4.5, cy - vy * 4.5), COBRE, "_espira%d" % t)
        r.linea((cx + ux + vx * 4.5, cy + uy + vy * 4.5), (cx + ux - vx * 4.5, cy + uy - vy * 4.5), mezcla(COBRE, (0, 0, 0), 0.45), "_espira_s%d" % t)
    # las dos púas de la bobina encima del antebrazo, con el arco entre ellas
    for t in (5, 12):
        cx, cy = CODO[0] + ux * t - vx * 5, CODO[1] + uy * t - vy * 5
        r.trazo([(cx, cy), (cx, cy - 6)], 2, ACERO_B, "pua%d" % t); r.bola(cx, cy - 7, 1.8, 1.8, ETER, "pua_bola%d" % t, grano=0)
    p1 = (CODO[0] + ux * 5 - vx * 5, CODO[1] + uy * 5 - vy * 5 - 7); p2 = (CODO[0] + ux * 12 - vx * 5, CODO[1] + uy * 12 - vy * 5 - 7)
    for k in range(5): r.pon(p1[0] + (p2[0] - p1[0]) * k / 4, p1[1] + (p2[1] - p1[1]) * k / 4 - (1 if k % 2 else 0), (236, 250, 255), "_arco_puas")
    mano(r, (30, 66), (16, 66), PIEL, "mano_i", guante=True)
    # la mano gigante: la palma de frente con el emisor encendido, los dedos de acero abiertos alrededor
    E = (11, 61)
    for k, ang in enumerate((-160, -120, -80, 150, 110)):
        a = math.radians(ang)
        p0 = (E[0] + math.cos(a) * 6, E[1] + math.sin(a) * 6); pf = (E[0] + math.cos(a) * 12, E[1] + math.sin(a) * 12)
        r.trazo([p0, pf], 3, ACERO_B, "dedo%d" % k); r.pon(pf[0], pf[1], COBRE, "_punta%d" % k)
    r.bola(E[0], E[1], 7, 7, LATON, "emisor", grano=0)
    r.bola(E[0], E[1], 5, 5, (60, 150, 210), "_boca", grano=0)
    for k in range(12):
        a = k * math.pi / 6; r.pon(E[0] + math.cos(a) * 3.5, E[1] + math.sin(a) * 3.5, COBRE, "_espira_palma")
    r.bola(E[0], E[1], 2.2, 2.2, (140, 236, 255), "nucleo", grano=0); r.pon(E[0], E[1], (250, 255, 255), "nucleo")
    resplandor(r, E[0], E[1], 14, (150, 220, 255), 0.4, salvo=("nucleo", "_rayo"))
    for pts in (((4, 66), (1, 70), (4, 73), (0, 76)), ((14, 70), (12, 74), (16, 76)), ((2, 52), (0, 48)), ((19, 68), (23, 72), (21, 76))):
        for a, c in zip(pts, pts[1:]): r.linea(a, c, (236, 250, 255), "_rayo")
    motas(r, [(8, 44), (56, 62), (4, 40), (56, 50), (10, 34), (50, 30), (26, 72)], ETER)
    return r

def paladin():
    """Forjado (el más pesado: 16 de vida y 4 de defensa): constructo ancho de placas de metal y tablones, la cabeza de
    cubo encajada entre los hombros y un solo ojo de luz; los puños enormes."""
    r = Retrato(hexc(OJOS["paladin"]))
    MAD = (140, 104, 64)
    r.forma([(2, 76), (3, 56), (10, 46), (50, 46), (57, 56), (58, 76)], ACERO, "cuerpo", suave=False)
    r.forma([(16, 76), (16, 54), (44, 54), (44, 76)], MAD, "tablones", suave=False, textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.35) if x % 7 == 2 else None)
    r.trazo([(16, 62), (44, 62)], 2, PIZARRA, "_fleje"); r.trazo([(16, 70), (44, 70)], 2, PIZARRA, "_fleje2")
    remaches(r, [(18, 62), (24, 62), (36, 62), (42, 62), (18, 70), (42, 70)])
    for lado in (-1, 1):
        r.forma([(30 + lado * 30, 66), (30 + lado * 29, 50), (30 + lado * 20, 44), (30 + lado * 13, 48), (30 + lado * 15, 62)], PIZARRA, "hombro%d" % lado, suave=False)
        remaches(r, [(30 + lado * 22, 48), (30 + lado * 26, 52)])
    # los brazos de pistón, gruesos, que bajan por los costados hasta los puños enormes
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        brazo(r, (X(24), 54), (X(28), 64), (X(22), 72), ACERO, "brazo%d" % lado, ancho=10)
        r.trazo([(X(27), 60), (X(27), 68)], 2, ACERO_B, "_piston%d" % lado)
        r.bola(X(22), 72, 5, 4, PIZARRA, "puño%d" % lado, grano=0)
        for d in (-3, -1, 1, 3): r.pon(X(22) + d, 70, ACERO, "_nudillo%d" % lado)
        remaches(r, [(X(26), 58), (X(24), 66)])
    r.forma([(19, 46), (19, 24), (22, 20), (38, 20), (41, 24), (41, 46)], ACERO, "cabeza", suave=False)
    r.forma([(19, 30), (41, 30), (41, 32), (19, 32)], PIZARRA, "_ranura", suave=False)
    r.bola(30, 36, 4, 4, NEGRO, "_cuenca", grano=0)
    r.ojos([(29, 36)], 3, gesto=False)
    resplandor(r, 30, 36, 8, (160, 220, 255), 0.3, salvo=("_cuenca",))
    remaches(r, [(21, 22), (39, 22), (21, 44), (39, 44)])
    return r

def picaro():
    """Explorador mecánico (movimiento 4: ágil): un autómata pequeño encogido como una araña, las patas largas dobladas
    que suben por encima de él y la cabeza que es una lente grande que enfoca."""
    r = Retrato(hexc(OJOS["picaro"]))
    for lado in (-1, 1):
        for (a, b, c) in (((30 + lado * 8, 58), (30 + lado * 22, 36), (30 + lado * 28, 76)), ((30 + lado * 6, 62), (30 + lado * 16, 46), (30 + lado * 18, 76))):
            r.trazo([a, b], 2, LATON, "pata%d%d" % (lado, a[1])); r.trazo([b, c], 2, ACERO, "pata2%d%d" % (lado, a[1]))
            r.bola(b[0], b[1], 1.8, 1.8, COBRE, "_rodilla", grano=0)
    r.forma([(20, 72), (18, 60), (24, 52), (36, 52), (42, 60), (40, 72)], LATON, "cuerpo", suave=False)
    remaches(r, [(24, 58), (36, 58), (30, 68)], ACERO_B)
    r.trazo([(30, 52), (30, 46)], 3, PIZARRA, "cuello")
    r.bola(30, 36, 11, 10, LATON, "cabeza", grano=0)
    r.bola(30, 36, 8, 7, PIZARRA, "_aro_lente", grano=0); r.bola(30, 36, 6, 5, LENTE, "_lente", grano=0)
    r.ojos([(29, 36)], 3, gesto=False)
    r.trazo([(25, 33), (27, 32)], 1, (190, 230, 246), "_reflejo")
    r.trazo([(38, 28), (44, 20)], 1, ACERO, "_antena"); r.pon(44, 19, (255, 120, 90), "_luz")
    return r

def automata():
    """Autómata (obrero): busto de latón con la cabeza de caja y la rejilla por boca, dos lámparas por ojos y los brazos de
    pistón alzados, con una llave en la mano."""
    r = Retrato(hexc(OJOS["automata"])); r.fuerte += ("llave",)
    r.forma([(10, 76), (12, 56), (18, 48), (42, 48), (48, 56), (50, 76)], LATON, "cuerpo", suave=False)
    r.forma([(22, 58), (38, 58), (38, 70), (22, 70)], COBRE, "_placa", suave=False)
    for y in (61, 64, 67): r.trazo([(24, y), (36, y)], 1, mezcla(COBRE, (0, 0, 0), 0.4), "_rejilla%d" % y)
    remaches(r, [(14, 56), (46, 56), (14, 70), (46, 70)], ACERO_B)
    r.trazo([(30, 48), (30, 42)], 4, PIZARRA, "cuello")
    r.forma([(19, 42), (19, 22), (22, 18), (38, 18), (41, 22), (41, 42)], LATON, "cabeza", suave=False)
    for y in (35, 37, 39): r.trazo([(24, y), (36, y)], 1, PIZARRA, "_boca%d" % y)
    for x in (25, 35): r.bola(x, 28, 3, 3, PIZARRA, "_lampara%d" % x, grano=0)
    r.ojos([(24, 28), (34, 28)], 2, gesto=False)
    r.trazo([(30, 18), (30, 12)], 1, ACERO, "_antena"); r.bola(30, 11, 1.5, 1.5, COBRE, "_bola", grano=0)
    # los brazos de pistón: el izquierdo bajo, el derecho alzado con la llave
    for (h, c, m, lado) in (((14, 54), (6, 64), (10, 74), "i"), ((46, 54), (56, 50), (52, 38), "d")):
        r.trazo([h, c], 3, ACERO, "brazo_%s" % lado); r.trazo([c, m], 2, ACERO_B, "piston_%s" % lado)
        r.bola(c[0], c[1], 2.5, 2.5, COBRE, "_codo_%s" % lado, grano=0)
    r.bola(52, 37, 3, 3, LATON, "pinza", grano=0)
    r.trazo([(52, 36), (52, 20)], 2, ACERO, "llave"); r.forma([(49, 20), (49, 15), (51, 17), (53, 17), (55, 15), (55, 20)], ACERO, "llave_boca", suave=False)
    return r

def carro():
    """Carro de vapor (15 de vida, 3 de defensa: pesado): la caldera remachada con ruedas, de frente a tres cuartos, la
    chimenea humeante, el cañón corto en el morro y la mirilla del conductor."""
    r = Retrato(hexc(OJOS["carro"])); r.fuerte += ("cañon",)
    # el humo de la chimenea
    for i, (x, y, rr) in enumerate(((14, 10, 4), (20, 5, 5), (28, 3, 4), (34, 6, 3))): r.bola(x, y, rr, rr * 0.8, VAPOR, "_humo%d" % i, grano=0)
    r.forma([(9, 32), (9, 14), (17, 14), (17, 32)], PIZARRA, "chimenea", suave=False)
    r.forma([(7, 15), (19, 15), (19, 12), (7, 12)], LATON, "_boca_chimenea", suave=False)
    # la caldera
    r.forma([(4, 66), (4, 38), (10, 30), (48, 30), (56, 38), (56, 66)], COBRE, "caldera", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.3) if x in (18, 32, 46) else None)
    remaches(r, [(x, y) for x in (16, 20, 30, 34, 44, 48) for y in (36, 48, 60)])
    r.forma([(22, 32), (38, 32), (38, 40), (22, 40)], PIZARRA, "_cabina", suave=False)
    r.forma([(24, 35), (36, 35), (36, 37), (24, 37)], NEGRO, "_mirilla", suave=False)
    r.ojos([(26, 35), (32, 35)], 2, gesto=False)
    # el cañón corto en el morro
    r.forma([(24, 46), (36, 46), (38, 58), (22, 58)], ACERO, "cañon", suave=False)
    r.bola(30, 58, 7, 4, ACERO_B, "_brocal", grano=0); r.bola(30, 58, 4, 2.5, NEGRO, "_boca", grano=0)
    # las ruedas
    for x in (12, 48):
        r.bola(x, 68, 9, 8, PIZARRA, "rueda%d" % x, grano=0); r.bola(x, 68, 3, 3, LATON, "_buje%d" % x, grano=0)
        for k in range(6):
            a = k * math.pi / 3; r.linea((x, 68), (x + math.cos(a) * 7, 68 + math.sin(a) * 6), ACERO, "_rayo%d%d" % (x, k))
    return r

def mecanico():
    """Mecánico de Nernib (apoyo): gnomo con las gafas de soldar bajadas, mandil de cuero con herramientas en el bolsillo
    y la llave enorme al hombro, agarrada a dos manos: una en el mango, abajo, y otra más arriba. Primero los brazos,
    luego la llave, luego las manos encima."""
    r = Retrato(hexc(OJOS["mecanico"])); r.fuerte += ("llave", "llave_boca")
    oy = gnomo(r, 30, 26, AZUL)
    r.forma([(19, 76), (20, 58), (40, 58), (41, 76)], CUERO, "mandil", suave=False)
    r.trazo([(20, 58), (24, 52)], 1, CUERO_O, "_tira"); r.trazo([(40, 58), (36, 52)], 1, CUERO_O, "_tira")
    r.forma([(24, 64), (36, 64), (36, 70), (24, 70)], CUERO_O, "_bolsillo", suave=False)
    r.trazo([(27, 64), (27, 60)], 1, ACERO, "_destornillador"); r.trazo([(32, 64), (33, 59)], 1, LATON, "_lapiz")
    r.forma([(20, 32), (21, 24), (30, 21), (39, 24), (40, 32), (36, 28), (24, 28)], (150, 80, 50), "pelo", suave=False)
    gafas(r, 30, oy, aro=PIZARRA, rad=3.5)
    panuelo(r, 30, 38, mezcla(AZUL, (0, 0, 0), 0.4), ancho=7)
    A, B = (42.0, 68.0), (14.0, 36.0)
    h1, h2 = (40, 66), (26, 50)
    brazo(r, (42, 56), (50, 68), h1, AZUL, "brazo_d", ancho=7)
    brazo(r, (18, 56), (12, 64), h2, AZUL, "brazo_i", ancho=7)
    r.trazo([A, B], 3, ACERO, "llave")
    r.forma([(6, 36), (10, 28), (14, 30), (12, 34), (16, 36), (18, 32), (20, 36), (16, 42), (10, 42)], ACERO, "llave_boca", suave=False)
    mano(r, h1, (50, 68), PIEL, "mano_d", guante=True)
    mano(r, h2, (12, 64), PIEL, "mano_i", guante=True)
    return r

def lider():
    """Oligarca (18 de vida: imponente): el gnomo anciano sentado en su trono andante de latón, el respaldo alto de tubos
    detrás, los brazos del trono con sus palancas, el monóculo encendido y las cejas y el bigote blancos."""
    r = Retrato(hexc(OJOS["lider"]))
    # el respaldo de tubos
    r.forma([(6, 76), (6, 16), (12, 8), (48, 8), (54, 16), (54, 76)], LATON, "trono", suave=False)
    for x in range(12, 50, 6): r.trazo([(x, 12), (x, 60)], 2, COBRE, "_tubo%d" % x)
    r.bola(30, 14, 5, 4, AZUL, "_joya", grano=0)
    for (x, y) in ((8, 4), (10, 1), (52, 4), (50, 1)): r.pon(x, y, VAPOR, "_vapor")
    # el gnomo sentado
    torso_recto(r, 30, 50, 13, (90, 40, 70), "torso", caida=3, cuello=4)
    r.forma([(26, 50), (30, 60), (34, 50)], (232, 228, 220), "_pañuelo", suave=False)
    cuello(r, 30, 42, 51, 4, PIEL)
    cara_neutra(r, 30, 26, ancho=8)
    r.bola(29, 38, 2.2, 2, mezcla(PIEL, (160, 60, 50), 0.2), "_vol", grano=0)
    r.forma([(21, 33), (24, 30), (29, 32), (27, 34)], (238, 236, 230), "ceja_i", suave=False)
    r.forma([(39, 33), (36, 30), (31, 32), (33, 34)], (238, 236, 230), "ceja_d", suave=False)
    r.forma([(22, 42), (28, 40), (30, 41), (32, 40), (38, 42), (34, 45), (26, 45)], (238, 236, 230), "bigote", suave=False)
    r.bola(34, 35, 3, 3, LATON, "monoculo", grano=0); r.bola(34, 35, 2, 2, LENTE, "_lente", grano=0)
    r.ojos([(25, 35), (33, 35)], 2, gesto=False)
    r.forma([(22, 28), (22, 22), (38, 22), (38, 28)], NEGRO, "chistera", suave=False)
    r.forma([(18, 28), (42, 28), (42, 30), (18, 30)], NEGRO, "chistera_ala", suave=False)
    # los brazos del trono con las palancas
    for x in (8, 52):
        r.forma([(x - 6, 76), (x - 6, 62), (x + 6, 62), (x + 6, 76)], LATON, "brazo_trono%d" % x, suave=False)
        r.trazo([(x, 62), (x + (4 if x < 30 else -4), 50)], 2, ACERO, "_palanca%d" % x); r.bola(x + (4 if x < 30 else -4), 49, 2, 2, (180, 40, 40), "_pomo%d" % x, grano=0)
    # las manos del gnomo en las palancas
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        brazo(r, (X(11), 55), (X(16), 62), (X(18), 53), (90, 40, 70), "brazo%d" % lado, ancho=6)
        mano(r, (X(18), 52), (X(16), 62), PIEL, "mano%d" % lado, anillos=1)
    return r

def piquero():
    """Alabardero de Nernib (11 de vida, 2 de defensa: firme): peto de latón remachado, el casco con una sola lente grande
    y el paño en la boca, y la alabarda de vapor de pie, agarrada a dos manos, con su cilindro."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("alabarda",)
    torso_recto(r, 30, 48, 15, AZUL, "torso", caida=3, cuello=4)
    r.forma([(18, 76), (18, 54), (24, 50), (36, 50), (42, 54), (42, 76)], LATON, "peto", suave=False)
    remaches(r, [(20, 56), (40, 56), (20, 70), (40, 70)], ACERO_B)
    cuello(r, 30, 42, 50, 4, PIEL)
    cara_neutra(r, 30, 25, ancho=7, gesto="alerta")
    panuelo(r, 30, 36, PIZARRA, ancho=8)
    r.forma([(20, 33), (20, 24), (24, 18), (36, 18), (40, 24), (40, 33)], ACERO, "casco", suave=False)
    r.bola(28, 33, 4, 4, LATON, "_aro_lente", grano=0); r.bola(28, 33, 2.8, 2.8, LENTE, "_lente", grano=0)
    r.ojos([(27, 33), (33, 34)], 2, gesto=False)
    remaches(r, [(22, 26), (38, 26), (30, 20)])
    brazo(r, (44, 55), (54, 62), (49, 48), AZUL, "brazo_d", ancho=7)
    brazo(r, (16, 55), (20, 70), (45, 66), AZUL, "brazo_i", ancho=7)
    r.trazo([(48, 76), (48, 8)], 2, PIZARRA, "alabarda")
    r.forma([(49, 10), (56, 8), (56, 18), (49, 16)], ACERO_B, "alabarda_hoja", suave=False)
    r.forma([(47, 6), (48, 0), (49, 6)], ACERO_B, "alabarda_punta", suave=False)
    r.forma([(46, 20), (50, 20), (50, 28), (46, 28)], COBRE, "_cilindro", suave=False)
    r.pon(52, 22, VAPOR, "_vapor"); r.pon(54, 21, VAPOR, "_vapor")
    mano(r, (48, 47), (54, 62), PIEL, "mano_d", guante=True)
    mano(r, (48, 66), (20, 70), PIEL, "mano_i", guante=True)
    return r

def jinete():
    """Velocípedo de vapor (movimiento 5: ágil): la rueda delantera grande de hierro en primer plano, el manillar, y
    detrás el piloto gnomo con gafas y bufanda al viento; la caldera pequeña a la espalda echando vapor."""
    r = Retrato(hexc(OJOS["jinete"])); r.fuerte += ("manillar",)
    r.forma([(38, 40), (38, 24), (46, 22), (52, 24), (52, 40)], COBRE, "caldera", suave=False)
    r.trazo([(48, 22), (48, 12)], 3, PIZARRA, "_chimenea")
    for (x, y) in ((50, 9), (54, 6), (52, 3), (57, 2)): r.pon(x, y, VAPOR, "_vapor")
    oy = gnomo(r, 28, 20, AZUL)
    r.forma([(18, 26), (19, 18), (28, 15), (37, 18), (38, 26), (34, 22), (22, 22)], CUERO, "gorro", suave=False)
    gafas(r, 28, oy)
    panuelo(r, 28, 32, (180, 50, 44), ancho=7)
    r.trazo([(36, 36), (46, 34), (56, 38), (60, 36)], 2, (180, 50, 44), "bufanda")
    # la rueda delantera grande, en primer plano
    r.bola(30, 70, 20, 16, PIZARRA, "rueda", grano=0); r.bola(30, 70, 17, 13, (60, 56, 64), "_hueco", grano=0)
    for k in range(10):
        a = k * math.pi / 5; r.linea((30, 70), (30 + math.cos(a) * 17, 70 + math.sin(a) * 13), ACERO, "_radio%d" % k)
    r.bola(30, 70, 3, 3, LATON, "_buje", grano=0)
    r.trazo([(30, 70), (30, 48)], 2, ACERO, "horquilla")
    brazo(r, (18, 50), (9, 58), (8, 52), AZUL, "brazo_i", ancho=6)
    brazo(r, (38, 50), (48, 58), (50, 52), AZUL, "brazo_d", ancho=6)
    r.trazo([(6, 52), (52, 52)], 2, ACERO, "manillar"); r.trazo([(30, 52), (30, 56)], 2, ACERO, "_potencia")
    mano(r, (8, 52), (9, 58), PIEL, "mano_i", guante=True); mano(r, (50, 52), (48, 58), PIEL, "mano_d", guante=True)
    return r

def volador():
    """Ornitóptero (vuela, movimiento 5: ágil): la máquina de alas batientes de tela y varillas, alzadas, la hélice de
    latón delante girando y, en la cabina, el piloto gnomo con gafas."""
    r = Retrato(hexc(OJOS["volador"]))
    TELA = (226, 214, 186)
    for lado in (-1, 1):
        pts = [(30 + lado * 8, 44), (30 + lado * 30, 6), (30 + lado * 30, 22), (30 + lado * 22, 46)]
        r.forma(pts, TELA, "ala%d" % lado, suave=False, textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.2) if (x + y) % 6 == 0 else None)
        for t in (0.0, 0.5, 1.0): r.linea((30 + lado * 8, 44), (30 + lado * 30, 6 + 16 * t), LATON, "_varilla%d%d" % (lado, int(t * 2)))
    oy = gnomo(r, 30, 22, AZUL)
    r.forma([(20, 28), (21, 20), (30, 17), (39, 20), (40, 28), (36, 24), (24, 24)], CUERO, "gorro", suave=False)
    gafas(r, 30, oy)
    panuelo(r, 30, 34, PIZARRA, ancho=7)
    # la cabina de latón tapa al piloto del pecho para abajo
    r.forma([(12, 76), (14, 58), (22, 54), (38, 54), (46, 58), (48, 76)], LATON, "casco_nave", suave=False)
    remaches(r, [(18, 62), (42, 62), (18, 72), (42, 72)], ACERO_B)
    r.forma([(16, 54), (44, 54), (44, 58), (16, 58)], COBRE, "_borde_cabina", suave=False)
    # la hélice delante, girando
    r.bola(30, 66, 2.5, 2.5, LATON, "buje", grano=0)
    r.trazo([(16, 62), (30, 66), (44, 70)], 2, mezcla(LATON, (255, 255, 255), 0.3), "helice")
    r.linea((22, 72), (38, 60), mezcla(LATON, (255, 255, 255), 0.5), "_estela")
    return r

def eco():
    """Espectro de éter (magia): la fórmula de los Ecos del usuario (mortaja alta y pálida, capucha en ojiva, vacío por
    cara, algo al cuello). Lo de Nernib: azul de éter, chispas que saltan, y al cuello el frasco del condensador del que
    sale."""
    r = Retrato(hexc(OJOS["eco"])); r.fuerte += ("vacio",)
    LUZ = (176, 206, 226); PLIEGUE = (130, 166, 194); CLARO = (210, 230, 244); VACIO = (20, 26, 40)
    r.forma([(5, 76), (8, 64), (14, 54), (21, 48), (30, 47), (39, 48), (46, 54), (52, 64), (55, 76)], LUZ, "mortaja", suave=False,
            textura=lambda x, y, k, c: PLIEGUE if (x in (16, 23, 37, 44) and y > 54) or (x in (11, 49) and y > 64) else None)
    r.forma([(17, 48), (17, 32), (19, 22), (24, 14), (30, 10), (36, 14), (41, 22), (43, 32), (43, 48), (30, 50)], CLARO, "capucha")
    r.forma([(24, 22), (30, 18), (36, 22), (37, 32), (35, 40), (25, 40), (23, 32)], VACIO, "vacio", suave=False)
    r.ojos([(26, 28), (32, 28)], 2, gesto=False)
    for (x, y) in ((27, 34), (28, 35), (29, 34), (30, 35), (31, 34), (32, 35), (33, 34)): r.pon(x, y, ETER, "_chispa_boca")
    for i in range(11):
        x = 20 + i * 2; y = 49 + round(4 * (1 - ((i - 5) / 5.0) ** 2))
        r.pon(x, y, LATON if i % 2 else COBRE, "_cadena")
    r.forma([(27, 54), (33, 54), (34, 62), (26, 62)], (200, 230, 246), "frasco", suave=False)
    r.forma([(28, 52), (32, 52), (32, 54), (28, 54)], COBRE, "_tapon", suave=False)
    r.trazo([(29, 56), (31, 58), (29, 60)], 1, ETER, "_rayo_frasco")
    motas(r, [(8, 58), (51, 56), (4, 68), (56, 66), (12, 48), (47, 44), (10, 30), (50, 26)], ETER)
    return r

TROPAS = [("guerrero", "Operario", guerrero), ("cazador", "Artillero", cazador), ("arcanista", "Artificiero", arcanista),
          ("paladin", "Forjado", paladin), ("picaro", "Explorador", picaro), ("automata", "Automata", automata), ("carro", "Carro", carro),
          ("mecanico", "Mecanico", mecanico), ("lider", "Oligarca", lider), ("piquero", "Alabardero", piquero), ("jinete", "Velocipedo", jinete),
          ("volador", "Ornitoptero", volador), ("eco", "Eco", eco)]
NO_TOCAR = {"carro", "volador", "picaro"}   # retocados por el usuario (14-dic-2026): no se regeneran
TONO_TROPA = {"guerrero": "rosado", "cazador": "claro", "arcanista": "rosado", "paladin": "claro", "picaro": "claro", "automata": "claro",
              "carro": "claro", "mecanico": "tostado", "lider": "claro", "piquero": "oliva", "jinete": "moreno", "volador": "rosado", "eco": "claro"}

if __name__ == "__main__":
    correr(sys.modules[__name__], TROPAS, CARPETA, OJOS, TONO_TROPA, "nernib_a_mano.png", NO_TOCAR)
