"""Santos de Asmodeo, a mano. El brazo armado de la Iglesia: blanco y rojo, oro, y el sol rojo de Asmodeo. Mismo método:
- caras cubiertas o ambiguas (grandes yelmos, capuchas, alas de sombrero); el Primado la enseña, sin marcar el sexo;
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
  magia = mística;
- las manos agarran; torsos con esquinas; tonos de piel variados (la mayoría claros y medios) calibrados con
  guardar_piel; el caballo es el del Jinete de Brurland del usuario, blanco y bardado.
Uso: python santos_retratos.py [clave ...]   (escribe en assets/fractura/retratos/santos-de-asmodeo/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, hoja, W, H
from nikaalia_retratos import cuello, sombrero, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
import dolbred_retratos as DR
from dolbred_retratos import cara_neutra, en, motas, TONOS
from compania_retratos import panuelo, caballo
from hijos_retratos import capacete_ala, cuerpo_capa, sombra_bajo_brazo, brazal, cinto

SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos")
CARPETA = "santos-de-asmodeo"
OJO = "#fff0b0"
OJOS = {k: OJO for k in ("guerrero", "cazador", "arcanista", "paladin", "picaro", "sanador", "inquisidor", "lider", "piquero", "catafracto", "jinete_alado", "eco")}

PIEL = TONOS["rosado"]
BLANCO = (232, 226, 212); CREMA = (238, 224, 184); ROJO = (150, 30, 30); ROJO_C = (186, 50, 42); ORO = (220, 180, 84); ORO_O = (156, 118, 46)
ACERO_B = (214, 216, 222); ACERO = (156, 160, 170); OSCURO = (46, 40, 42); MADERA = (120, 88, 56); CUERO = (110, 80, 56)

def sol(r, cx, cy, rad, col=ROJO, pieza="_sol"):
    """el sol de Asmodeo: un disco con sus rayos"""
    for y in range(int(cy - rad), int(cy + rad) + 1):
        for x in range(int(cx - rad), int(cx + rad) + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= (rad * 0.55) ** 2: r.pon(x, y, col, pieza)
    for k in range(8):
        a = k * math.pi / 4
        r.pon(cx + math.cos(a) * rad, cy + math.sin(a) * rad, col, pieza)
        if rad >= 4: r.pon(cx + math.cos(a) * (rad - 1), cy + math.sin(a) * (rad - 1), col, pieza)

def gran_yelmo(r, cx, top, color=ACERO_B, pieza="yelmo"):
    """gran yelmo de copa plana: la ranura de la vista, la cruz de refuerzo y los respiraderos"""
    # el yelmo baja y se abre por abajo hasta apoyarse en los hombros: no queda una cabeza suelta encima del cuerpo
    r.forma([(cx - 12, top + 28), (cx - 9, top + 20), (cx - 9, top + 3), (cx - 7, top), (cx + 7, top), (cx + 9, top + 3), (cx + 9, top + 20), (cx + 12, top + 28), (cx, top + 30)], color, pieza, suave=False)
    r.trazo([(cx - 12, top + 28), (cx, top + 30), (cx + 12, top + 28)], 1, mezcla(color, (0, 0, 0), 0.4), "_" + pieza + "_borde_bajo")
    r.forma([(cx - 8, top + 8), (cx + 8, top + 8), (cx + 8, top + 11), (cx - 8, top + 11)], (26, 22, 26), pieza + "_ranura", suave=False)
    for y in range(top + 1, top + 29): r.pon(cx, y, mezcla(color, (255, 255, 255), 0.3) if y < top + 8 or y > top + 11 else (26, 22, 26), "_" + pieza + "_cruz")
    for (dx, dy) in ((-4, 15), (-6, 15), (-4, 18), (-6, 18)): r.pon(cx + dx, top + dy, (40, 36, 40), "_" + pieza + "_respiro")
    r.trazo([(cx - 9, top + 8), (cx + 9, top + 8)], 1, ORO, "_" + pieza + "_borde")
    return (cx - 5, top + 9), (cx + 2, top + 9)

def gorjal(r, cx, y0, y1, ancho0=8, ancho1=16, color=ACERO):
    """el gorjal de malla que baja del yelmo y se abre sobre los hombros: así la cabeza no flota"""
    r.forma([(cx - ancho0, y0), (cx + ancho0, y0), (cx + ancho1, y1), (cx - ancho1, y1)], color, "gorjal", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (40, 40, 52), 0.4) if y % 2 == 0 and (x + y // 2) % 2 == 0 else None)
    r.trazo([(cx - ancho1, y1), (cx + ancho1, y1)], 1, mezcla(color, (0, 0, 0), 0.45), "_borde_gorjal")

def torso_v(r, cx, top, hombro, cintura, color, pieza="torso", textura=None):
    """un torso en V, no de campana: los hombros cuadrados y anchos, la cintura más estrecha y de ahí recto hasta abajo"""
    pts = [(cx - cintura, 76), (cx - cintura, 66), (cx - hombro + 2, top + 10), (cx - hombro, top + 5), (cx - hombro + 5, top + 1), (cx - 6, top),
           (cx + 6, top), (cx + hombro - 5, top + 1), (cx + hombro, top + 5), (cx + hombro - 2, top + 10), (cx + cintura, 66), (cx + cintura, 76)]
    return r.forma(pts, color, pieza, suave=False, textura=textura)

def rosario(r, x0, y0, n=6, col=(150, 110, 70)):
    """el rosario que cuelga del cinto, con su sol al final"""
    for i in range(n): r.pon(x0 + (i % 2), y0 + i * 2, col, "_cuenta")
    sol(r, x0, y0 + n * 2 + 1, 1.6, ORO, "_sol_rosario")

def sobreveste(r, cx, ancho, color=BLANCO, y0=50, sol_y=60):
    """sobreveste blanca con el sol rojo en el pecho"""
    r.forma([(cx - ancho, 76), (cx - ancho + 1, y0 + 4), (cx - ancho + 5, y0), (cx + ancho - 5, y0), (cx + ancho - 1, y0 + 4), (cx + ancho, 76)], color, "sobreveste", suave=False)
    sol(r, cx, sol_y, 5)

# ---------------- las tropas ----------------
def guerrero():
    """Cruzado (12 de vida, 2 de defensa: firme): el gran yelmo, abollado de tantas cargas, asentado sobre el gorjal de
    malla; la sobreveste blanca con el sol rojo y el borde roto; el rosario colgando del cinto. La espada de punta en el
    suelo delante, con la hoja larga a la vista, la cruz y el puño; las dos manos cerradas sobre el puño, una encima de la
    otra. Primero los brazos, luego la espada, luego las manos."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("espada", "espada_cruz")
    malla = lambda x, y, k, c: mezcla(c, (40, 40, 52), 0.35) if (x + (y % 2)) % 2 == 0 else None
    torso_v(r, 30, 46, 21, 13, ACERO, textura=malla)
    r.forma([(19, 76), (19, 56), (22, 50), (38, 50), (41, 56), (41, 76)], BLANCO, "sobreveste", suave=False); sol(r, 30, 60, 5)
    for x in range(19, 40, 4): r.forma([(x, 76), (x + 2, 73), (x + 4, 76)], (40, 36, 48), "_roto%d" % x, suave=False)
    cinto(r, 18, 42, 66, hebilla_x=30); rosario(r, 37, 68)
    gorjal(r, 30, 40, 52, 8, 14)
    ojos = gran_yelmo(r, 30, 18)
    r.ojos(list(ojos), 2, gesto=False)
    r.pon(36, 23, (60, 60, 70), "_abolladura"); r.pon(37, 22, (230, 232, 236), "_abolladura")
    brazo(r, (11, 53), (6, 65), (27, 58), ACERO, "brazo_i", ancho=7)
    brazo(r, (49, 53), (54, 65), (33, 62), ACERO, "brazo_d", ancho=7)
    r.trazo([(30, 76), (30, 64)], 4, ACERO_B, "espada"); r.trazo([(30, 75), (30, 65)], 1, (240, 242, 246), "_filo")
    r.trazo([(22, 63), (38, 63)], 2, ORO, "espada_cruz")
    r.trazo([(30, 62), (30, 52)], 3, CUERO, "espada_puno"); r.bola(30, 51, 1.8, 1.8, ORO, "espada_pomo", grano=0)
    mano(r, (30, 56), (6, 65), ACERO_B, "manopla_i", guante=True)
    mano(r, (30, 60), (54, 65), ACERO_B, "manopla_d", guante=True)
    return r

