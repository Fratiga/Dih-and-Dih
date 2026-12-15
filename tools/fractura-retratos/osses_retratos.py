"""El Trono de Ceniza (Osses), a mano: solo las cinco tropas que compartían la misma cabeza de zombi (Caminante, Acechador,
Carroñero, Lancero sin carne y Jinete de huesos). El resto de Osses es del usuario y no se toca.
Estilo de los retratos del usuario en Osses: paleta oscura, carne muerta gris verdosa, ojos que brillan en verde o en rojo,
una silueta clara en la cabeza y detalles de muerto (costuras, grietas, huesos a la vista, óxido).
Cada tropa con su cuerpo según su papel: el Caminante, firme y torcido; el Acechador, encorvado y lanzando; el Carroñero,
agazapado y con las garras por delante; el Lancero, un esqueleto alto; el Jinete, sobre un caballo sin piel.
Uso: python osses_retratos.py [clave ...]   (escribe en assets/fractura/retratos/trono-de-ceniza/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, W, H
from nikaalia_retratos import cuello, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
from compania_retratos import caballo

SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos")
CARPETA = "trono-de-ceniza"
OJOS = {"guerrero": "#9af27a", "cazador": "#b6f26a", "picaro": "#ff8a5a", "piquero": "#9af27a", "jinete": "#ff5a3a"}

MUERTA = (150, 168, 142); MUERTA_O = (108, 124, 104); TRAPO = (84, 70, 60); TRAPO_O = (58, 48, 42); OXIDO = (150, 84, 50)
HIERRO = (112, 108, 104); HUESO = (214, 204, 176); HUESO_O = (160, 150, 124); NEGRO = (20, 15, 20); BOCA = (40, 18, 20)

def harapos(x, y, k, c):
    """tela podrida: alguna veta oscura y agujeros con el borde deshilachado"""
    if (x * 3 + y * 7) % 23 == 0: return mezcla(c, NEGRO, 0.55)
    return None

def dientes(r, x0, x1, y, abierta=0):
    """una boca de muerto: los labios comidos dejan ver los dientes"""
    for x in range(x0, x1 + 1):
        r.pon(x, y, HUESO if x % 2 else HUESO_O, "_diente")
        if abierta:
            for k in range(1, abierta + 1): r.pon(x, y + k, BOCA, "_boca")
            r.pon(x, y + abierta + 1, HUESO_O if x % 2 else HUESO, "_diente")

# ---------------- las tropas ----------------
def guerrero():
    """Caminante (12 de vida, 2 de defensa: firme, aunque torcido): un cadáver con lo que llevaba al morir. El casco
    abollado y ladeado, el tabardo roto, un hombro caído, un ojo que brilla y el otro hundido, la mandíbula al aire por un
    lado; la espada mellada y oxidada en una mano y medio escudo atado al otro brazo."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("espada", "escudo")
    # el cuerpo torcido: el hombro izquierdo cae
    r.forma([(8, 76), (8, 60), (11, 55), (18, 52), (26, 48), (36, 46), (46, 49), (51, 54), (52, 76)], TRAPO, "torso", suave=False)
    # el tabardo roto, de un rojo que fue
    r.forma([(16, 76), (18, 56), (26, 52), (38, 51), (44, 56), (44, 76), (40, 70), (36, 76), (30, 68), (25, 76), (20, 70)], (110, 56, 48), "tabardo", suave=False, textura=harapos)
    for y in range(56, 70, 3): r.pon(31, y, (70, 34, 30), "_rasgadura")
    cuello(r, 31, 38, 48, 4, MUERTA_O)
    # la cabeza, ladeada
    r.off = (1, 1)
    r.forma([(23, 24), (37, 23), (39, 31), (37, 39), (32, 43), (27, 43), (23, 38), (21, 31)], MUERTA, "cara", suave=False)
    r.forma([(24, 30), (29, 29), (29, 33), (24, 33)], NEGRO, "cuenca_i", suave=False)
    r.forma([(32, 30), (37, 29), (37, 33), (32, 33)], (36, 30, 34), "cuenca_d", suave=False)
    r.ojos([(26, 31)], 2, gesto=False)
    r.pon(34, 31, (70, 90, 70), "_ojo_muerto")
    r.trazo([(36, 34), (34, 38), (35, 41)], 1, MUERTA_O, "_grieta")
    r.pon(29, 35, NEGRO, "_nariz"); r.pon(30, 35, NEGRO, "_nariz")
    # la mandíbula: por la derecha se ve el hueso
    dientes(r, 26, 34, 39, abierta=1)
    r.forma([(33, 38), (37, 37), (37, 42), (33, 42)], HUESO_O, "_hueso_mandibula", suave=False)
    # el casco abollado, ladeado
    r.forma([(19, 27), (24, 25), (32, 26), (40, 24), (42, 26), (34, 28), (24, 29)], HIERRO, "casco_ala", suave=False)
    r.forma([(23, 26), (24, 19), (29, 15), (35, 16), (39, 21), (39, 25)], HIERRO, "casco", suave=False,
            textura=lambda x, y, k, c: OXIDO if (x * 5 + y) % 7 == 0 else None)
    r.forma([(30, 17), (33, 18), (32, 21)], mezcla(HIERRO, NEGRO, 0.5), "_abolladura", suave=False)
    r.off = (0, 0)
    # medio escudo atado al brazo izquierdo
    brazo(r, (12, 54), (9, 66), (14, 76), TRAPO, "brazo_i", ancho=7)
    r.forma([(2, 76), (2, 60), (6, 56), (14, 58), (16, 64), (10, 70)], (96, 70, 46), "escudo", suave=False,
            textura=lambda x, y, k, c: OXIDO if x == 6 or y == 60 else None)
    r.trazo([(4, 58), (14, 66)], 1, NEGRO, "_escudo_roto")
    # la espada mellada, de punta hacia delante y abajo
    brazo(r, (49, 54), (55, 66), (46, 64), TRAPO, "brazo_d", ancho=7)
    r.trazo([(44, 66), (32, 74)], 2, (140, 120, 104), "espada")
    for (x, y) in ((40, 69), (36, 71)): r.pon(x, y, OXIDO, "_oxido")
    r.pon(38, 70, NEGRO, "_mella")
    r.trazo([(46, 61), (46, 68)], 1, (90, 74, 50), "espada_cruz")
    mano(r, (46, 64), (55, 66), MUERTA_O, "mano_d")
    return r

