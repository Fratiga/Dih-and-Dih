"""Compañía Dorada, a mano. Lansquenetes y mercenarios: jubones acuchillados amarillo y negro con el forro rojo, morriones,
plumas y oro. Mismo método que Dolbred:
- caras cubiertas o ambiguas (pañuelos, antifaz, baberas, alas anchas); el Cobrador enseña su sonrisa de oro;
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
  magia = mística;
- las manos agarran (el mango atraviesa el puño); torsos con esquinas; los jinetes llevan el caballo del Jinete de
  Brurland del usuario (referencias/caballo_brurland.png) con su color.
Uso: python compania_retratos.py [clave ...]   (escribe en assets/fractura/retratos/compania-dorada/; hoja en hojas/)"""
import os, sys, math
from collections import deque
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, spline, W, H
from nikaalia_retratos import cara, nariz, boca, cejas, cuello, volumen, sombrero, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto
import dolbred_retratos as DR
from dolbred_retratos import cara_neutra, en, motas, TONOS

SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos")
CARPETA = "compania-dorada"
ORO_OJO = "#ffcf6a"
OJOS = {k: ORO_OJO for k in ("guerrero", "cazador", "paladin", "picaro", "mercenario", "cobrador", "barbero", "lider", "piquero", "jinete", "hostigador", "catafracto")}
OJOS.update({"arcanista": "#ffe08a", "eco": "#fff0c0"})

PIEL = (186, 148, 118); AMAR = (218, 174, 62); NEGRO = (50, 44, 44); ROJO = (176, 52, 44); ORO = (218, 178, 82); ORO_O = (150, 112, 44)
ACERO = (158, 160, 170); CUERO = (116, 84, 58); MADERA = (120, 88, 56); BLANCO = (226, 220, 206)

def acuchillado(x, y, k, c):
    """jubón acuchillado con volumen: los bullones amarillos abultan (luz a la izquierda, sombra a la derecha, y se cierran
    arriba y abajo), y por los cortes negros entre ellos asoma el forro rojo"""
    xi = x % 3
    if (x // 3) % 2:
        if xi == 1 and y % 6 in (2, 3): return ROJO
        return mezcla(NEGRO, (0, 0, 0), 0.1 * k)
    if y % 6 == 0: return mezcla(c, (0, 0, 0), 0.3)
    if xi == 0: return mezcla(c, (255, 250, 220), 0.3)
    if xi == 2: return mezcla(c, (0, 0, 0), 0.22)
    return None

def acuchillado_negro(x, y, k, c):
    """jubón negro acuchillado: por los cortes asoma el forro rojo"""
    if x % 4 == 1 and y % 6 in (1, 2, 3): return ROJO
    if x % 4 == 0: return mezcla(c, (255, 255, 255), 0.12)
    return None

def mangas_rayadas(r, hombro, codo, k=3, color=None):
    """rayas negras sobre una manga amarilla (bullones); con color, rayas de ese color (p. ej. oro sobre manga negra)"""
    for i in range(1, k + 1):
        t = i / (k + 1.0); x = hombro[0] + (codo[0] - hombro[0]) * t; y = hombro[1] + (codo[1] - hombro[1]) * t
        for d in (-2, -1, 0, 1, 2): r.pon(x + d * 0.6, y + d * 0.3, color or NEGRO, "_raya_manga")

def panuelo(r, cx, y, color, ancho=8, pieza="panuelo"):
    """un pañuelo tapa la cara desde la nariz: solo quedan los ojos"""
    r.forma([(cx - ancho, y), (cx + ancho, y), (cx + ancho + 1, y + 6), (cx + 3, y + 11), (cx - 3, y + 11), (cx - ancho - 1, y + 6)], color, pieza, suave=False,
            textura=lambda x, yy, k, c: mezcla(c, (0, 0, 0), 0.3) if (x + yy) % 6 == 0 else None)

def morrion(r, cx, y, color=ACERO, pieza="morrion"):
    """morrión: copa con cresta y el ala que sube en punta por delante y por detrás"""
    r.forma([(cx - 14, y - 3), (cx - 9, y), (cx, y + 1), (cx + 9, y), (cx + 14, y - 3), (cx + 10, y + 2), (cx, y + 3), (cx - 10, y + 2)], color, pieza + "_ala", suave=False)
    r.forma([(cx - 8, y + 1), (cx - 7, y - 6), (cx - 3, y - 9), (cx + 3, y - 9), (cx + 7, y - 6), (cx + 8, y + 1)], color, pieza + "_copa", suave=False)
    r.forma([(cx - 5, y - 8), (cx - 2, y - 14), (cx + 2, y - 14), (cx + 5, y - 8)], color, pieza + "_cresta", suave=False)
    r.trazo([(cx - 2, y - 13), (cx + 4, y - 8)], 1, mezcla(color, (255, 255, 255), 0.4), "_" + pieza + "_luz")
    r.pon(cx - 6, y - 2, ORO, "_" + pieza + "_remache"); r.pon(cx + 6, y - 2, ORO, "_" + pieza + "_remache")

def boina_plumas(r, cx, y, color=NEGRO, plumas=(BLANCO, ROJO, AMAR), pieza="boina"):
    """boina ancha de lansquenete, ladeada, con el penacho de plumas"""
    r.forma([(cx - 13, y + 2), (cx - 9, y - 4), (cx, y - 6), (cx + 10, y - 4), (cx + 14, y + 1), (cx + 4, y + 3)], color, pieza, suave=False,
            textura=lambda x, yy, k, c: ROJO if (x + yy) % 7 == 0 and yy > y - 3 else None)
    for i, col in enumerate(plumas):
        a = math.radians(-70 + i * 22)
        x0, y0 = cx + 8, y - 4
        r.trazo([(x0, y0), (x0 + math.cos(a) * 7, y0 + math.sin(a) * 9), (x0 + math.cos(a) * 13 + 3, y0 + math.sin(a) * 13)], lambda t: 3 if t < 0.6 else 2, col, "pluma%d" % i)

def caballo(r, sombra, luz, correas=(170, 120, 70), ojo=(226, 222, 236), nervioso=False, bardado=False):
    """el caballo del Jinete de Brurland del usuario, con otro color: cada píxel según su luminosidad, entre 'sombra' y
    'luz'; las correas de la cabezada en cuero. nervioso: el blanco del ojo a la vista. bardado: la testera de metal con
    sus remaches y la crinera en láminas."""
    ref = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "referencias", "caballo_brurland.png")).convert("RGBA")
    p = ref.load(); Wr, Hr = ref.size
    clase = lambda c: "." if c[3] == 0 else ("k" if max(c[:3]) < 36 else ("H" if c[0] - c[2] > 18 else "o"))
    cab = set(); cola = deque([(40, 40)])
    while cola:
        q = cola.popleft()
        if q in cab or not (15 <= q[0] < Wr and 11 <= q[1] < Hr) or clase(p[q]) != "H": continue
        cab.add(q); x, y = q
        cola.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    for i in range(3):
        borde = {(x + dx, y + dy) for (x, y) in cab for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1))}
        cab |= {q for q in borde if 0 <= q[0] < Wr and 0 <= q[1] < Hr and clase(p[q]) == "k" and (q[0] >= 40 or i == 0)}
    ojo_px = [(x, y) for (x, y) in [(35, 30), (37, 30), (36, 31)] if clase(p[(x, y)]) == "o"]
    cab |= set(ojo_px)
    for (x, y) in cab:
        c = p[(x, y)]; L = (c[0] * 3 + c[1] * 4 + c[2]) / 8
        if (x, y) in ojo_px: col = ojo
        elif clase(c) == "k": col = mezcla(sombra, (0, 0, 0), 0.6)
        else:
            interior = all(0 <= x + dx < Wr and 0 <= y + dy < Hr and clase(p[(x + dx, y + dy)]) == "H" for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if c[0] - c[2] <= 40 and interior and x < 47: col = correas
            else: col = mezcla(sombra, luz, max(0.0, min(1.0, (L - 30) / 90.0)))
        r.pon(x, y, col, "cabeza_caballo")
    if nervioso:   # el blanco del ojo alrededor del iris
        for (x, y) in ((34, 29), (35, 29), (36, 29), (34, 30), (38, 30), (35, 31), (37, 31)): r.pon(x, y, (236, 230, 220), "_ojo_blanco")
        r.pon(36, 30, (20, 14, 12), "_pupila")
    if bardado:
        for (x, y) in ((40, 22), (36, 27), (31, 33), (27, 39), (44, 30), (40, 36), (34, 42)): r.pon(x, y, mezcla(luz, (255, 255, 255), 0.45), "_remache")
        for y in range(36, 76, 6):
            for x in range(46, 60): r.pon(x, y, mezcla(sombra, (0, 0, 0), 0.3), "_lamina")
    return cab

def jinete_base(r, cuerpo_col, cara_col=None, gesto=True):
    """el jinete detrás del caballo, como en Brurland: los hombros, el cuello y la cara a la izquierda"""
    cara_col = cara_col or PIEL
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], cuerpo_col, "cuerpo", suave=False)
    cuello(r, 20, 36, 46, 4, cara_col)
    return cara_neutra(r, 20, 20, cara_col, ancho=7, gesto=gesto)