def cazador():
    """Vigía del Camino (a distancia: dinámico): el cuerpo de capa (los hombros estrechos y la capa blanca que se abre,
    con el forro a la vista bajo los brazos), el capacete de hierro y el almófar sobre la boca, el farol encendido al cinto.
    Tensa el arco, de pie a la izquierda: el brazo del arco estirado con su brazal, el puño en el agarre; la otra mano tira
    de la cuerda hasta la barbilla con el codo alzado atrás; la flecha cruza por delante."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("arco", "flecha", "farol")
    CX = 34; CAPA = (198, 192, 178)
    torso_v(r, CX - 2, 47, 15, 11, (176, 170, 156))
    # media capa colgada del hombro del arco, con el forro a la vista
    r.forma([(CX - 18, 50), (CX - 8, 47), (CX - 10, 60), (CX - 13, 76), (CX - 26, 76), (CX - 22, 60)], CAPA, "torso", suave=False)
    sombra_bajo_brazo(r, [(CX - 16, 52), (CX - 11, 54), (CX - 13, 76), (CX - 24, 76), (CX - 21, 62)], CAPA)
    sol(r, CX - 2, 60, 4)
    r.trazo([(CX + 8, 64), (CX + 8, 67)], 1, (90, 80, 70), "_asa_farol")
    r.forma([(CX + 5, 67), (CX + 11, 67), (CX + 11, 75), (CX + 5, 75)], (80, 74, 66), "farol", suave=False,
            textura=lambda x, y, k, c: ((255, 230, 150) if CX + 7 <= x <= CX + 9 and 70 <= y <= 72 else (232, 170, 80)) if CX + 6 <= x <= CX + 10 and 68 <= y <= 74 else None)
    resplandor(r, CX + 8, 71, 7, (255, 200, 110), 0.3, salvo=("farol",))
    cuello(r, CX - 2, 40, 48, 4, PIEL)
    cara_neutra(r, CX - 2, 24, ancho=7, gesto="alerta")
    r.forma([(CX - 11, 46), (CX - 11, 35), (CX - 2, 34), (CX + 7, 35), (CX + 7, 46), (CX - 2, 48)], ACERO, "almofar", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (40, 40, 52), 0.35) if (x + (y % 2)) % 2 == 0 else None)
    capacete_ala(r, CX - 2, 26)
    PUNTA_A, PUNTA_B, NUDO = (9, 2), (9, 76), (CX - 3, 44)
    brazo(r, (CX - 13, 51), (12, 50), (5, 47), CAPA, "brazo_arco", ancho=8); brazal(r, (12, 50), (7, 48), (150, 110, 70))
    brazo(r, (CX + 9, 51), (CX + 20, 40), (NUDO[0] + 1, NUDO[1]), CAPA, "brazo_cuerda", ancho=8)
    r.trazo([PUNTA_A, (4, 22), (3, 47), (5, 64), PUNTA_B], 2, (150, 112, 70), "arco")
    r.linea(PUNTA_A, NUDO, BLANCO, "_cuerda"); r.linea(PUNTA_B, NUDO, BLANCO, "_cuerda")
    mano(r, (4, 47), (12, 50), PIEL, "mano_arco", guante=True)
    r.trazo([NUDO, (0, 46)], 1, (196, 166, 116), "flecha")
    for (x, y) in ((NUDO[0] - 1, 43), (NUDO[0] - 2, 45)): r.pon(x, y, ROJO, "_pluma_flecha")
    mano(r, NUDO, (CX + 20, 40), PIEL, "mano_cuerda", guante=True)
    return r

def arcanista():
    """Oficiante del Alba (magia: místico): casulla blanca y roja con el sol, la capucha con la cara en sombra y el
    incensario encendido colgando de su cadena: humo y brasas que brillan."""
    r = Retrato(hexc(OJOS["arcanista"]))
    r.forma([(17, 76), (17, 52), (21, 48), (39, 48), (43, 52), (43, 76)], BLANCO, "torso", suave=False)
    r.forma([(18, 76), (20, 52), (26, 48), (34, 48), (40, 52), (42, 76)], ROJO, "casulla", suave=False)
    r.forma([(26, 76), (27, 54), (33, 54), (34, 76)], CREMA, "_banda", suave=False)
    sol(r, 30, 62, 4, ORO)
    # la esclavina: baja de la capucha y cubre los hombros, para que la cabeza no quede suelta
    r.forma([(12, 60), (15, 50), (21, 45), (39, 45), (45, 50), (48, 60), (38, 58), (30, 60), (22, 58)], BLANCO, "esclavina", suave=False)
    r.trazo([(12, 60), (22, 58), (30, 60), (38, 58), (48, 60)], 1, ROJO, "_borde_esclavina")
    # la capucha con la punta caída hacia atrás (una chía), con el ribete rojo alrededor de la cara
    r.forma([(16, 50), (18, 32), (21, 22), (27, 15), (34, 12), (41, 12), (48, 16), (52, 24), (49, 24), (44, 20), (40, 24), (42, 32), (44, 50), (38, 46), (37, 30), (30, 24), (23, 30), (22, 46)], BLANCO, "capucha", suave=False)
    r.trazo([(22, 46), (23, 30), (30, 24), (37, 30), (38, 46)], 1, ROJO, "_ribete_capucha")
    r.forma([(23, 27), (37, 27), (37, 40), (30, 44), (23, 40)], (40, 32, 34), "sombra_cara", suave=False)
    r.ojos([(26, 32), (32, 32)], 2, estilo="abierto")
    # el incensario: la cadena desde la mano y el incensario de oro con las brasas; el humo sube
    brazo(r, (42, 53), (51, 63), (46, 52), BLANCO, "brazo_d", ancho=7)
    mano(r, (46, 51), (52, 62), PIEL, "mano_d")
    r.linea((46, 54), (50, 64), ORO_O, "_cadena")
    r.forma([(47, 64), (53, 64), (54, 69), (50, 72), (46, 69)], ORO, "incensario", suave=False)
    for (x, y) in ((49, 66), (51, 67), (50, 69)): r.pon(x, y, (255, 150, 60), "_brasa")
    motas(r, [(50, 61), (52, 58), (49, 55), (53, 52), (51, 48), (54, 45), (52, 42)], (220, 214, 206), "_humo")
    resplandor(r, 50, 67, 9, (255, 170, 80), 0.3, salvo=("incensario",))
    # la otra mano sostiene el libro de oraciones abierto, con la cinta roja
    brazo(r, (18, 53), (9, 64), (19, 64), BLANCO, "brazo_i", ancho=7)
    r.forma([(13, 58), (25, 57), (26, 64), (14, 65)], (232, 224, 200), "libro", suave=False)
    r.trazo([(19, 57), (19, 65)], 1, (150, 130, 100), "_lomo")
    for y in (59, 61, 63): r.trazo([(15, y), (18, y)], 1, (150, 140, 120), "_letras%d" % y); r.trazo([(21, y), (24, y)], 1, (150, 140, 120), "_letras2%d" % y)
    r.trazo([(19, 64), (20, 70)], 1, ROJO, "_cinta")
    mano(r, (19, 65), (8, 64), PIEL, "mano_i")
    for (x, y) in ((50, 36), (48, 30), (51, 25), (49, 20)): r.pon(x, y, (220, 214, 206), "_humo_alto")
    return r

def paladin():
    """Paladín de la Pureza (el más pesado: 18 de vida y 4 de defensa): armadura blanca completa, ancha, con las
    hombreras grandes; el gran yelmo asentado sobre el gorjal, con el halo de metal encima. Embraza el escudo de lágrima
    blanco con el sol rojo y el borde de oro, y alza la maza con la otra mano, lista. Primero los brazos, luego el escudo
    y la maza, luego la mano encima del mango."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("maza_mango", "maza_cabeza", "escudo")
    torso_v(r, 30, 45, 25, 14, ACERO_B, "coraza")
    for y in range(50, 76): r.pon(30, y, mezcla(ACERO_B, (255, 255, 255), 0.4), "_arista")
    for lado in (-1, 1):
        for i, y in enumerate((44, 48, 52)):
            X = lambda d: 30 + lado * d
            r.forma([(X(12), y + 6), (X(14), y), (X(24), y - 2), (X(30), y + 2), (X(29), y + 7), (X(16), y + 8)], mezcla(ACERO_B, (0, 0, 0), 0.1 * i), "hombrera%d%d" % (lado, i), suave=False)
            r.pon(X(22), y + 1, ORO, "_ribete")
    gorjal(r, 30, 40, 50, 8, 13, ACERO_B)
    for k in range(20):
        a = k * math.pi / 10; r.pon(30 + math.cos(a) * 10, 12 + math.sin(a) * 3, ORO, "halo")
    r.trazo([(30, 15), (30, 19)], 1, ORO_O, "_halo_vara")
    ojos = gran_yelmo(r, 30, 18)
    r.ojos(list(ojos), 2, gesto=False)
    brazo(r, (52, 54), (57, 67), (50, 49), ACERO_B, "brazo_d", ancho=8)
    brazo(r, (8, 54), (3, 67), (16, 66), ACERO_B, "brazo_i", ancho=8)
    # la maza alzada, el mango en el puño y la cabeza arriba
    r.trazo([(50, 62), (53, 24)], 3, (120, 100, 80), "maza_mango")
    r.bola(53, 22, 4, 4, ACERO_B, "maza_cabeza", grano=0)
    for (dx, dy) in ((-4, 0), (4, 0), (0, -4), (-3, -3), (3, -3)): r.pon(53 + dx, 22 + dy, ORO, "_maza_pestana")
    mano(r, (50, 49), (57, 67), ACERO, "manopla_d", ancho=3.2, guante=True)
    # el escudo de lágrima embrazado delante a la izquierda
    r.forma([(2, 54), (30, 54), (30, 67), (16, 76), (2, 67)], BLANCO, "escudo", suave=False)
    pts = [(2, 54), (30, 54), (30, 67), (16, 76), (2, 67)]
    for a, c in zip(pts, pts[1:] + pts[:1]): r.linea(a, c, ORO, "_borde_escudo")
    r.trazo([(16, 55), (16, 74)], 1, mezcla(BLANCO, (0, 0, 0), 0.15), "_arista_escudo")
    sol(r, 16, 63, 6)
    return r