def cazador():
    """Acechador (a distancia: dinámico): un necrófago encorvado, la cabeza baja y adelantada entre los hombros, flaco, con
    las costillas marcadas; un brazo largo atrás y arriba, a punto de lanzar una esquirla de hueso, y la otra garra delante."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("esquirla",)
    # el cuerpo encorvado: la joroba arriba, el pecho hundido
    # flaco y anguloso: hombros de hueso, la joroba y el vientre hundido
    r.forma([(15, 76), (15, 62), (18, 54), (23, 49), (30, 47), (38, 48), (43, 52), (45, 60), (43, 68), (44, 76)], MUERTA_O, "torso", suave=False)
    for (x, y) in ((19, 53), (20, 52), (41, 51), (42, 52)): r.pon(x, y, mezcla(MUERTA, (255, 255, 255), 0.2), "_hueso_hombro")
    for k, y in enumerate((55, 59, 63, 67)):
        for x in range(20, 41):
            if abs(x - 30) > 1: r.pon(x, y + abs(x - 30) // 5, mezcla(MUERTA_O, NEGRO, 0.55), "_costilla"); r.pon(x, y + 1 + abs(x - 30) // 5, mezcla(MUERTA, (255, 255, 255), 0.1), "_costilla_luz")
    for y in range(56, 74, 3): r.pon(30, y, mezcla(MUERTA_O, NEGRO, 0.5), "_espina")
    r.forma([(10, 76), (12, 66), (20, 70), (24, 76)], TRAPO, "harapo", suave=False, textura=harapos)
    # la cabeza baja, entre los hombros
    r.forma([(20, 34), (25, 27), (32, 26), (38, 29), (40, 36), (37, 44), (31, 47), (25, 46), (21, 41)], MUERTA, "cara", suave=False)
    for lado in (-1, 1): r.forma([(30 + lado * 9, 33), (30 + lado * 16, 26), (30 + lado * 10, 38)], MUERTA, "oreja%d" % lado, suave=False)
    r.forma([(23, 33), (28, 32), (28, 36), (23, 36)], NEGRO, "cuenca_i", suave=False); r.forma([(32, 32), (37, 33), (37, 36), (32, 36)], NEGRO, "cuenca_d", suave=False)
    r.ojos([(25, 34), (34, 34)], 2)
    r.pon(30, 38, NEGRO, "_nariz")
    dientes(r, 25, 35, 41, abierta=2)
    for x in (26, 34): r.pon(x, 42, HUESO, "_colmillo"); r.pon(x, 43, HUESO, "_colmillo")
    # el brazo de lanzar, largo, atrás y arriba, con la esquirla de hueso en la mano
    brazo(r, (44, 50), (54, 40), (48, 26), MUERTA_O, "brazo_d", ancho=5)
    r.forma([(44, 24), (52, 14), (54, 15), (48, 26)], HUESO, "esquirla", suave=False)
    r.trazo([(45, 24), (52, 15)], 1, HUESO_O, "_esquirla_sombra")
    mano(r, (47.5, 26), (54, 40), MUERTA, "mano_d")
    # la otra garra delante, baja
    brazo(r, (16, 52), (8, 62), (16, 68), MUERTA_O, "brazo_i", ancho=5)
    mano(r, (17, 68), (8, 62), MUERTA, "mano_i")
    for k in range(3): r.trazo([(18 + k, 70), (20 + k * 1.5, 74)], 1, HUESO_O, "_una%d" % k)
    return r

def picaro():
    """Carroñero (movimiento 4: ágil): un necrófago flaco agazapado muy bajo, la cabeza por delante de los hombros, la boca
    abierta con la lengua fuera, y las dos manos por delante con las garras largas y curvas."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("garra",)
    r.forma([(18, 76), (18, 64), (21, 58), (26, 55), (34, 55), (39, 58), (42, 64), (42, 76)], MUERTA_O, "torso", suave=False)
    for (x, y) in ((21, 57), (22, 56), (38, 56), (39, 57)): r.pon(x, y, mezcla(MUERTA, (255, 255, 255), 0.2), "_hueso_hombro")
    for y in (62, 66, 70):
        for x in range(22, 38):
            if abs(x - 30) > 1: r.pon(x, y + abs(x - 30) // 5, mezcla(MUERTA_O, NEGRO, 0.45), "_costilla")
    r.forma([(14, 76), (16, 66), (22, 72), (26, 76)], TRAPO_O, "harapo", suave=False)
    # la cabeza baja y adelantada
    r.forma([(21, 40), (24, 31), (30, 28), (36, 31), (39, 40), (37, 48), (30, 52), (23, 48)], MUERTA, "cara", suave=False,
            textura=lambda x, y, k, c: mezcla(c, MUERTA_O, 0.6) if (x + y * 3) % 11 == 0 else None)
    for lado in (-1, 1): r.forma([(30 + lado * 8, 36), (30 + lado * 15, 31), (30 + lado * 9, 41)], MUERTA, "oreja%d" % lado, suave=False)
    r.forma([(24, 36), (29, 37), (29, 39), (24, 39)], NEGRO, "cuenca_i", suave=False); r.forma([(31, 37), (36, 36), (36, 39), (31, 39)], NEGRO, "cuenca_d", suave=False)
    r.ojos([(26, 38), (32, 38)], 2)
    for (x, y) in ((24, 33), (27, 31), (33, 32)): r.pon(x, y, mezcla(MUERTA, NEGRO, 0.5), "_grieta")
    # la boca muy abierta con la lengua
    r.forma([(25, 43), (35, 43), (34, 49), (26, 49)], BOCA, "boca", suave=False)
    for x in range(25, 36, 2): r.pon(x, 43, HUESO, "_diente"); r.pon(x, 48, HUESO_O, "_diente")
    r.forma([(29, 46), (32, 46), (32, 51), (30, 52)], (180, 80, 90), "lengua", suave=False)
    # las garras por delante, abiertas
    for lado, (hx, hy), codo in ((-1, (12, 56), (6, 68)), (1, (48, 56), (54, 68))):
        brazo(r, (20 if lado < 0 else 40, 57), codo, (hx, hy + 1), MUERTA_O, "brazo%d" % lado, ancho=5)
        mano(r, (hx, hy), codo, MUERTA, "mano%d" % lado)
        for k in range(3):
            bx = hx + lado * (k - 1) * 1.6
            r.trazo([(bx, hy - 2), (bx + lado * 2, hy - 7), (bx + lado * 4, hy - 9)], 1, HUESO, "garra%d%d" % (lado, k))
    return r

def piquero():
    """Lancero sin carne (11 de vida, 2 de defensa: firme): un esqueleto alto con el capacete oxidado, el cráneo con los
    puntos verdes en las cuencas, las costillas por los agujeros del tabardo, y la pica oxidada agarrada a dos manos."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("pica",)
    # el tronco de hueso: clavículas, esternón y costillas, con el tabardo podrido por encima
    r.forma([(13, 76), (14, 56), (19, 50), (30, 48), (41, 50), (46, 56), (47, 76)], TRAPO_O, "torso", suave=False, textura=harapos)
    r.forma([(20, 76), (21, 54), (39, 54), (40, 76)], (30, 26, 28), "hueco", suave=False)
    for y in range(55, 76): r.pon(30, y, HUESO, "_esternon")
    for k, y in enumerate((56, 60, 64, 68, 72)):
        for x in range(21, 40):
            if abs(x - 30) > 0: r.pon(x, y + abs(x - 30) // 4, HUESO if (x + k) % 5 else HUESO_O, "_costilla")
    r.trazo([(19, 51), (30, 53), (41, 51)], 1, HUESO, "_clavicula")
    # las vértebras del cuello
    for y in range(41, 49, 2): r.forma([(28, y), (32, y), (32, y + 1), (28, y + 1)], HUESO, "_vertebra%d" % y, suave=False)
    # el cráneo
    r.forma([(22, 30), (24, 22), (30, 19), (36, 22), (38, 30), (36, 36), (33, 38), (27, 38), (24, 36)], HUESO, "craneo", suave=False,
            textura=lambda x, y, k, c: HUESO_O if (x * 3 + y) % 13 == 0 else None)
    r.forma([(24, 28), (29, 28), (29, 32), (24, 32)], NEGRO, "cuenca_i", suave=False); r.forma([(31, 28), (36, 28), (36, 32), (31, 32)], NEGRO, "cuenca_d", suave=False)
    r.ojos([(26, 30), (33, 30)], 2, gesto=False)
    r.forma([(29, 33), (31, 33), (30, 35)], NEGRO, "nariz", suave=False)
    for x in range(26, 35): r.pon(x, 37, HUESO_O if x % 2 else NEGRO, "_dientes")
    r.forma([(26, 38), (34, 38), (33, 41), (27, 41)], HUESO_O, "mandibula", suave=False)
    for x in range(27, 34): r.pon(x, 38, HUESO if x % 2 else NEGRO, "_dientes")
    # el capacete oxidado
    r.forma([(16, 26), (22, 24), (30, 24), (38, 24), (44, 26), (38, 28), (22, 28)], OXIDO, "capacete_ala", suave=False)
    r.forma([(22, 25), (23, 18), (27, 14), (33, 14), (37, 18), (38, 25)], (120, 76, 50), "capacete", suave=False,
            textura=lambda x, y, k, c: (90, 50, 34) if (x * 5 + y) % 6 == 0 else None)
    # la pica oxidada, a dos manos
    r.trazo([(50, 76), (50, 4)], 2, (96, 74, 52), "pica")
    r.forma([(48, 10), (50, 0), (52, 10), (50, 12)], OXIDO, "pica_punta", suave=False)
    r.pon(50, 6, (180, 110, 70), "pica_punta")
    for lado, hy, hom, codo in ((1, 40, (44, 52), (54, 50)), (-1, 62, (16, 52), (24, 66))):
        brazo(r, hom, codo, (50, hy + 1), HUESO_O, "brazo%d" % lado, ancho=3)
        mano(r, (50, hy), codo, HUESO, "mano%d" % lado, ancho=2.4)
    return r

def jinete():
    """Jinete de huesos: el caballo sin piel (el del Jinete de Brurland, con el músculo a la vista, el hueso asomando en la
    frente y en el morro, y el ojo que brilla) y el caballero muerto detrás, con el yelmo cerrado y oxidado, la luz roja por
    la visera y la capa hecha jirones."""
    r = Retrato(hexc(OJOS["jinete"]))
    # el caballero muerto
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], HIERRO, "coraza", suave=False,
            textura=lambda x, y, k, c: OXIDO if x % 6 == 0 and (y * 3 + x) % 7 < 4 else None)
    r.forma([(0, 76), (0, 52), (6, 46), (12, 48), (8, 60), (10, 76)], (60, 30, 30), "capa", suave=False, textura=harapos)
    for (x, y) in ((2, 70), (5, 74), (8, 72)): r.pon(x, y, (30, 24, 26), "_jiron")
    r.forma([(10, 42), (9, 24), (13, 15), (20, 12), (27, 15), (31, 24), (30, 42), (20, 44)], HIERRO, "yelmo", suave=False,
            textura=lambda x, y, k, c: OXIDO if x % 5 == 2 and y > 30 and (y + x) % 6 < 4 else None)
    r.forma([(10, 28), (30, 28), (30, 31), (10, 31)], NEGRO, "ranura", suave=False)
    r.ojos([(14, 29), (21, 29)], 2, gesto=False)
    for (x, y) in ((14, 36), (18, 36), (22, 36), (16, 39), (20, 39)): r.pon(x, y, NEGRO, "_respiradero")
    r.forma([(17, 13), (20, 4), (23, 13)], (60, 30, 30), "cimera_rota", suave=False)
    # el caballo sin piel
    cab = caballo(r, (40, 10, 14), (132, 44, 44), correas=(70, 56, 44), ojo=hexc(OJOS["jinete"]))
    # sin piel: el plano de luz de la cabeza (frente y puente de la nariz) es el cráneo a la vista; el resto, músculo con
    # sus fibras en líneas diagonales
    lum = lambda c: (c[0] * 3 + c[1] * 4 + c[2]) / 8
    claros = [lum(r.px[q][0]) for q in cab if q in r.px]
    tope = sorted(claros)[int(len(claros) * 0.82)] if claros else 999
    for (x, y) in cab:
        if (x, y) not in r.px: continue
        c = r.px[(x, y)][0]
        if c == hexc(OJOS["jinete"]): continue          # el ojo sigue brillando
        if x < 48 and y < 50 and lum(c) >= tope: r.pon(x, y, HUESO, "_craneo")
        elif (x - y) % 4 == 0 and lum(c) > 20: r.pon(x, y, mezcla(c, (20, 4, 8), 0.45), "_fibra")
    for k in range(12):
        q = (round(24 + k * 1.4), round(52 - k * 0.6))
        if q in cab: r.pon(q[0], q[1], HUESO_O, "_mandibula")
    for (x, y) in ((19, 49), (20, 50), (21, 50), (22, 51), (23, 51), (24, 51)):
        if (x, y) in cab: r.pon(x, y, HUESO if x % 2 else BOCA, "_dientes_caballo")
    # la cuenca negra alrededor del ojo que brilla
    for (x, y) in ((34, 29), (35, 29), (38, 30), (34, 31), (35, 32), (37, 32), (38, 31)): r.pon(x, y, NEGRO, "_cuenca")
    return r

TROPAS = [("guerrero", "Caminante", guerrero), ("cazador", "Acechador", cazador), ("picaro", "Carronero", picaro),
          ("piquero", "Lancero", piquero), ("jinete", "Jinete huesos", jinete)]

if __name__ == "__main__":
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        ESCALA[0] = 1.0
        r = f()
        ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        lista.append((nombre, guardar(r, ruta, hexc(OJOS[clave]))))
    if lista: hoja(lista, os.path.join(SP, "osses_a_mano.png"), E=5 if solo else 4)
    print("ok", len(lista))