# ---------------- las tropas ----------------
def guerrero():
    """Alabardero a sueldo (12 de vida, 2 de defensa: firme): jubón acuchillado amarillo y negro con el forro rojo, boina
    ancha con plumas, un pañuelo negro sobre la cara y la alabarda de pie, agarrada a dos manos (una alta y otra baja)."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("alabarda",)
    torso_recto(r, 30, 46, 18, AMAR, "torso", caida=4, cuello=5)
    r.forma([(13, 76), (13, 54), (47, 54), (47, 76)], AMAR, "jubon", suave=False, textura=acuchillado)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, gesto="sereno")          # el soldado disciplinado
    panuelo(r, 30, 33, NEGRO)
    boina_plumas(r, 30, 21)
    A, B = (49.0, 76.0), (49.0, 4.0)
    r.trazo([A, B], 3, MADERA, "alabarda_asta")
    r.forma([(48, 8), (49, 0), (50, 8)], ACERO, "alabarda_punta", suave=False)
    r.forma([(50, 9), (56, 7), (59, 13), (58, 21), (54, 23), (50, 19)], ACERO, "alabarda_hoja", suave=False)
    r.trazo([(57, 9), (59, 15), (57, 22)], 1, mezcla(ACERO, (255, 255, 255), 0.45), "_filo")
    r.forma([(48, 11), (43, 9), (44, 13), (48, 15)], ACERO, "alabarda_gancho", suave=False)
    r.trazo([(48, 24), (50, 24)], 2, ROJO, "_borla")
    brazo(r, (47, 53), (55, 62), (49, 52), AMAR, "brazo_d", ancho=8); mangas_rayadas(r, (47, 53), (55, 62))
    mano(r, (49, 50), (55, 62), PIEL, "mano_d")
    brazo(r, (13, 53), (20, 70), (46, 68), AMAR, "brazo_i", ancho=8); mangas_rayadas(r, (13, 53), (20, 70))
    mano(r, (49, 68), (20, 70), PIEL, "mano_i")
    return r

def cazador():
    """Ballestero contratado (a distancia: dinámico): de frente, con la ballesta cruzada en diagonal y lista, apuntando
    arriba a la izquierda: la mano de delante sostiene la caja por debajo y la de atrás agarra la empuñadura junto a la
    cadera; la pala de acero abierta, la cuerda montada y el virote puesto. Morrión y pañuelo; el pavés pintado a franjas
    a la espalda asoma por detrás del hombro."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("ballesta_caja", "ballesta_pala")
    # el pavés a la espalda: asoma por detrás del hombro derecho, amarillo y negro con la franja roja
    r.forma([(36, 22), (55, 20), (57, 76), (38, 76)], AMAR, "paves", suave=False,
            textura=lambda x, y, k, c: NEGRO if x > 47 else (ROJO if 44 <= x <= 47 else None))
    r.trazo([(37, 23), (55, 21)], 1, ORO_O, "_borde_paves")
    torso_recto(r, 28, 47, 15, CUERO, "torso", caida=4, cuello=4)
    r.forma([(16, 76), (17, 56), (40, 56), (41, 76)], AMAR, "jubon", suave=False, textura=acuchillado)
    r.trazo([(14, 66), (42, 66)], 2, CUERO, "_cinto")
    cuello(r, 28, 40, 48, 4, PIEL)
    cara_neutra(r, 28, 24, ancho=7, gesto="entornado")   # apuntando
    panuelo(r, 28, 34, ROJO, ancho=8)
    morrion(r, 28, 24)
    # la ballesta en diagonal: la culata junto a la cadera derecha, la punta arriba a la izquierda
    CULATA, PUNTA = (40, 68), (10, 40)
    r.trazo([CULATA, PUNTA], 3, (150, 108, 66), "ballesta_caja")
    r.trazo([(19, 32), (10, 39), (4, 49)], 2, ACERO, "ballesta_pala")
    NUEZ = (27, 56)
    r.linea((19, 32), NUEZ, BLANCO, "_cuerda"); r.linea((4, 49), NUEZ, BLANCO, "_cuerda")
    r.trazo([NUEZ, (8, 38)], 1, (210, 210, 216), "_virote"); r.pon(7, 37, (240, 240, 244), "_virote")
    r.forma([(25, 54), (29, 53), (30, 57), (26, 58)], ORO, "_nuez", suave=False)
    # la mano de delante bajo la caja; la de atrás en la empuñadura, junto a la cadera
    brazo(r, (15, 53), (10, 61), (18, 49), CUERO, "brazo_i", ancho=6); mangas_rayadas(r, (15, 53), (10, 61), 2)
    mano(r, (18, 48), (10, 61), PIEL, "mano_i", guante=True)
    brazo(r, (41, 53), (46, 64), (36, 64), CUERO, "brazo_d", ancho=6); mangas_rayadas(r, (41, 53), (46, 64), 2)
    mano(r, (36, 64), (46, 64), PIEL, "mano_d", guante=True)
    return r