def picaro():
    """Confesor (movimiento 4: ágil): delgado e inclinado, hábito oscuro y capucha con la cara en sombra; el breviario
    abierto en una mano y, en la otra, el punzón que guardaba dentro."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("punzon",)
    HAB = (52, 44, 48)
    r.forma([(14, 76), (16, 56), (22, 50), (32, 48), (42, 50), (46, 58), (46, 76)], HAB, "torso", suave=False)
    r.trazo([(30, 50), (30, 76)], 1, (36, 30, 34), "_pliegue")
    r.trazo([(16, 62), (46, 62)], 1, (140, 120, 90), "_cordon")
    # la esclavina del hábito sobre los hombros, que une la capucha con el cuerpo
    r.forma([(13, 62), (16, 52), (22, 47), (40, 46), (46, 51), (49, 62), (38, 60), (30, 62), (22, 60)], mezcla(HAB, (255, 255, 255), 0.06), "esclavina", suave=False)
    r.off = (-2, 3)
    r.forma([(16, 48), (18, 30), (23, 20), (31, 16), (39, 20), (44, 30), (46, 48), (39, 44), (38, 29), (31, 24), (24, 29), (23, 44)], HAB, "capucha", suave=False)
    r.forma([(24, 28), (38, 28), (38, 40), (31, 44), (24, 40)], (30, 24, 28), "sombra_cara", suave=False)
    r.ojos([(27, 33), (33, 33)], 2, estilo="astuto")
    r.off = (0, 0)
    # el breviario abierto en la izquierda, con el hueco donde iba el punzón
    brazo(r, (18, 54), (12, 66), (17, 58), HAB, "brazo_i", ancho=5)
    r.forma([(12, 54), (24, 52), (25, 58), (13, 60)], (220, 212, 190), "breviario", suave=False)
    r.trazo([(18, 53), (19, 59)], 1, (120, 100, 80), "_lomo"); r.forma([(20, 55), (23, 54), (23, 57), (20, 58)], (60, 40, 40), "_hueco", suave=False)
    r.trazo([(12, 54), (12, 60)], 1, ROJO, "_cinta")
    mano(r, (16, 59), (12, 66), PIEL, "mano_i")
    # el punzón en la derecha, al revés, a lo largo del antebrazo
    brazo(r, (44, 54), (52, 64), (45, 50), HAB, "brazo_d", ancho=5)
    r.trazo([(46, 52), (51, 61)], lambda t: 2 if t < 0.4 else 1, (214, 216, 224), "punzon")
    mano(r, (45, 50), (52, 64), PIEL, "mano_d")
    r.pon(44, 46, ORO, "_pomo")
    return r

def sanador():
    """Consagrador (apoyo): sacerdote con la casulla blanca, la estola roja cruzada de bordados de oro, la cogulla con la
    cara en sombra y el báculo solar, rematado por un sol de oro que brilla."""
    r = Retrato(hexc(OJOS["sanador"])); r.fuerte += ("baculo",)
    r.forma([(18, 76), (18, 52), (22, 48), (38, 48), (42, 52), (42, 76)], BLANCO, "torso", suave=False)
    for lado in (-1, 1):
        r.forma([(30 + lado * 4, 48), (30 + lado * 8, 49), (30 + lado * 7, 76), (30 + lado * 3, 76)], ROJO, "estola%d" % lado, suave=False,
                textura=lambda x, y, k, c: ORO if y % 6 == 0 else None)
    r.forma([(12, 60), (15, 50), (21, 45), (39, 45), (45, 50), (48, 60), (38, 58), (30, 60), (22, 58)], CREMA, "esclavina", suave=False)
    r.forma([(17, 50), (18, 32), (23, 21), (30, 17), (37, 21), (42, 32), (43, 50), (37, 45), (37, 30), (30, 25), (23, 30), (23, 45)], CREMA, "cogulla", suave=False)
    r.forma([(24, 28), (36, 28), (36, 40), (30, 43), (24, 40)], (44, 36, 34), "sombra_cara", suave=False)
    r.ojos([(26, 33), (32, 33)], 2, estilo="sereno")
    sombrero(r, 30, 23, 19, 6, 8, (150, 132, 100), inclina=-1, banda=ROJO, curva=1)
    r.forma([(28, 17), (32, 17), (33, 20), (30, 22), (27, 20)], (244, 236, 214), "concha", suave=False)
    for x in (29, 31): r.trazo([(x, 18), (30, 21)], 1, (190, 176, 150), "_concha_raya%d" % x)
    # el báculo solar
    r.trazo([(49, 76), (49, 18)], 2, (190, 160, 90), "baculo")
    sol(r, 49, 12, 6, ORO, "baculo_sol")
    r.pon(49, 12, (255, 244, 200), "baculo_sol")
    resplandor(r, 49, 12, 12, (255, 220, 130), 0.3, salvo=("baculo_sol",))
    brazo(r, (41, 53), (52, 62), (49, 50), BLANCO, "brazo_d", ancho=7)
    mano(r, (49, 48), (54, 62), PIEL, "mano_d")
    # la otra mano alzada, bendiciendo, con una luz suave en la palma
    brazo(r, (19, 53), (6, 50), (12, 39), BLANCO, "brazo_i", ancho=7)
    mano(r, (12, 38), (6, 50), PIEL, "mano_i")
    resplandor(r, 12, 37, 8, (255, 230, 160), 0.3, salvo=("mano_i",))
    motas(r, [(9, 32), (15, 31), (12, 29)], (255, 236, 180))
    return r

def inquisidor():
    """Inquisidor (11 de vida, 2 de defensa: firme): sombrero de ala ancha, el abrigo rojo largo con el cuello alto hasta la
    nariz y el mazo de cabeza cuadrada con el sol grabado, apoyado en el hombro."""
    r = Retrato(hexc(OJOS["inquisidor"])); r.fuerte += ("mazo",)
    r.forma([(8, 76), (13, 68), (18, 64), (16, 55), (12, 50), (21, 46), (39, 46), (48, 50), (44, 55), (42, 64), (47, 68), (52, 76)], ROJO, "torso", suave=False)
    r.trazo([(30, 64), (30, 76)], 1, (90, 18, 18), "_abertura")
    for lado in (-1, 1): r.forma([(30 + lado * 2, 48), (30 + lado * 9, 50), (30 + lado * 7, 76), (30 + lado * 3, 76)], (110, 22, 22), "solapa%d" % lado, suave=False)
    r.trazo([(12, 64), (48, 64)], 2, (40, 30, 28), "_cinto"); r.bola(30, 64, 1.5, 1.5, ORO, "_hebilla", grano=0)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, sombra_y=30, gesto="fiero")
    r.forma([(20, 48), (21, 34), (30, 35), (39, 34), (40, 48), (30, 50)], (110, 22, 22), "cuello_alto", suave=False)
    sombrero(r, 30, 24, 18, 6, 9, (40, 32, 32), inclina=-2, banda=ROJO_C, curva=1)
    # el mazo al hombro: el mango baja hasta la mano, la cabeza cuadrada sobre el hombro izquierdo con el sol
    A, B = (40.0, 64.0), (16.0, 38.0)
    brazo(r, (45, 52), (52, 66), (41, 64), ROJO, "brazo_d", ancho=7)
    r.trazo([A, B], 3, MADERA, "mazo_mango")
    r.forma([(9, 34), (17, 30), (22, 38), (14, 42)], ACERO, "mazo_cabeza", suave=False)
    sol(r, 15.5, 36, 2.5, ORO, "_mazo_sol")
    mano(r, (40, 63), (52, 66), PIEL, "mano_d", guante=True)
    # la otra mano alza la antorcha
    brazo(r, (15, 52), (5, 60), (12, 56), ROJO, "brazo_i", ancho=7)
    r.trazo([(12, 64), (10, 44)], 2, MADERA, "antorcha")
    r.forma([(7, 44), (13, 44), (12, 38), (10, 34), (8, 38)], (240, 140, 50), "llama", suave=False)
    r.forma([(9, 43), (11, 43), (11, 39), (10, 37)], (255, 220, 120), "llama_centro", suave=False)
    resplandor(r, 10, 40, 10, (255, 170, 80), 0.35, salvo=("llama", "llama_centro"))
    mano(r, (11, 55), (5, 60), PIEL, "mano_i", guante=True)
    return r

def lider():
    """Primado de Ithranor (18 de vida: solemne): capa pluvial con el sol bordado en oro y el broche, la
    mitra alta con el sol, la cara mayor y sin marcar el sexo, y el báculo de oro con su voluta."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("baculo",)
    # la capa pluvial, ancha pero sin pasarse: los hombros caen y la capa baja casi recta
    r.forma([(7, 76), (8, 58), (13, 50), (21, 46), (39, 46), (47, 50), (52, 58), (53, 76)], ROJO, "capa", suave=False,
            textura=lambda x, y, k, c: ORO if (x in (11, 49) and y > 54) or (y == 74) else None)
    r.forma([(18, 76), (20, 52), (26, 48), (34, 48), (40, 52), (42, 76)], BLANCO, "alba", suave=False)
    sol(r, 30, 63, 6, ORO)
    r.bola(30, 50, 2.5, 2, ORO, "broche", grano=0); r.pon(30, 50, ROJO_C, "broche")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 24, ancho=7, gesto="sereno")
    for (x, y) in ((25, 40), (35, 40), (24, 37)): r.pon(x, y, mezcla(PIEL, (40, 24, 20), 0.35), "_arruga")
    # la mitra
    r.forma([(22, 26), (21, 14), (26, 6), (30, 3), (34, 6), (39, 14), (38, 26)], BLANCO, "mitra", suave=False)
    r.trazo([(30, 4), (30, 26)], 2, ORO, "_mitra_banda"); r.trazo([(21, 24), (39, 24)], 2, ORO, "_mitra_borde")
    sol(r, 30, 15, 3, ROJO)
    # el báculo de oro con la voluta
    brazo(r, (46, 52), (54, 62), (48, 52), ROJO, "brazo_d", ancho=7)
    r.trazo([(48, 76), (48, 12)], 2, ORO, "baculo")
    r.trazo([(48, 12), (50, 6), (54, 5), (55, 9), (52, 11)], 2, ORO, "baculo_voluta")
    mano(r, (48, 50), (54, 62), PIEL, "mano_d", anillos=1)
    # la otra mano sostiene el libro sagrado cerrado, con tapas de oro y el sol
    brazo(r, (14, 52), (8, 64), (17, 66), ROJO, "brazo_i", ancho=7)
    r.forma([(12, 60), (24, 60), (24, 72), (12, 72)], (150, 30, 30), "libro", suave=False)
    r.trazo([(12, 60), (24, 60)], 1, ORO, "_canto"); r.trazo([(12, 72), (24, 72)], 1, ORO, "_canto2")
    sol(r, 18, 66, 3, ORO, "_sol_libro")
    mano(r, (16, 67), (8, 64), PIEL, "mano_i", anillos=1)
    return r

