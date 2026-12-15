"""Retratos de las criaturas sin bando: el Recaudador (deudas) y las bestias que aparecen durante la guerra.
Mismo estilo que el miliciano del usuario: luz de lado en planos, tonos apagados, pocos colores, nada que brille salvo los ojos.
Uso: python criaturas_retratos.py            -> hoja de prueba en hojas/criaturas.png (no toca assets)
     python criaturas_retratos.py --assets   -> además escribe assets/fractura/retratos/criaturas/<id>.png"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, spline, W, H
from nikaalia_retratos import cara, nariz, boca, cejas, volumen
from nikaalia_v2 import torso, brazo, mano
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio\assets\fractura\retratos"
OJOS = {"recaudador": "#d8b070", "lobo": "#e8d27a", "oso": "#c98a4a", "arana": "#b8e0d0", "sierpe": "#d8e070"}

def recaudador():
    """Un cobrador de deudas de ningún bando: hombre mayor y enjuto, gorra plana con una placa de latón, gafas pequeñas,
    abrigo gris de cuello alto, el libro de cuentas abierto contra el pecho y la bolsa de monedas a la cintura."""
    r = Retrato(hexc(OJOS["recaudador"]))
    ABR = (84, 80, 78); PIEL = (184, 160, 140); CUERO = (92, 66, 48)
    t = torso(r, 30, 46, 49, 50, 19, 19, ABR, "torso")
    r.forma([(25, 47), (30, 45), (35, 47), (34, 54), (26, 54)], (64, 60, 60), "cuello_alto")
    for y in range(56, 76, 5): r.pon(30, y, (150, 130, 80), "_boton")
    from nikaalia_retratos import cuello as cuello_n
    cuello_n(r, 30, 40, 48, 4, PIEL)
    cp = cara(r, [(24, 22), (36, 22), (37, 30), (35, 38), (31, 44), (28, 44), (25, 38), (23, 30)], PIEL, sombra_y=24)
    volumen(r, cp, PIEL, 35, (26, 33))
    for (x, y) in [(25, 38), (26, 39), (34, 38), (33, 39)]: r.pon(x, y, mezcla(PIEL, (20, 14, 20), 0.3), "_arruga")
    # gafas pequeñas y redondas, montura fina
    for cx in (26, 33):
        for (dx, dy) in [(-1, -1), (0, -2), (1, -2), (2, -1), (2, 0), (1, 1), (0, 1), (-1, 0)]: r.pon(cx + dx, 30 + dy, (150, 140, 120), "_gafas")
    for x in (28, 29, 30, 31): r.pon(x, 29, (150, 140, 120), "_gafas")
    r.ojos([(26, 30), (33, 30)], 1, gesto=False)
    nariz(r, 29, 31, 37, PIEL)                     # nariz larga
    boca(r, [(27, 41), (28, 41), (29, 41), (30, 41), (31, 41)], PIEL, 0.55)
    # gorra plana con visera corta y la placa
    r.forma([(22, 25), (22, 18), (30, 16), (38, 18), (38, 25)], (60, 58, 62), "gorra")
    r.forma([(21, 25), (39, 25), (37, 28), (23, 28)], (44, 42, 46), "visera")
    r.forma([(28, 19), (32, 19), (32, 22), (28, 22)], (176, 140, 70), "placa", suave=False)
    r.pon(30, 20, (120, 90, 40), "placa")
    # el libro de cuentas abierto contra el pecho, sujeto con la izquierda; la derecha sostiene una pluma
    brazo(r, (12, 53), (9, 70), (21, 63), ABR, "brazo_i", ancho=6)
    r.forma([(18, 56), (30, 54), (31, 66), (19, 68)], (226, 216, 190), "libro", suave=False,
            textura=lambda x, y, k, c: (150, 140, 120) if (y % 2 == 0 and x not in (24, 25)) else ((120, 90, 60) if x in (24, 25) else None))
    r.forma([(17, 55), (18, 55), (19, 69), (18, 69)], CUERO, "tapa", suave=False)
    mano(r, (19.5, 63.5), (9, 70), PIEL, "mano_i", ancho=2.4)
    brazo(r, (48, 53), (52, 70), (40, 61), ABR, "brazo_d", ancho=6)
    r.trazo([(36, 58), (40, 52)], 1, (210, 200, 180), "pluma")
    mano(r, (37.5, 60.5), (52, 70), PIEL, "mano_d", ancho=2.4)
    # la bolsa de monedas
    r.bola(44, 72, 4, 3.5, CUERO, "bolsa"); r.trazo([(42, 69), (46, 69)], 1, (60, 44, 30), "_cordon")
    return r

def lobo():
    """Lobo de las grietas: flaco, gris, orejas tiesas, hocico largo enseñando los dientes; cicatrices claras que le cruzan
    la cara como tierra agrietada."""
    r = Retrato(hexc(OJOS["lobo"]))
    PEL = (112, 108, 104); CLARO = (168, 160, 150); OSC = (60, 56, 56)
    grieta = lambda x, y, k, c: mezcla(c, (196, 188, 170), 0.5) if (x, y) in GR else None
    GR = set()
    for pts in [[(22, 26), (25, 29), (24, 33), (27, 36)], [(37, 25), (35, 28), (37, 31)], [(18, 50), (22, 54), (21, 58), (24, 62)]]:
        for a, b in zip(pts, pts[1:]):
            n = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
            for i in range(n + 1): GR.add((round(a[0] + (b[0] - a[0]) * i / n), round(a[1] + (b[1] - a[1]) * i / n)))
    # lomo y pecho peludos
    r.forma([(2, 76), (6, 56), (16, 46), (30, 44), (44, 46), (54, 56), (58, 76)], PEL, "cuerpo", textura=lambda x, y, k, c: grieta(x, y, k, c) or (mezcla(c, OSC, 0.3) if azar(x, y) < 0.12 else None))
    r.forma([(20, 76), (22, 56), (30, 50), (38, 56), (40, 76)], CLARO, "pecho", textura=lambda x, y, k, c: mezcla(c, PEL, 0.4) if azar(x, y + 3) < 0.15 else None)
    # orejas tiesas
    r.forma([(19, 24), (17, 8), (27, 19)], PEL, "oreja_i", textura=lambda x, y, k, c: (80, 60, 60) if 19 <= x <= 22 and y > 14 else None)
    r.forma([(41, 24), (43, 8), (33, 19)], PEL, "oreja_d", textura=lambda x, y, k, c: (80, 60, 60) if 38 <= x <= 41 and y > 14 else None)
    # cabeza estrecha y el hocico largo hacia abajo
    r.forma([(30, 16), (38, 18), (42, 26), (40, 34), (35, 40), (30, 50), (25, 40), (20, 34), (18, 26), (22, 18)], PEL, "cabeza", textura=grieta)
    r.forma([(26, 34), (30, 32), (34, 34), (34, 44), (30, 51), (26, 44)], CLARO, "hocico")
    r.forma([(28, 46), (32, 46), (32, 49), (28, 49)], (30, 26, 28), "trufa")
    r.ojos([(24, 30), (34, 30)], 2)
    for (x, y) in [(23, 29), (36, 29)]: r.pon(x, y, OSC, "_ceja")
    # los labios recogidos: colmillos
    for (x, y) in [(27, 50), (33, 50), (27, 51), (33, 51)]: r.pon(x, y, (230, 222, 200), "_colmillo")
    return r

def oso():
    """Oso de ceniza: enorme, pelo gris de ceniza con motas más claras, hocico oscuro, orejas pequeñas y redondas,
    ojos chicos bajo una frente pesada."""
    r = Retrato(hexc(OJOS["oso"]))
    CEN = (108, 104, 100); OSC = (58, 52, 50); MOTA = (176, 170, 160)
    pelo = lambda x, y, k, c: mezcla(c, MOTA, 0.45) if azar(x, y) < 0.08 else (mezcla(c, OSC, 0.35) if azar(x + 5, y) < 0.1 else None)
    r.forma([(0, 76), (0, 50), (10, 40), (30, 36), (50, 40), (60, 50), (60, 76)], CEN, "cuerpo", textura=pelo)
    r.bola(15, 16, 5, 5, CEN, "oreja_i"); r.bola(45, 16, 5, 5, CEN, "oreja_d")
    r.bola(15, 16, 2.5, 2.5, OSC, "oreja_i_d", grano=0); r.bola(45, 16, 2.5, 2.5, OSC, "oreja_d_d", grano=0)
    r.forma([(30, 12), (42, 15), (48, 24), (48, 36), (42, 46), (30, 50), (18, 46), (12, 36), (12, 24), (18, 15)], CEN, "cabeza", textura=pelo)
    # frente pesada sobre los ojos
    for x in range(20, 41): r.pon(x, 26 + (1 if x in (20, 21, 39, 40) else 0), mezcla(CEN, OSC, 0.5), "_frente")
    r.forma([(23, 32), (30, 30), (37, 32), (38, 42), (30, 48), (22, 42)], (132, 116, 100), "hocico")
    r.forma([(26, 34), (34, 34), (33, 38), (27, 38)], (30, 26, 26), "nariz")
    r.pon(28, 35, (90, 84, 84), "nariz")
    boca(r, [(27, 44), (28, 45), (29, 45), (30, 45), (31, 45), (32, 45), (33, 44)], (132, 116, 100), 0.6)
    r.ojos([(22, 28), (36, 28)], 2, gesto=False)
    return r

def arana():
    """Araña de cristal: el cuerpo pardo y peludo, ocho ojos (dos grandes y seis chicos), quelíceros con colmillos y patas
    que se arquean alrededor; del lomo le salen cristales de facetas planas."""
    r = Retrato(hexc(OJOS["arana"]))
    PAR = (74, 64, 62); CRI = [(196, 214, 210), (158, 186, 182), (120, 150, 148), (88, 110, 110), (60, 76, 78)]
    # cristales detrás, en abanico
    for (bx, by, ang, l) in [(20, 64, -2.6, 12), (24, 60, -2.1, 14), (36, 60, -1.05, 14), (40, 64, -0.55, 12)]:
        ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
        r.forma([(bx - vx * 3, by - vy * 3), (bx + vx * 3, by + vy * 3), (bx + ux * l + vx * 1, by + uy * l + vy * 1), (bx + ux * (l + 3), by + uy * (l + 3))],
                CRI, "cristal%d" % bx, suave=False, textura=lambda x, y, k, c, bx=bx: CRI[1] if (x - bx) * 2 + y < 50 and k >= 2 else None)
    # patas arqueadas: suben y bajan a los lados
    for lado in (-1, 1):
        for i, (a, b, c) in enumerate([((30 + lado * 8, 46), (30 + lado * 22, 30), (30 + lado * 28, 50)), ((30 + lado * 9, 52), (30 + lado * 24, 46), (30 + lado * 29, 70)),
                                      ((30 + lado * 9, 58), (30 + lado * 20, 60), (30 + lado * 24, 76))]):
            r.trazo([a, b], 3, PAR, "pata%d%d" % (lado, i)); r.trazo([b, c], 2, PAR, "pata%d%db" % (lado, i))
            r.pon(*b, mezcla(PAR, (200, 190, 180), 0.3), "_rodilla%d%d" % (lado, i))
    r.forma([(16, 76), (18, 58), (30, 52), (42, 58), (44, 76)], PAR, "abdomen", textura=lambda x, y, k, c: mezcla(c, (40, 34, 34), 0.4) if azar(x, y) < 0.15 else None)
    r.forma([(30, 32), (39, 35), (42, 44), (38, 54), (30, 57), (22, 54), (18, 44), (21, 35)], PAR, "cabeza", textura=lambda x, y, k, c: mezcla(c, (120, 108, 100), 0.3) if azar(x, y + 2) < 0.12 else None)
    # ocho ojos: dos grandes delante y seis chicos encima
    r.ojos([(26, 43), (33, 43)], 2, gesto=False)
    for (x, y) in [(24, 39), (36, 39), (27, 37), (33, 37), (29, 36), (31, 36)]: r.pon(x, y, hexc(OJOS["arana"]), "ojos")
    # quelíceros con colmillos
    for lado in (-1, 1):
        r.forma([(30 + lado * 1, 50), (30 + lado * 5, 50), (30 + lado * 5, 57), (30 + lado * 2, 58)], (60, 50, 48), "queli%d" % lado)
        r.pon(30 + lado * 3, 59, (220, 214, 200), "_colmillo%d" % lado); r.pon(30 + lado * 3, 60, (220, 214, 200), "_colmillo%d" % lado)
    return r

def sierpe():
    """Sierpe de raíces: una serpiente de corteza alzada sobre sus anillos. Cabeza en flecha con los ojos a los lados (dos nudos),
    cuello fino que se curva, raíces finas que le cuelgan de la mandíbula y manchas de musgo."""
    r = Retrato(hexc(OJOS["sierpe"]))
    COR = (96, 76, 56); MUS = (90, 108, 60); OSC = (52, 40, 30); VIENTRE = (150, 128, 96)
    corteza = lambda x, y, k, c: mezcla(c, OSC, 0.45) if (x * 3 + y) % 7 == 0 and k >= 2 else (mezcla(c, MUS, 0.6) if azar(x, y) < 0.06 else None)
    # anillos enroscados abajo, en dos vueltas
    r.forma([(4, 76), (6, 66), (18, 60), (32, 62), (40, 66), (30, 70), (16, 70), (12, 76)], COR, "anillo1", textura=corteza)
    r.forma([(26, 76), (30, 68), (44, 62), (56, 66), (58, 76)], COR, "anillo2", textura=corteza)
    # cuello fino en S, con las escamas del vientre más claras
    pts = [(40, 66), (44, 56), (38, 48), (32, 40)]
    r.trazo(pts, lambda t: 9 if t < 0.4 else 8, COR, "cuello")
    for (x, y) in spline(pts, 6, False)[::2]: r.pon(x - 1, y, VIENTRE, "_vientre"); r.pon(x, y, VIENTRE, "_vientre")
    # cabeza en flecha: ancha atrás, estrecha en el hocico, que mira un poco hacia abajo
    r.forma([(30, 20), (40, 24), (43, 31), (37, 37), (31, 44), (25, 37), (19, 31), (22, 24)], COR, "cabeza", textura=corteza)
    for (x, y) in [(27, 23), (28, 22), (33, 23), (34, 24)]: r.pon(x, y, MUS, "_musgo")
    # ojos a los lados: nudos de la madera con la pupila en rendija
    for (cx, cy) in ((22.5, 29), (39.5, 29)):
        r.bola(cx, cy, 2.5, 2, OSC, "nudo%d" % cx, grano=0)
    r.ojos([(22, 29), (39, 29)], 1, gesto=False)
    for (x, y) in [(29, 41), (32, 41)]: r.pon(x, y, OSC, "_fosa")
    for (x, y) in [(31, 45), (31, 46), (30, 47), (32, 47)]: r.pon(x, y, (150, 60, 50), "_lengua")
    # raíces finas que cuelgan de la mandíbula
    for (x0, y0, dx) in [(24, 37, -3), (27, 40, -1), (35, 40, 1), (38, 37, 3)]:
        r.trazo([(x0, y0), (x0 + dx, y0 + 6), (x0 + dx * 2, y0 + 11)], 1, (110, 88, 64), "raiz%d" % x0)
    return r

TROPAS = [("recaudador", "Recaudador", recaudador), ("lobo", "Lobo", lobo), ("oso", "Oso", oso), ("arana", "Araña", arana), ("sierpe", "Sierpe", sierpe)]

if __name__ == "__main__":
    escribir = "--assets" in sys.argv
    destino = os.path.join(DEST, "criaturas") if escribir else os.path.join(SP, "criaturas_prueba")
    lista = []
    for clave, nombre, f in TROPAS:
        ESCALA[0] = 1.0
        r = f()
        lista.append((nombre, guardar(r, os.path.join(destino, clave + ".png"), hexc(OJOS[clave]))))
    hoja(lista, os.path.join(SP, "criaturas.png"), E=5)
    print("ok", len(lista), destino)