def arcanista():
    """Hechicero a sueldo (magia: místico): capucha de terciopelo con ribete de oro y un velo negro; las dos manos llenas de
    anillos, alzadas, y entre ellas giran monedas de oro que brillan; la bolsa de monedas abierta al cinto."""
    r = Retrato(hexc(OJOS["arcanista"]))
    TERC = (90, 54, 64); VELO = (40, 34, 38)
    torso_recto(r, 30, 47, 15, TERC, "torso", caida=5, cuello=4)
    r.trazo([(30, 48), (30, 76)], 1, ORO, "_ribete")
    # la bolsa al cinto, abierta, con monedas
    r.forma([(36, 66), (44, 66), (46, 74), (34, 74)], CUERO, "bolsa", suave=False)
    for (x, y) in ((38, 65), (40, 64), (42, 65)): r.pon(x, y, ORO, "_moneda_bolsa")
    r.forma([(15, 50), (17, 32), (21, 20), (30, 14), (39, 20), (43, 32), (45, 50), (38, 46), (37, 30), (30, 24), (23, 30), (22, 46)], TERC, "capucha", suave=False)
    for (x, y) in ((23, 31), (24, 27), (27, 24), (30, 23), (33, 24), (36, 27), (37, 31)): r.pon(x, y, ORO, "_ribete_capucha")
    r.forma([(24, 26), (36, 26), (37, 32), (23, 32)], (40, 30, 34), "sombra_cara", suave=False)
    r.ojos([(26, 29), (32, 29)], 2, estilo="abierto")   # la mirada fija del hechizo
    r.forma([(23, 32), (37, 32), (37, 44), (30, 47), (23, 44)], VELO, "velo", suave=False)
    # las monedas que giran entre las manos (de canto, de frente, a medio girar)
    for (x, y, w) in ((26, 52, 2), (31, 48, 1), (35, 53, 2), (30, 56, 2), (24, 47, 1)):
        r.bola(x, y, w, 2, ORO, "moneda%d%d" % (x, y), grano=0); r.pon(x, y - 1, (255, 240, 170), "moneda%d%d" % (x, y))
    resplandor(r, 30, 52, 14, (255, 200, 90), 0.35, salvo=tuple("moneda%d%d" % (x, y) for (x, y, w) in ((26, 52, 2), (31, 48, 1), (35, 53, 2), (30, 56, 2), (24, 47, 1))))
    # las manos alzadas, con un anillo en cada dedo
    brazo(r, (16, 53), (12, 66), (20, 56), TERC, "brazo_i", ancho=7)
    brazo(r, (44, 53), (48, 66), (40, 56), TERC, "brazo_d", ancho=7)
    mano(r, (20, 55), (12, 66), PIEL, "mano_i", anillos=3)
    mano(r, (40, 55), (48, 66), PIEL, "mano_d", anillos=3)
    motas(r, [(22, 50), (38, 49), (28, 46), (33, 58)], (255, 226, 140))
    return r