def piquero():
    """Hermano de la Pica (11 de vida, 2 de defensa: firme): hábito blanco sobre la cota, el almófar y la toca que tapan la
    cara hasta los ojos, y la pica de pie agarrada a dos manos."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("pica",)
    malla = lambda x, y, k, c: mezcla(c, (40, 40, 52), 0.35) if (x + (y % 2)) % 2 == 0 else None
    torso_v(r, 30, 46, 18, 12, ACERO, textura=malla)
    r.forma([(18, 76), (19, 56), (41, 56), (42, 76)], BLANCO, "habito", suave=False)
    r.forma([(10, 57), (12, 50), (20, 46), (40, 46), (48, 50), (50, 57), (40, 56), (30, 58), (20, 56)], BLANCO, "esclavina", suave=False)
    r.trazo([(10, 57), (20, 56), (30, 58), (40, 56), (50, 57)], 1, ROJO, "_borde_esclavina")
    sol(r, 30, 66, 4)
    r.forma([(13, 54), (17, 46), (19, 26), (22, 17), (30, 13), (38, 17), (41, 26), (43, 46), (47, 54), (30, 56)], ACERO, "almofar", suave=False, textura=malla)
    cara_neutra(r, 30, 22, ancho=6, gesto="alerta")
    r.forma([(22, 46), (22, 34), (30, 33), (38, 34), (38, 46), (30, 47)], BLANCO, "toca", suave=False)
    brazo(r, (46, 53), (55, 60), (49, 48), ACERO, "brazo_d", ancho=7)
    brazo(r, (14, 53), (22, 70), (45, 66), ACERO, "brazo_i", ancho=7)
    r.trazo([(48, 76), (48, 0)], 3, MADERA, "pica")
    r.forma([(47, 6), (48, 0), (49, 6), (48, 8)], ACERO_B, "pica_punta", suave=False)
    mano(r, (48, 46), (55, 60), PIEL, "mano_d", guante=True)
    mano(r, (48, 66), (22, 70), PIEL, "mano_i", guante=True)
    return r

def catafracto():
    """Caballero de la Vigilia (15 de vida y carga: pesado): el caballo blanco bardado (el del Jinete de Brurland, con la
    testera remachada y un sol rojo en la frente) y el jinete con armadura blanca, el gran yelmo asentado sobre el gorjal
    y la lanza de pie con su banderola blanca y roja, agarrada con el brazo entero."""
    r = Retrato(hexc(OJOS["catafracto"])); r.fuerte += ("lanza",)
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], ACERO_B, "coraza", suave=False)
    for i, y in enumerate((44, 48)):
        r.forma([(1, y + 8), (3, y + 1), (12, y - 1), (18, y + 2), (16, y + 7), (5, y + 9)], mezcla(ACERO_B, (0, 0, 0), 0.1 * i), "hombrera%d" % i, suave=False)
    r.forma([(4, 76), (5, 58), (32, 56), (34, 76)], BLANCO, "sobreveste", suave=False); sol(r, 19, 66, 4)
    gorjal(r, 19, 34, 46, 8, 14)
    ojos = gran_yelmo(r, 19, 12)
    r.ojos(list(ojos), 2, gesto=False)
    brazo(r, (10, 50), (2, 58), (6, 42), ACERO_B, "brazo", ancho=7)
    r.trazo([(6, 76), (6, 2)], 2, MADERA, "lanza"); r.forma([(5, 6), (6, 0), (7, 6)], ACERO_B, "lanza_punta", suave=False)
    r.forma([(7, 8), (17, 9), (13, 12), (17, 15), (7, 16)], BLANCO, "banderola", suave=False); sol(r, 11, 12, 2, ROJO, "_sol_banderola")
    mano(r, (6, 42), (2, 58), ACERO, "manopla", guante=True)
    caballo(r, (120, 112, 100), (246, 242, 232), correas=ROJO, bardado=True)
    sol(r, 40, 24, 3, ROJO, "_sol_testera")
    return r

def jinete_alado():
    """Jinete de hipogrifo (movimiento 5, 14 de vida). La composición de los jinetes: el paladín detrás, con el gran yelmo
    asentado sobre el gorjal y la lanza de pie; delante, la cabeza de águila del hipogrifo de perfil, mirando a la
    izquierda, entera y bien hecha: el cráneo blanco, la ceja oscura sobre el ojo fiero, la cera amarilla con el
    orificio, el pico de oro grueso y ganchudo, las plumas del cuello en escamas que bajan hasta el borde; detrás, el ala
    alzada con las remeras separadas."""
    r = Retrato(hexc(OJOS["jinete_alado"])); r.fuerte += ("cabeza_h", "pico", "lanza", "ala")
    PLUMA = (240, 236, 226); PLUMA_S = (180, 172, 160); PICO = (232, 186, 70); CERA = (244, 216, 110)
    # el ala alzada detrás, arriba a la derecha, con las remeras separadas
    r.forma([(40, 40), (44, 26), (50, 12), (56, 4), (60, 2), (60, 34), (54, 40)], PLUMA, "ala", suave=False)
    for k, (x, y) in enumerate(((46, 20), (50, 12), (54, 6), (58, 3))): r.trazo([(x, y), (x + 3, y - 4)], 2, PLUMA, "_remera%d" % k)
    for k in range(4): r.linea((44 + k * 4, 26 - k * 6), (50 + k * 3, 40), PLUMA_S, "_linea_ala%d" % k)
    # el jinete
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], ACERO_B, "coraza", suave=False)
    r.forma([(4, 76), (5, 58), (32, 56), (34, 76)], BLANCO, "sobreveste", suave=False); sol(r, 19, 66, 4)
    gorjal(r, 17, 34, 46, 8, 14)
    ojos = gran_yelmo(r, 17, 12)
    r.ojos(list(ojos), 2, gesto=False)
    brazo(r, (9, 50), (2, 58), (5, 42), ACERO_B, "brazo", ancho=7)
    r.trazo([(5, 76), (5, 0)], 2, MADERA, "lanza"); r.forma([(4, 5), (5, 0), (6, 5)], ACERO_B, "lanza_punta", suave=False)
    mano(r, (5, 42), (2, 58), ACERO, "manopla", guante=True)
    # el cuello del hipogrifo, en escamas de plumas, que baja hasta el borde
    r.forma([(36, 76), (34, 60), (38, 46), (46, 40), (56, 40), (60, 48), (60, 76)], PLUMA, "cuello_h", suave=False,
            textura=lambda x, y, k, c: PLUMA_S if (y % 4 == 0 and (x + (y // 4) * 2) % 4 != 0) or ((x + (y // 4) * 2) % 4 == 0 and y % 4 == 3) else None)
    # la cabeza de águila de perfil, mirando a la izquierda
    r.forma([(56, 34), (55, 24), (50, 17), (43, 15), (37, 18), (34, 24), (34, 31), (38, 38), (46, 42), (53, 41)], PLUMA, "cabeza_h", suave=False)
    r.forma([(36, 20), (46, 18), (52, 22), (44, 22), (38, 24)], mezcla(PLUMA, (60, 50, 40), 0.25), "_coronilla", suave=False)
    # la ceja oscura y el ojo fiero
    r.trazo([(39, 23), (46, 25)], 2, (90, 80, 70), "_ceja_h")
    for (x, y, c) in ((40, 26, (30, 20, 16)), (41, 26, (250, 170, 50)), (42, 26, (250, 170, 50)), (43, 26, (30, 20, 16)), (41, 27, (30, 20, 16)), (42, 27, (200, 120, 30))):
        r.pon(x, y, c, "_ojo_h")
    # la cera y el pico grueso y ganchudo
    r.forma([(34, 25), (38, 24), (39, 31), (35, 32)], CERA, "cera", suave=False); r.pon(36, 27, (90, 60, 20), "_orificio")
    r.forma([(35, 25), (29, 25), (24, 27), (21, 31), (21, 36), (24, 38), (25, 34), (28, 32), (35, 32)], PICO, "pico", suave=False)
    r.forma([(26, 34), (35, 33), (36, 36), (29, 37)], mezcla(PICO, (0, 0, 0), 0.25), "pico_inferior", suave=False)
    r.trazo([(29, 32), (36, 33)], 1, mezcla(PICO, (0, 0, 0), 0.55), "_comisura")
    r.trazo([(33, 26), (26, 28), (23, 32)], 1, mezcla(PICO, (255, 255, 255), 0.45), "_luz_pico")
    for (x, y) in ((22, 37), (23, 38)): r.pon(x, y, (150, 110, 40), "pico")
    return r

def eco():
    """Eco del Alba (magia): la fórmula de los Ecos del usuario (mortaja alta y pálida, capucha en ojiva, vacío por cara, algo
    al cuello). Lo de los Santos: un santo de luz con los ojos cerrados (dos líneas de luz en el vacío), el sol que se abre
    detrás de la capucha como un halo, y un medallón del sol al cuello."""
    r = Retrato(hexc(OJOS["eco"])); r.fuerte += ("vacio",)
    LUZ = (236, 228, 200); PLIEGUE = (196, 186, 150); CLARO = (250, 244, 222); VACIO = (40, 30, 24)
    # el halo de sol detrás de la capucha
    for k in range(16):
        a = k * math.pi / 8
        r.trazo([(30 + math.cos(a) * 15, 28 + math.sin(a) * 15), (30 + math.cos(a) * 19, 28 + math.sin(a) * 19)], 1, (240, 200, 110), "_rayo%d" % k)
    r.forma([(5, 76), (8, 64), (14, 54), (21, 48), (30, 47), (39, 48), (46, 54), (52, 64), (55, 76)], LUZ, "mortaja", suave=False,
            textura=lambda x, y, k, c: PLIEGUE if (x in (16, 23, 37, 44) and y > 54) or (x in (11, 49) and y > 64) else None)
    r.forma([(17, 48), (17, 32), (19, 22), (24, 14), (30, 10), (36, 14), (41, 22), (43, 32), (43, 48), (30, 50)], CLARO, "capucha")
    r.forma([(24, 22), (30, 18), (36, 22), (37, 32), (35, 40), (25, 40), (23, 32)], VACIO, "vacio", suave=False)
    # los ojos cerrados: dos arcos de luz
    for (x, y) in ((25, 29), (26, 30), (27, 30), (28, 29), (32, 29), (33, 30), (34, 30), (35, 29)): r.pon(x, y, hexc(OJOS["eco"]), "ojos")
    for i in range(11):
        x = 20 + i * 2; y = 50 + round(3 * (1 - ((i - 5) / 5.0) ** 2))
        r.pon(x, y, ORO if i % 2 else ORO_O, "_cadena")
    sol(r, 30, 56, 3.5, (230, 170, 80), "medallon")
    motas(r, [(8, 58), (51, 56), (4, 68), (56, 66), (12, 48), (47, 44)], (255, 240, 200))
    return r

TROPAS = [("guerrero", "Cruzado", guerrero), ("cazador", "Vigia", cazador), ("arcanista", "Oficiante", arcanista), ("paladin", "Paladin", paladin),
          ("picaro", "Confesor", picaro), ("sanador", "Consagrador", sanador), ("inquisidor", "Inquisidor", inquisidor), ("lider", "Primado", lider),
          ("piquero", "Hno. Pica", piquero), ("catafracto", "Cab. Vigilia", catafracto), ("jinete_alado", "Hipogrifo", jinete_alado), ("eco", "Eco", eco)]
# desde el 21-dic-2026 los doce son la hoja retocada por el usuario (santos_desde_hoja.py): ninguno se regenera aquí
NO_TOCAR = {"guerrero", "cazador", "arcanista", "paladin", "picaro", "sanador", "inquisidor", "lider", "piquero", "catafracto", "jinete_alado", "eco"}
TONO_TROPA = {"guerrero": "claro", "cazador": "oliva", "arcanista": "rosado", "paladin": "claro", "picaro": "tostado", "sanador": "moreno",
              "inquisidor": "rosado", "lider": "oliva", "piquero": "claro", "catafracto": "rosado", "jinete_alado": "claro", "eco": "rosado"}

if __name__ == "__main__":
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave in NO_TOCAR and "--forzar" not in sys.argv: print("salto %s: no se regenera" % clave); continue
        ESCALA[0] = 1.0
        t = TONO_TROPA.get(clave, "rosado"); PIEL = TONOS[t]; DR.poner_tono(t)
        import compania_retratos as CR; CR.PIEL = PIEL
        r = f()
        ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        lista.append((nombre, DR.guardar_piel(r, ruta, hexc(OJOS[clave]), PIEL)))
    if lista: hoja(lista, os.path.join(SP, "santos_a_mano.png"), E=5 if solo else 4)
    print("ok", len(lista))