def paladin():
    """Escudero de Oro (16 de vida, 4 de defensa: muy pesado): coraza dorada ancha, morrión dorado, babera, y la rodela
    grande delante con su bloca; la otra mano apoya la espada de punta en el suelo."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("rodela", "espada", "hombrera", "babera", "morrion")
    r.forma([(2, 76), (3, 58), (8, 50), (18, 46), (30, 46), (42, 46), (52, 50), (57, 58), (58, 76)], NEGRO, "jubon", suave=False, textura=acuchillado_negro)
    r.forma([(12, 76), (12, 55), (19, 48), (41, 48), (48, 55), (48, 76)], ORO, "coraza", suave=False)
    r.trazo([(12, 55), (19, 48), (41, 48), (48, 55)], 1, ORO_O, "_borde_coraza")
    for y in range(50, 76): r.pon(30, y, mezcla(ORO, (255, 255, 255), 0.35), "_arista")
    for (x, y) in ((22, 54), (38, 54), (24, 62), (36, 62)): r.pon(x, y, ORO_O, "_grabado")
    for lado in (-1, 1):
        for i, y in enumerate((45, 49, 53)):
            X = lambda d: 30 + lado * d
            r.forma([(X(13), y + 6), (X(15), y), (X(25), y - 2), (X(30), y + 2), (X(29), y + 7), (X(17), y + 8)], mezcla(ORO, (0, 0, 0), 0.1 * i), "hombrera%d%d" % (lado, i), suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 24, gesto="sereno")          # impasible tras el escudo
    r.forma([(21, 46), (21, 35), (30, 36), (39, 35), (39, 46), (30, 48)], ORO, "babera", suave=False)
    r.trazo([(21, 35), (30, 36), (39, 35)], 1, mezcla(ORO, (255, 255, 255), 0.4), "_borde_babera")
    morrion(r, 30, 25, ORO)
    # la espada de punta en el suelo, a la derecha, con la mano en el puño
    r.trazo([(50, 76), (50, 58)], 3, ACERO, "espada")
    r.trazo([(46, 58), (54, 58)], 2, ORO_O, "espada_cruz")
    r.trazo([(50, 57), (50, 52)], 2, CUERO, "espada_puno"); r.bola(50, 51, 1.5, 1.5, ORO, "espada_pomo", grano=0)
    brazo(r, (47, 53), (56, 64), (50, 56), NEGRO, "brazo_d", ancho=8); mangas_rayadas(r, (47, 53), (56, 64), color=ROJO)
    mano(r, (50, 55), (56, 64), ORO_O, "manopla_d", ancho=3, guante=True)
    # la rodela delante, en el brazo izquierdo
    r.bola(17, 62, 13, 13, ACERO, "rodela", grano=0)
    r.bola(17, 62, 10.5, 10.5, ORO, "rodela_campo", grano=0)
    for k in range(16):
        a = k * math.pi / 8; r.pon(17 + math.cos(a) * 12, 62 + math.sin(a) * 12, mezcla(ACERO, (255, 255, 255), 0.3) if k % 2 else ORO_O, "_rodela_borde")
    r.bola(17, 62, 3, 3, ACERO, "rodela_bloca", grano=0); r.pon(16, 61, (240, 240, 244), "rodela_bloca")
    return r

def picaro():
    """Cuchillo de alquiler (movimiento 4: ágil): delgado y agazapado, la cabeza adelantada, capucha, antifaz y embozo, la
    capa corta que ondea detrás; dos dagas agarradas al revés (la hoja sale por el lado del meñique, a lo largo del antebrazo)."""
    r = Retrato(hexc(OJOS["picaro"])); r.fuerte += ("daga",)
    CAPA = (64, 44, 40); ROPA = (48, 42, 44)
    r.forma([(14, 76), (16, 54), (24, 48), (40, 47), (52, 51), (59, 58), (56, 62), (59, 68), (54, 70), (56, 76)], CAPA, "capa", suave=False)
    r.forma([(16, 76), (17, 58), (21, 52), (30, 50), (38, 52), (42, 60), (42, 76)], ROPA, "torso", suave=False)
    r.trazo([(18, 62), (42, 62)], 2, CUERO, "_cinto")
    # la cabeza adelantada y baja: agazapado
    r.off = (0, 4)
    r.forma([(16, 50), (17, 34), (21, 24), (29, 20), (37, 24), (41, 34), (42, 50), (36, 46), (35, 33), (29, 29), (23, 33), (22, 46)], CAPA, "capucha", suave=False)
    r.forma([(23, 31), (35, 31), (36, 38), (34, 44), (24, 44), (22, 38)], PIEL, "cara", suave=False)
    r.forma([(22, 32), (36, 32), (36, 36), (22, 36)], (24, 20, 22), "antifaz", suave=False)
    r.ojos([(25, 34), (31, 34)], 2, estilo="astuto")
    r.forma([(22, 37), (36, 37), (36, 44), (29, 47), (22, 44)], ROJO, "embozo", suave=False)
    r.off = (0, 0)
    # las dagas al revés
    for lado, (hx, hy), codo in ((-1, (14, 58), (10, 70)), (1, (46, 52), (52, 64))):
        brazo(r, (19 if lado < 0 else 40, 54), codo, (hx, hy + 1), ROPA, "brazo_%d" % lado, ancho=5)
        ux, uy = codo[0] - hx, codo[1] - hy; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
        px, py = -uy * lado * -1, ux * lado * -1
        a = (hx + ux * 2 + px * 2, hy + uy * 2 + py * 2); b = (hx + ux * 11 + px * 3, hy + uy * 11 + py * 3)
        r.trazo([a, b], lambda t: 2 if t < 0.7 else 1, (220, 222, 230), "daga%d" % lado)
        r.trazo([(hx - px * 2.5, hy - py * 2.5 + 0.0), (hx + px * 3.5, hy + py * 3.5)], 1, ORO_O, "daga_cruz%d" % lado)
        mano(r, (hx, hy), codo, PIEL, "mano_%d" % lado, guante=True)
        r.pon(hx - ux * 3.5, hy - uy * 3.5, ORO, "_pomo%d" % lado)
    return r

def mercenario():
    """Mercenario (12 de vida: firme): pañuelo rojo sobre la cara, parche en un ojo, cofia oscura y el espadón descansando
    en el hombro, agarrado a dos manos por el puño largo bajo los gavilanes."""
    r = Retrato(hexc(OJOS["mercenario"])); r.fuerte += ("espadon",)
    torso_recto(r, 30, 46, 19, AMAR, "torso", caida=4, cuello=5)
    r.forma([(12, 76), (12, 54), (48, 54), (48, 76)], AMAR, "jubon", suave=False, textura=acuchillado)
    cuello(r, 30, 40, 48, 5, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="fiero")
    r.forma([(23, 29), (29, 29), (29, 33), (23, 33)], (24, 20, 20), "parche", suave=False)
    r.trazo([(22, 26), (38, 22)], 1, (24, 20, 20), "_cinta_parche")
    panuelo(r, 30, 34, ROJO)
    r.forma([(21, 28), (21, 21), (25, 16), (30, 15), (35, 16), (39, 21), (39, 28), (35, 23), (25, 23)], NEGRO, "cofia", suave=False)
    # el espadón: el puño largo delante del pecho, los gavilanes y la hoja que sube por encima del hombro derecho
    P0, P1 = (26.0, 66.0), (36.0, 52.0)          # el puño (de la empuñadura)
    ux, uy = P1[0] - P0[0], P1[1] - P0[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L; vx, vy = -uy, ux
    r.trazo([P0, P1], 3, CUERO, "espadon_puno")
    r.bola(P0[0] - ux * 1.5, P0[1] - uy * 1.5, 2, 2, ORO_O, "espadon_pomo", grano=0)
    G = (P1[0] + ux, P1[1] + uy)
    r.trazo([(G[0] + vx * 6, G[1] + vy * 6), (G[0] - vx * 6, G[1] - vy * 6)], 2, ACERO, "espadon_gavilanes")
    punta = (G[0] + ux * 46, G[1] + uy * 46)
    r.trazo([G, punta], lambda t: 4 if t < 0.9 else 2, ACERO, "espadon_hoja")
    r.trazo([(G[0] + ux * 3 - vx, G[1] + uy * 3 - vy), (punta[0] - vx, punta[1] - vy)], 1, mezcla(ACERO, (255, 255, 255), 0.5), "_filo")
    brazo(r, (12, 53), (12, 68), (27, 64), AMAR, "brazo_i", ancho=8); mangas_rayadas(r, (12, 53), (12, 68))
    brazo(r, (48, 53), (50, 66), (34, 56), AMAR, "brazo_d", ancho=8); mangas_rayadas(r, (48, 53), (50, 66))
    mano(r, (28, 63), (12, 68), PIEL, "mano_i")
    mano(r, (33.5, 56), (50, 66), PIEL, "mano_d")
    return r

def cobrador():
    """Cobrador de la Compañía (movimiento 4): la cara a la vista con su sonrisa de oro (dientes de oro), boina negra, el
    libro de cuentas al cinto con su cierre y la porra con clavos al hombro."""
    r = Retrato(hexc(OJOS["cobrador"])); r.fuerte += ("porra",)
    torso_recto(r, 30, 46, 16, NEGRO, "torso", caida=4, cuello=5)
    r.forma([(16, 76), (17, 54), (43, 54), (44, 76)], AMAR, "jubon", suave=False, textura=acuchillado)
    # el libro de cuentas al cinto
    r.forma([(16, 64), (25, 63), (26, 74), (17, 75)], (110, 44, 40), "libro", suave=False)
    r.trazo([(17, 69), (25, 68)], 1, ORO, "_cierre"); r.trazo([(21, 62), (21, 60)], 1, CUERO, "_correa_libro")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="sonriente")   # la sonrisa de oro llega a los ojos
    # la sonrisa de oro: la boca ancha y torcida, con los dientes de oro
    for (x, y) in ((24, 37), (25, 38), (34, 38), (35, 37), (25, 40), (26, 41), (27, 41), (28, 41), (29, 41), (30, 41), (31, 41), (32, 41), (33, 41), (34, 40)): r.pon(x, y, (50, 20, 20), "_boca")
    for x in range(26, 34):
        r.pon(x, 39, (255, 214, 90) if x % 2 else (214, 168, 60), "_dientes_oro"); r.pon(x, 40, (236, 190, 70) if x % 2 else (190, 146, 50), "_dientes_oro")
    r.pon(25, 39, (50, 20, 20), "_boca"); r.pon(34, 39, (50, 20, 20), "_boca")
    r.forma([(19, 24), (22, 17), (30, 15), (39, 17), (43, 22), (40, 25), (30, 23), (21, 26)], NEGRO, "boina", suave=False)
    r.trazo([(38, 17), (44, 10)], 2, ROJO, "pluma")
    # la porra con clavos al hombro: el puño en la mano, la cabeza gorda sobre el hombro izquierdo
    A, B = (40.0, 62.0), (14.0, 40.0)
    r.trazo([A, B], lambda t: 2 if t < 0.5 else 3 if t < 0.8 else 5, MADERA, "porra")
    ux, uy = B[0] - A[0], B[1] - A[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L; vx, vy = -uy, ux
    for t, s in ((0.8, 1), (0.88, -1), (0.95, 1), (0.85, 1), (0.92, -1)):
        x, y = A[0] + ux * L * t, A[1] + uy * L * t
        r.linea((x + vx * s * 2, y + vy * s * 2), (x + vx * s * 4, y + vy * s * 4), (190, 190, 196), "_clavo")
    brazo(r, (45, 53), (52, 66), (41, 63), NEGRO, "brazo_d", ancho=7)
    mano(r, (40, 62), (52, 66), PIEL, "mano_d", anillos=1)
    brazo(r, (15, 53), (11, 68), (14, 84), NEGRO, "brazo_i", ancho=7)
    return r

def barbero():
    """Barbero de la Compañía (apoyo): cofia, máscara de tela sobre la nariz y la boca, camisa y mandil de cuero con
    manchas; la navaja abierta en una mano, la sierra en la otra y la bolsa para cobrar."""
    r = Retrato(hexc(OJOS["barbero"])); r.fuerte += ("sierra", "navaja")
    CAMISA = (200, 190, 168); MANDIL = (126, 92, 62)
    torso_recto(r, 30, 46, 16, CAMISA, "torso", caida=4, cuello=5)
    r.forma([(18, 76), (19, 52), (24, 49), (36, 49), (41, 52), (42, 76)], MANDIL, "mandil", suave=False,
            textura=lambda x, y, k, c: (110, 40, 36) if azar(x // 2, y // 2) < 0.07 else None)
    r.trazo([(24, 49), (21, 46)], 1, CUERO, "_tirante"); r.trazo([(36, 49), (39, 46)], 1, CUERO, "_tirante")
    r.forma([(36, 64), (42, 64), (43, 71), (35, 71)], CUERO, "bolsa", suave=False); r.pon(39, 63, ORO, "_moneda")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, gesto="cansado")
    panuelo(r, 30, 33, CAMISA, ancho=7, pieza="mascara")
    r.forma([(21, 28), (21, 21), (25, 16), (30, 15), (35, 16), (39, 21), (39, 28), (35, 22), (25, 22)], CAMISA, "cofia", suave=False)
    # la sierra en la mano derecha: el mango en el puño, la hoja dentada hacia arriba
    brazo(r, (46, 53), (53, 64), (48, 52), CAMISA, "brazo_d", ancho=7)
    r.forma([(46, 49), (54, 30), (57, 31), (50, 50)], (176, 180, 188), "sierra_hoja", suave=False)
    for k in range(7): r.pon(53.5 - k * 1.2, 31 + k * 2.6, (110, 112, 120), "_diente_sierra")
    r.trazo([(48, 55), (48, 49)], 3, MADERA, "sierra_mango")
    mano(r, (48, 52), (53, 64), PIEL, "mano_d")
    # la navaja abierta en la izquierda, a la altura del pecho
    brazo(r, (14, 53), (8, 66), (14, 56), CAMISA, "brazo_i", ancho=7)
    r.trazo([(14, 54), (11, 47)], 2, (60, 50, 44), "navaja_mango")
    r.trazo([(14, 53), (20, 46)], 1, (226, 228, 236), "navaja"); r.pon(21, 45, (240, 240, 246), "navaja")
    mano(r, (14, 55), (8, 66), PIEL, "mano_i")
    return r

def lider():
    """Capitán General (18 de vida: pesado): media armadura. El peto dorado con su arista y grabados sobre el jubón
    negro acuchillado de rojo, una hombrera redonda en cada hombro, la banda de mando roja cruzada, el gorjal alto hasta la nariz y el
    sombrero de ala ancha con plumas. Los brazos, en mangas acuchilladas, se ven enteros: la derecha agarra el bastón de
    mando ante el pecho y la izquierda descansa en el puño de la espada, a la cadera."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("baston", "hombrera", "espada_puno")
    # el jubón acuchillado debajo, ancho de hombros
    r.forma([(2, 76), (3, 58), (8, 50), (18, 46), (42, 46), (52, 50), (57, 58), (58, 76)], NEGRO, "jubon", suave=False, textura=acuchillado_negro)
    # el peto dorado, con la arista, el borde y los grabados
    r.forma([(15, 76), (15, 56), (20, 49), (40, 49), (45, 56), (45, 76)], ORO, "peto", suave=False)
    for y in range(51, 76): r.pon(30, y, mezcla(ORO, (255, 255, 255), 0.35), "_arista")
    r.trazo([(15, 56), (20, 49), (40, 49), (45, 56)], 1, ORO_O, "_borde_peto")
    for (x, y) in ((22, 58), (38, 58), (24, 66), (36, 66)): r.pon(x, y, ORO_O, "_grabado")
    r.forma([(16, 52), (21, 49), (45, 74), (40, 76)], ROJO, "banda", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (60, 10, 10), 0.35) if (x - y) % 5 == 0 else None)
    # la espada a la cadera izquierda
    r.trazo([(2, 76), (12, 66)], 3, NEGRO, "vaina")
    r.trazo([(12, 66), (18, 59)], 2, CUERO, "espada_puno"); r.trazo([(9, 62), (15, 68)], 1, ORO, "_gavilanes")
    # los brazos en mangas acuchilladas: arrancan bajo las hombreras
    A, B = (44.0, 70.0), (52.0, 40.0)
    h = en(A, B, 58)
    brazo(r, (50, 54), (58, 66), (h[0] + 1, h[1] + 1), NEGRO, "brazo_d", ancho=8); mangas_rayadas(r, (50, 54), (58, 66), color=ROJO)
    brazo(r, (10, 54), (3, 66), (15, 63), NEGRO, "brazo_i", ancho=8); mangas_rayadas(r, (10, 54), (3, 66), color=ROJO)
    # una hombrera redonda en cada hombro
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(24), 58), (X(26), 51), (X(20), 46), (X(13), 47), (X(11), 52), (X(15), 57)], ORO, "hombrera%d" % lado, suave=False)
        r.trazo([(X(25), 52), (X(14), 50)], 1, ORO_O, "_lama%d" % lado)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, sombra_y=31, gesto="enfado")
    r.forma([(21, 48), (22, 34), (30, 35), (38, 34), (39, 48), (30, 50)], ORO, "gorjal", suave=False,
            textura=lambda x, y, k, c: ORO_O if y in (39, 43) else None)
    sombrero(r, 30, 24, 19, 7, 10, NEGRO, inclina=-2, banda=ROJO, curva=1)
    for i, col in enumerate((BLANCO, ROJO, AMAR, BLANCO)):
        a = math.radians(-100 + i * 18)
        r.trazo([(36, 16), (36 + math.cos(a) * 9, 16 + math.sin(a) * 10), (36 + math.cos(a) * 15 + 4, 14 + math.sin(a) * 12)], lambda t: 3 if t < 0.6 else 2, col, "pluma%d" % i)
    # el bastón de mando en diagonal, y las manos
    r.trazo([A, B], 2, (90, 50, 40), "baston")
    r.bola(B[0], B[1], 1.5, 1.5, ORO, "baston_puna", grano=0); r.bola(A[0], A[1], 1.5, 1.5, ORO, "baston_regaton", grano=0)
    mano(r, h, (58, 66), ORO_O, "manopla", ancho=3, guante=True)
    mano(r, (16, 61), (3, 66), ORO_O, "manopla_i", ancho=3, guante=True)
    return r

def piquero():
    """Piquero de la Compañía (11 de vida, 2 de defensa: firme): morrión, pañuelo, mangas a rayas y la pica de pie,
    agarrada a dos manos (una alta y otra baja)."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("pica",)
    torso_recto(r, 30, 46, 17, NEGRO, "torso", caida=4, cuello=5)
    r.forma([(14, 76), (14, 54), (46, 54), (46, 76)], AMAR, "jubon", suave=False, textura=acuchillado)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 24, gesto="alerta")
    panuelo(r, 30, 35, AMAR, pieza="panuelo")
    morrion(r, 30, 25)
    r.trazo([(48, 76), (48, 0)], 3, MADERA, "pica")
    r.forma([(47, 6), (48, 0), (49, 6), (48, 8)], ACERO, "pica_punta", suave=False)
    brazo(r, (46, 53), (55, 60), (49, 48), AMAR, "brazo_d", ancho=7); mangas_rayadas(r, (46, 53), (55, 60))
    mano(r, (48, 46), (55, 60), PIEL, "mano_d")
    brazo(r, (14, 53), (22, 70), (45, 66), AMAR, "brazo_i", ancho=7); mangas_rayadas(r, (14, 53), (22, 70))
    mano(r, (48, 66), (22, 70), PIEL, "mano_i")
    return r

def jinete():
    """Lanza a sueldo (movimiento 5: ágil): el caballo ligero alazán (el del Jinete de Brurland, con su color), el jinete con
    boina de plumas y pañuelo, y la lanza de torneo a rayas, alzada en diagonal con su arandela."""
    r = Retrato(hexc(OJOS["jinete"])); r.fuerte += ("lanza",)
    # la lanza a rayas, por detrás, alzada
    A, B = (6.0, 76.0), (40.0, 0.0)
    r.trazo([A, B], lambda t: 4 if t < 0.3 else 3, AMAR, "lanza")
    for t in (0.35, 0.5, 0.65, 0.8):
        x, y = A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t
        r.trazo([(x - 1, y + 2), (x + 1, y - 2)], 2, ROJO, "_raya_lanza")
    jinete_base(r, AMAR, gesto="abierto")
    r.forma([(2, 76), (3, 56), (36, 56), (38, 76)], AMAR, "jubon", suave=False, textura=acuchillado)
    panuelo(r, 20, 31, ROJO, ancho=8)
    boina_plumas(r, 20, 19)
    caballo(r, (64, 34, 18), (214, 130, 64))
    # la mano en la lanza, con la arandela delante
    h = en(A, B, 58)
    r.bola(h[0] + 1, h[1] - 5, 4, 2.5, ACERO, "arandela", grano=0)
    brazo(r, (8, 52), (4, 66), (h[0] + 1, h[1] + 1), AMAR, "brazo", ancho=7); mangas_rayadas(r, (8, 52), (4, 66))
    mano(r, h, (4, 66), PIEL, "mano", guante=True)
    return r

def hostigador():
    """Pistolero montado (a distancia y rápido: dinámico): el caballo castaño oscuro y nervioso (el blanco del ojo a la
    vista), el jinete con sombrero de ala y pañuelo dispara con el brazo estirado hacia delante, y el humo sale del cañón;
    la otra pistola al cinto."""
    r = Retrato(hexc(OJOS["hostigador"])); r.fuerte += ("pistola",)
    jinete_base(r, NEGRO, gesto="entornado")
    r.forma([(2, 76), (3, 56), (36, 56), (38, 76)], AMAR, "jubon", suave=False, textura=acuchillado)
    r.forma([(24, 64), (30, 62), (31, 66), (25, 68)], (90, 70, 50), "pistola2", suave=False)
    panuelo(r, 20, 31, NEGRO, ancho=8)
    sombrero(r, 20, 22, 14, 7, 8, (70, 54, 40), inclina=2, banda=ROJO, curva=1)
    caballo(r, (34, 22, 16), (140, 96, 64), nervioso=True)
    # la pistola alzada junto a la cara, por el lado libre: el disparo al aire, con el fogonazo y el humo que sube
    brazo(r, (10, 50), (2, 40), (8, 20), NEGRO, "brazo", ancho=6); mangas_rayadas(r, (10, 50), (2, 40), 2, color=AMAR)
    r.forma([(7, 21), (10, 20), (11, 24), (8, 25)], (100, 72, 48), "pistola_culata", suave=False)
    r.trazo([(8, 18), (8, 8)], 2, (160, 162, 170), "pistola")
    mano(r, (8, 20), (2, 40), PIEL, "mano", guante=True)
    r.pon(8, 7, (255, 226, 120), "_fogonazo"); r.pon(8, 6, (255, 200, 90), "_fogonazo")
    for (x, y) in ((7, 4), (9, 3), (8, 1), (10, 0)): r.pon(x, y, (190, 186, 180), "_humo")
    return r

def catafracto():
    """Coracero (15 de vida y carga: pesado): el caballo bardado en oro (la testera de metal con remaches y la crinera en
    láminas) y el jinete con coraza dorada y borgoñota cerrada (la cara tapada por el barbote)."""
    r = Retrato(hexc(OJOS["catafracto"]))
    r.forma([(0, 76), (1, 56), (8, 46), (22, 44), (34, 48), (38, 76)], ORO, "coraza", suave=False)
    for y in range(48, 76): r.pon(18, y, mezcla(ORO, (255, 255, 255), 0.3), "_arista")
    for i, y in enumerate((44, 48)):
        r.forma([(1, y + 8), (3, y + 1), (12, y - 1), (18, y + 2), (16, y + 7), (5, y + 9)], mezcla(ORO, (0, 0, 0), 0.1 * i), "hombrera%d" % i, suave=False)
    # la borgoñota cerrada
    r.forma([(10, 42), (9, 24), (13, 15), (20, 12), (27, 15), (31, 24), (30, 42), (20, 44)], ORO, "borgonota", suave=False)
    r.forma([(10, 28), (30, 28), (30, 31), (10, 31)], (30, 22, 12), "ranura", suave=False)
    r.ojos([(14, 29), (21, 29)], 2, gesto=False)
    r.forma([(11, 33), (29, 33), (29, 42), (20, 45), (11, 42)], mezcla(ORO, (0, 0, 0), 0.12), "barbote", suave=False)
    for (x, y) in ((15, 37), (20, 37), (25, 37)): r.pon(x, y, (30, 22, 12), "_respiradero")
    r.forma([(16, 13), (20, 4), (24, 13)], ROJO, "cimera", suave=False)
    caballo(r, (86, 66, 30), (232, 198, 104), correas=(130, 40, 36), bardado=True)
    return r

def eco():
    """Espíritu contratado (magia): la fórmula de los Ecos del usuario (mortaja alta y pálida, capucha en ojiva, vacío por
    cara, algo al cuello). Lo de la Compañía: en el vacío brilla la firma del contrato que no puede romper, y al cuello
    cuelga el contrato enrollado con su sello de lacre, de una cadena de oro."""
    r = Retrato(hexc(OJOS["eco"])); r.fuerte += ("vacio",)
    LUZ = (204, 196, 170); PLIEGUE = (166, 158, 132); CLARO = (226, 220, 196); VACIO = (30, 24, 18)
    r.forma([(5, 76), (8, 64), (14, 54), (21, 48), (30, 47), (39, 48), (46, 54), (52, 64), (55, 76)], LUZ, "mortaja", suave=False,
            textura=lambda x, y, k, c: PLIEGUE if (x in (16, 23, 37, 44) and y > 54) or (x in (11, 49) and y > 64) else None)
    r.forma([(17, 48), (17, 32), (19, 22), (24, 14), (30, 10), (36, 14), (41, 22), (43, 32), (43, 48), (30, 50)], CLARO, "capucha")
    r.forma([(24, 22), (30, 18), (36, 22), (37, 32), (35, 40), (25, 40), (23, 32)], VACIO, "vacio", suave=False)
    r.ojos([(27, 27), (32, 27)], 2, gesto=False)
    # la firma, una rúbrica de oro que brilla en el vacío
    for (x, y) in ((25, 34), (26, 33), (27, 34), (28, 35), (29, 34), (30, 33), (31, 34), (32, 35), (33, 34), (34, 33), (32, 36), (29, 36)): r.pon(x, y, (240, 200, 100), "_firma")
    # la cadena de oro y el contrato enrollado con el lacre
    for i in range(11):
        x = 20 + i * 2; y = 49 + round(4 * (1 - ((i - 5) / 5.0) ** 2))
        r.pon(x, y, ORO if i % 2 else ORO_O, "_cadena")
    r.forma([(26, 54), (34, 54), (34, 60), (26, 60)], (232, 222, 190), "contrato", suave=False)
    r.trazo([(26, 55), (34, 55)], 1, (190, 176, 140), "_rollo")
    r.bola(30, 60, 2, 2, (170, 40, 36), "lacre", grano=0)
    motas(r, [(8, 58), (51, 56), (4, 68), (56, 66), (12, 48), (47, 44)], (250, 236, 190))
    return r

TROPAS = [("guerrero", "Alabardero", guerrero), ("cazador", "Ballestero", cazador), ("arcanista", "Hechicero", arcanista),
          ("paladin", "Escudero Oro", paladin), ("picaro", "Cuchillo", picaro), ("mercenario", "Mercenario", mercenario),
          ("cobrador", "Cobrador", cobrador), ("barbero", "Barbero", barbero), ("lider", "Capitan", lider), ("piquero", "Piquero", piquero),
          ("jinete", "Lanza", jinete), ("hostigador", "Pistolero", hostigador), ("catafracto", "Coracero", catafracto), ("eco", "Eco", eco)]
NO_TOCAR = set()
# el ejército mercenario más grande del continente: gente de todas partes, cada tropa con su tono de piel
TONO_TROPA = {"guerrero": "tostado", "cazador": "claro", "arcanista": "oliva", "paladin": "rosado", "picaro": "oliva", "mercenario": "oscuro",
              "cobrador": "moreno", "barbero": "claro", "lider": "rosado", "piquero": "tostado", "jinete": "oliva", "hostigador": "claro",
              "catafracto": "tostado", "eco": "tostado"}

if __name__ == "__main__":
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave in NO_TOCAR and "--forzar" not in sys.argv: print("salto %s: no se regenera" % clave); continue
        ESCALA[0] = 1.0
        PIEL = TONOS[TONO_TROPA.get(clave, "tostado")]; DR.poner_tono(TONO_TROPA.get(clave, "tostado"))
        r = f()
        ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        lista.append((nombre, DR.guardar_piel(r, ruta, hexc(OJOS[clave]), PIEL)))
    if lista: hoja(lista, os.path.join(SP, "compania_a_mano.png"), E=5 if solo else 4)
    print("ok", len(lista))
