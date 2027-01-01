"""Academia Arcana de Dolbred, a mano. Mismo método que Okran y Nikaalia, con lo aprendido de los retratos del usuario:
- cada tropa con su cuerpo; torsos con esquinas (sin forma de huevo);
- las manos agarran: cada puño centrado en el mango, que asoma por encima y por debajo;
- jerarquía de color (piel, tela, metal, arma), valores oscuros y la luz solo donde importa;
- caras ambiguas (sin barba ni labios pintados) salvo donde la identidad lo pide (el Archimago lleva su barba blanca);
- el aspecto dice las estadísticas: mucha vida y defensa = pesada; mucho movimiento = ágil; a distancia = dinámica;
  magia = mística.
Uso: python dolbred_retratos.py [clave ...]   (escribe en assets/fractura/retratos/academia-arcana-de-dolbred/; hoja en hojas/)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, spline, W, H
from nikaalia_retratos import cara, nariz, boca, cejas, cuello, volumen, sombrero, resplandor
from nikaalia_v2 import brazo, mano
from okran_retratos import torso_recto

SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos")
CARPETA = "academia-arcana-de-dolbred"
VIOLETA = "#b98cff"
OJOS = {"guerrero": VIOLETA, "cazador": VIOLETA, "arcanista": VIOLETA, "piquero": VIOLETA, "picaro": VIOLETA, "lider": VIOLETA,
        "archimago": VIOLETA, "paladin": VIOLETA, "golem": VIOLETA, "alquimista": "#b8f08a", "volador": "#8fe8ff", "jinete_alado": VIOLETA,
        "eco": "#e2d6ff"}

PIEL = (186, 150, 124); PIEL_OSC = (150, 112, 88); PELO = (62, 52, 50); CANA = (186, 182, 176)
# tonos de piel humanos (antes de que guardar() los apague): cada tropa lleva el suyo, para que no salgan todas iguales.
# El lore no fija el color de piel de Dolbred ni de la Compañía; en las facciones donde sí lo fija (el gris de Nikaalia, el
# tostado de Okran) se respeta.
TONOS = {"claro": (255, 222, 200), "rosado": (250, 206, 180), "oliva": (236, 196, 150), "tostado": (214, 166, 120),
         "moreno": (176, 126, 90), "oscuro": (130, 90, 64)}
# guardar() apaga y oscurece (≈ 0,78 × (0,7·color + 0,3·gris)): estos valores quedan, en el PNG, de (192,174,162) el claro a
# (94,71,57) el oscuro. La mayoría claros y medios; uno o dos oscuros por facción.
TONO_TROPA = {"guerrero": "rosado", "arcanista": "oliva", "piquero": "tostado", "picaro": "claro", "lider": "moreno",
              "paladin": "oliva", "golem": "oliva", "alquimista": "claro", "volador": "oliva", "jinete_alado": "rosado", "eco": "oliva"}

def poner_tono(nombre):
    """cambia la piel de las tropas que se dibujen a continuación (PIEL y su versión en sombra)"""
    global PIEL, PIEL_OSC
    PIEL = TONOS[nombre]; PIEL_OSC = mezcla(PIEL, (40, 24, 20), 0.22)
TOGA = (96, 80, 156); TOGA_OSC = (64, 56, 116); ACERO = (150, 156, 182); LATON = (204, 168, 92); MADERA = (118, 86, 56)
RUNA = (214, 170, 255)

def guardar_piel(r, ruta, ojo, piel=None, f=1.28):
    """guarda el retrato y aclara solo la piel (cara, cuello, manos, nariz, boca y sombras de la cara), para que caiga en la
    gama de las caras de Brurland del usuario: la luz de la cara de un tono claro en ≈ (153,137,109), no en el plano de
    sombra. Los ojos no se tocan."""
    from PIL import Image
    piel = piel or PIEL
    guardar(r, ruta, ojo)
    im = Image.open(ruta).convert("RGBA"); p = im.load()
    gama = [mezcla(piel, (18, 14, 22), t / 20.0) for t in range(17)] + [mezcla(piel, (40, 24, 20), t / 20.0) for t in range(17)] + \
           [mezcla(piel, (255, 248, 236), t / 20.0) for t in range(6)] + [mezcla(piel, (20, 10, 14), t / 20.0) for t in range(17)]
    es_piel = lambda c: min(sum(abs(c[i] - g[i]) for i in range(3)) for g in gama) < 26
    for (x, y), (c, pz) in r.px.items():
        if not (0 <= x < W and 0 <= y < H) or c == ojo: continue
        if pz in ("cara", "cuello", "_vol", "_rasgo", "_arruga") or (pz.startswith("mano") or pz.startswith("guante")) and es_piel(c):
            if pz.startswith("mano") or pz.startswith("guante") or pz in ("cara", "cuello", "_vol") or es_piel(c):
                q = p[x, y]
                if q[3] and q[:3] != ojo: p[x, y] = tuple(min(255, int(v * f)) for v in q[:3]) + (255,)
    im.save(ruta)
    return im

def cara_neutra(r, cx, top, piel=None, ojo_y=None, ancho=7, sombra_y=None, abre=0, gesto=True):
    """cara sin marcar el sexo: mandíbula intermedia, cejas medias, boca corta de piel más oscura. abre: separa los ojos
    (y las cejas) ese número de píxeles a cada lado. gesto: True (enfado), False (sereno) o el nombre de un estilo de ojos
    de Retrato.ojos (cansado, astuto, abierto...) según la personalidad de la tropa"""
    piel = piel or PIEL
    pts = [(cx - ancho + 1, top), (cx + ancho - 1, top), (cx + ancho, top + 8), (cx + ancho - 1, top + 15), (cx + 3, top + 20),
           (cx - 3, top + 20), (cx - ancho + 1, top + 15), (cx - ancho, top + 8)]
    cp = cara(r, pts, piel, sombra_y=sombra_y)
    oy = ojo_y or top + 9
    volumen(r, cp, piel, oy + 5, (cx - 4, cx + 3))
    e = abre
    r.ojos([(cx - 4 - e, oy), (cx + 2 + e, oy)], 2, gesto=bool(gesto), estilo=gesto if isinstance(gesto, str) else None)
    cejas(r, [(cx - 5 - e, oy - 2), (cx - 4 - e, oy - 2), (cx - 3 - e, oy - 2), (cx + 2 + e, oy - 2), (cx + 3 + e, oy - 2), (cx + 4 + e, oy - 2)], mezcla(piel, (30, 20, 24), 0.55))
    nariz(r, cx - 1, oy + 1, oy + 5, piel)
    boca(r, [(cx - 2, oy + 9), (cx - 1, oy + 9), (cx, oy + 9), (cx + 1, oy + 9)], piel, 0.5)
    return cp

def en(A, B, y):
    """el punto de la recta A-B a la altura y"""
    return (A[0] + (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]), y)

def motas(r, pts, col, pieza="_mota"):
    """motas de luz que flotan (lo místico)"""
    for (x, y) in pts: r.pon(x, y, col, pieza)

# ---------------- las tropas ----------------
def guerrero():
    """Guardián del Colegio (12 de vida, 2 de defensa: firme): media armadura sobre la toga, hombrera de láminas, un capacete
    con carrilleras que tapan los lados de la cara y la alabarda con runas de pie, agarrada a la altura del pecho."""
    r = Retrato(hexc(OJOS["guerrero"])); r.fuerte += ("alabarda",)
    torso_recto(r, 30, 46, 18, TOGA, "torso", caida=4, cuello=5)
    # el peto: placa con su arista central, el borde de latón y remaches
    peto = r.forma([(18, 76), (17, 56), (21, 51), (30, 50), (39, 51), (43, 56), (42, 76)], ACERO, "peto", suave=False)
    for y in range(52, 76): r.pon(30, y, mezcla(ACERO, (255, 255, 255), 0.35), "_arista")
    for (x, y) in ((19, 56), (41, 56), (20, 66), (40, 66)): r.pon(x, y, LATON, "_remache")
    r.trazo([(18, 74), (30, 75), (42, 74)], 1, LATON, "_borde_peto")
    # la hombrera izquierda en láminas
    for i, y in enumerate((47, 51, 55)):
        r.forma([(9, y + 4), (11, y), (19, y - 1), (23, y + 2), (21, y + 5), (11, y + 6)], mezcla(ACERO, (0, 0, 0), 0.08 * i), "hombrera%d" % i, suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, gesto="sereno")
    # el capacete con carrilleras (tapan las mejillas: la cara queda en una franja central)
    r.forma([(21, 26), (21, 18), (25, 13), (30, 12), (35, 13), (39, 18), (39, 26), (36, 22), (24, 22)], ACERO, "capacete", suave=False)
    r.trazo([(21, 22), (39, 22)], 1, LATON, "_borde_capacete")
    for lado in (-1, 1):
        r.forma([(30 + lado * 9, 24), (30 + lado * 5, 24), (30 + lado * 5, 36), (30 + lado * 7, 40), (30 + lado * 9, 36)], mezcla(ACERO, (0, 0, 0), 0.15), "carrillera%d" % lado, suave=False)
    r.trazo([(30, 12), (30, 8)], 2, (120, 90, 190), "_cimera")
    # la babera: placa que sube del cuello hasta la nariz; solo se ven los ojos entre ella y el capacete
    r.forma([(21, 46), (21, 34), (24, 33), (30, 34), (36, 33), (39, 34), (39, 46), (30, 48)], mezcla(ACERO, (0, 0, 0), 0.06), "babera", suave=False)
    r.trazo([(21, 34), (30, 35), (39, 34)], 1, LATON, "_borde_babera")
    for y in (38, 41, 44): r.pon(30, y, mezcla(ACERO, (255, 255, 255), 0.3), "_arista_babera")
    for (x, y) in ((24, 39), (36, 39)): r.pon(x, y, (30, 26, 36), "_respiradero")
    # la alabarda: asta de pie a la derecha; arriba la punta, la hoja hacia fuera con runas y el gancho hacia dentro
    A, B = (49.0, 76.0), (49.0, 4.0)
    r.trazo([A, B], 3, MADERA, "alabarda_asta")
    r.forma([(48, 8), (49, 0), (50, 8)], ACERO, "alabarda_punta", suave=False)
    r.forma([(50, 10), (55, 8), (58, 13), (58, 20), (55, 23), (50, 20)], ACERO, "alabarda_hoja", suave=False)
    for (x, y) in ((54, 13), (55, 16), (54, 19)): r.pon(x, y, RUNA, "_runa")
    r.forma([(48, 12), (44, 11), (45, 14), (48, 15)], ACERO, "alabarda_gancho", suave=False)
    brazo(r, (12, 53), (9, 68), (12, 84), TOGA, "brazo_i", ancho=7)
    brazo(r, (47, 53), (55, 64), (49, 58), TOGA, "brazo_d", ancho=7)
    mano(r, (49, 56), (55, 64), PIEL, "mano_d", guante=True)
    return r

def cazador():
    """Cartógrafo de campo (a distancia y rápido: dinámico): delgado, de frente, con la ballesta ligera grande cruzada en
    diagonal y lista, apuntando arriba a la izquierda: la mano de delante sostiene la caja por debajo, la de atrás agarra la
    empuñadura junto a la cadera; la pala de acero abierta delante, la cuerda montada y el virote puesto. Abrigo azul
    pizarra con correas y bolsas de cuero, sombrero de ala, pañuelo en la boca y el tubo de mapas a la espalda, asomando por el hombro."""
    r = Retrato(hexc(OJOS["cazador"])); r.fuerte += ("ballesta_caja", "ballesta_pala", "tubo")
    CUERO_C = (84, 90, 122); CUERO_O = (56, 58, 84); SOMB = (90, 70, 52); PANUELO = (172, 98, 58); TUBO = (196, 158, 104)
    # el tubo de mapas a la espalda: asoma por encima del hombro derecho, con su tapa de latón
    r.trazo([(41, 28), (48, 50)], 4, TUBO, "tubo")
    for t in (0.35, 0.7): r.trazo([(41 + 7 * t - 2, 28 + 22 * t + 1), (41 + 7 * t + 2, 28 + 22 * t - 1)], 1, LATON, "_tubo_aro%d" % int(t * 10))
    r.forma([(38, 28), (41, 24), (45, 26), (43, 30)], LATON, "tubo_tapa", suave=False)
    # el cuerpo delgado: abrigo de cuero con las solapas, el cinto con bolsas y la correa del tubo
    torso_recto(r, 30, 47, 15, CUERO_C, "torso", caida=4, cuello=4)
    for lado in (-1, 1): r.forma([(30 + lado * 2, 48), (30 + lado * 8, 50), (30 + lado * 6, 76), (30 + lado * 2, 76)], CUERO_O, "solapa%d" % lado, suave=False)
    r.trazo([(18, 50), (42, 76)], 2, (70, 50, 36), "_correa_tubo")
    r.trazo([(15, 66), (45, 66)], 2, (60, 44, 32), "_cinto")
    for x in (18, 42): r.forma([(x - 2, 66), (x + 2, 66), (x + 2, 71), (x - 2, 71)], CUERO_O, "_bolsa%d" % x, suave=False)
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 23, ancho=7, gesto="entornado")
    r.forma([(23, 35), (37, 35), (38, 40), (33, 45), (27, 45), (22, 40)], PANUELO, "panuelo", suave=False)
    sombrero(r, 30, 25, 16, 8, 9, SOMB, inclina=-2, banda=(176, 136, 72), curva=1)
    # la ballesta en diagonal: la culata junto a la cadera derecha, la punta arriba a la izquierda
    CULATA, PUNTA = (42, 68), (11, 39)
    r.trazo([CULATA, PUNTA], 3, (168, 120, 70), "ballesta_caja")
    r.trazo([(20, 31), (11, 38), (5, 48)], 2, (170, 176, 190), "ballesta_pala")
    NUEZ = (29, 56)
    r.linea((20, 31), NUEZ, (226, 220, 206), "_cuerda"); r.linea((5, 48), NUEZ, (226, 220, 206), "_cuerda")
    r.trazo([NUEZ, (9, 37)], 1, (210, 210, 216), "_virote"); r.pon(8, 36, (240, 240, 244), "_virote")
    r.forma([(27, 54), (31, 53), (32, 57), (28, 58)], LATON, "_nuez", suave=False)
    # la mano de delante bajo la caja; la de atrás en la empuñadura, junto a la cadera
    brazo(r, (16, 53), (11, 61), (19, 49), CUERO_C, "brazo_i", ancho=6)
    mano(r, (19, 48), (11, 61), PIEL, "mano_i", guante=True)
    brazo(r, (44, 53), (48, 64), (38, 64), CUERO_C, "brazo_d", ancho=6)
    mano(r, (38, 64), (48, 64), PIEL, "mano_d", guante=True)
    return r

def arcanista():
    """Adepto (magia: místico): túnica con capucha puntiaguda; la cara en sombra, iluminada por abajo por el orbe de su
    Colegio, que flota entre las dos manos. Motas de luz alrededor."""
    r = Retrato(hexc(OJOS["arcanista"]))
    TUN = (88, 74, 150); ORBE = (200, 160, 255)
    torso_recto(r, 30, 47, 15, TUN, "torso", caida=5, cuello=4)
    # la cara entera en la sombra de la capucha: solo los ojos y, abajo, el reflejo del orbe en la barbilla
    SOMBRA_C = (30, 26, 40)
    r.forma([(24, 24), (36, 24), (37, 32), (35, 39), (31, 43), (29, 43), (25, 39), (23, 32)], SOMBRA_C, "cara", suave=False)
    r.ojos([(26, 32), (32, 32)], 2, estilo="abierto")
    for (x, y) in ((28, 42), (29, 42), (30, 42), (31, 42), (27, 41), (32, 41)): r.pon(x, y, (92, 70, 130), "_reflejo")
    # la capucha puntiaguda, con el borde de latón alrededor de la cara
    r.forma([(15, 50), (17, 34), (21, 22), (26, 12), (31, 2), (34, 10), (39, 22), (43, 34), (45, 50), (38, 46), (37, 30), (33, 22), (27, 22), (23, 30), (22, 46)],
            TUN, "capucha", suave=False)
    for (x, y) in ((23, 30), (24, 26), (26, 23), (29, 22), (32, 22), (35, 24), (36, 28), (37, 32)): r.pon(x, y, LATON, "_ribete")
    # el orbe flota entre las manos; tiñe de violeta la cara y las manos
    r.bola(30, 60, 6, 6, ORBE, "orbe", grano=0)
    for (x, y) in ((27, 57), (28, 57), (27, 58)): r.pon(x, y, (252, 246, 255), "orbe")
    brazo(r, (16, 53), (12, 68), (23, 64), TUN, "brazo_i", ancho=7)
    brazo(r, (44, 53), (48, 68), (37, 64), TUN, "brazo_d", ancho=7)
    mano(r, (23.5, 63), (12, 68), PIEL_OSC, "mano_i")
    mano(r, (36.5, 63), (48, 68), PIEL_OSC, "mano_d")
    resplandor(r, 30, 60, 16, (180, 130, 255), 0.45, salvo=("orbe",))
    motas(r, [(22, 54), (39, 52), (19, 60), (42, 58), (26, 50), (35, 69)], (214, 186, 255))
    return r

def piquero():
    """Lancero del Colegio (11 de vida, 2 de defensa: firme): túnica violeta sobre la cota, almófar de malla que cubre la
    cabeza (la cara queda en un óvalo), y la lanza de runas de pie, agarrada alta."""
    r = Retrato(hexc(OJOS["piquero"])); r.fuerte += ("lanza",)
    MALLA = (132, 136, 152)
    malla = lambda x, y, k, c: mezcla(c, (40, 40, 52), 0.4) if (x + (y % 2)) % 2 == 0 else None
    torso_recto(r, 30, 46, 17, MALLA, "torso", caida=4, cuello=5)
    # la sobreveste violeta con el emblema de la torre
    r.forma([(18, 76), (19, 54), (24, 50), (36, 50), (41, 54), (42, 76)], TOGA, "sobreveste", suave=False)
    r.forma([(28, 58), (32, 58), (32, 66), (28, 66)], LATON, "_torre", suave=False)
    for x in (28, 30, 32): r.pon(x, 57, LATON, "_torre")
    r.trazo([(17, 62), (43, 62)], 2, (90, 66, 44), "_cinto")
    # el almófar: la malla cubre la cabeza y el cuello
    r.forma([(19, 48), (19, 26), (22, 17), (30, 13), (38, 17), (41, 26), (41, 48), (30, 46)], MALLA, "almofar", suave=False, textura=malla)
    cara_neutra(r, 30, 22, ancho=6, gesto="alerta")
    # el borde del almófar alrededor de la cara
    for (x, y) in ((23, 24), (23, 30), (24, 36), (26, 40), (30, 42), (34, 40), (36, 36), (37, 30), (37, 24), (30, 21), (26, 22), (34, 22)): r.pon(x, y, mezcla(MALLA, (0, 0, 0), 0.4), "_borde_almofar")
    # el velo de malla sube hasta la nariz: solo quedan los ojos
    r.forma([(22, 46), (22, 34), (30, 33), (38, 34), (38, 46), (30, 47)], MALLA, "velo", suave=False, textura=malla)
    r.trazo([(22, 34), (30, 33), (38, 34)], 1, mezcla(MALLA, (255, 255, 255), 0.25), "_borde_velo")
    # la lanza de runas a la derecha, agarrada alta
    r.trazo([(50, 76), (50, 10)], 3, MADERA, "lanza")
    r.forma([(48, 12), (50, 1), (52, 12), (50, 15)], ACERO, "lanza_hoja", suave=False)
    for y in (5, 8, 11): r.pon(50, y, RUNA, "_runa")
    brazo(r, (13, 52), (10, 68), (13, 84), MALLA, "brazo_i", ancho=7)
    brazo(r, (46, 52), (56, 58), (50, 46), MALLA, "brazo_d", ancho=7)
    mano(r, (50, 44), (56, 58), PIEL, "mano_d", guante=True)
    return r

def picaro():
    """Ilusionista (movimiento 4: ágil): delgado e inclinado hacia delante, la máscara lisa de porcelana bajo la capucha y la
    capa que cambia de color ondeando hacia atrás. Una mano alzada hace bailar una chispa de ilusión."""
    r = Retrato(hexc(OJOS["picaro"]))
    def iris(x, y, k, c):
        # la capa cambia de color: de violeta (junto al cuerpo) a turquesa y a magenta en las puntas que ondean
        t = max(0.0, min(1.0, (x - 10) / 48.0))
        base = mezcla((116, 78, 184), (60, 150, 160), t * 2) if t < 0.5 else mezcla((60, 150, 160), (176, 72, 150), (t - 0.5) * 2)
        return mezcla(base, (20, 16, 30), 0.14 * k)
    # la capa ondea hacia atrás (a la derecha): picos sueltos
    r.forma([(10, 76), (11, 56), (17, 48), (30, 46), (42, 47), (52, 52), (59, 60), (56, 64), (59, 70), (54, 72), (57, 76)], (116, 78, 184), "capa", suave=False, textura=iris)
    # el cuerpo, estrecho y ladeado
    r.forma([(16, 76), (16, 58), (20, 51), (28, 48), (36, 50), (40, 58), (40, 76)], (52, 46, 70), "torso", suave=False)
    r.forma([(14, 46), (16, 30), (21, 19), (30, 14), (39, 19), (43, 30), (44, 46), (38, 40), (37, 28), (30, 22), (23, 28), (22, 40)], (52, 46, 70), "capucha", suave=False)
    # la máscara lisa: sin boca, dos aberturas para los ojos y una lágrima violeta pintada
    MASC = (228, 224, 218)
    r.forma([(24, 25), (30, 23), (36, 25), (37, 33), (34, 40), (30, 42), (26, 40), (23, 33)], MASC, "mascara")
    for (x, y) in ((25, 30), (26, 30), (27, 30), (32, 30), (33, 30), (34, 30)): r.pon(x, y, (26, 22, 32), "_hueco")
    r.ojos([(25, 30), (32, 30)], 2, gesto=False)
    for y in (32, 33, 34): r.pon(33, y, (150, 100, 220), "_lagrima")
    # el brazo alzado y la chispa de ilusión sobre la mano
    brazo(r, (18, 52), (14, 66), (18, 80), (52, 46, 70), "brazo_i", ancho=5)
    brazo(r, (38, 52), (48, 56), (45, 46), (52, 46, 70), "brazo_d", ancho=5)
    mano(r, (45, 44), (48, 56), (200, 190, 200), "mano_d", guante=True)
    motas(r, [(45, 38), (47, 36), (43, 35), (46, 33), (44, 40)], (180, 240, 230))
    r.pon(45, 36, (250, 250, 255), "_chispa")
    return r

def lider():
    """Rector de la Academia (18 de vida: pesado y solemne): toga de gala ancha con la estola de latón y la cadena del cargo;
    el birrete blando ceñido por la corona mural de las siete torres y la borla; el cetro con la torre en la mano. Cara mayor, sin marcar el sexo."""
    r = Retrato(hexc(OJOS["lider"])); r.fuerte += ("cetro",)
    INDIGO = (70, 60, 140)
    MUCETA = (58, 50, 112)
    # los hombros caen del cuello en pendiente, anchos y plantados
    r.forma([(3, 76), (4, 62), (9, 55), (20, 49), (40, 49), (51, 55), (56, 62), (57, 76)], INDIGO, "torso", suave=False)
    for lado in (-1, 1):   # la estola, dos bandas de latón que bajan de los hombros
        r.forma([(30 + lado * 6, 46), (30 + lado * 10, 47), (30 + lado * 9, 76), (30 + lado * 5, 76)], LATON, "estola%d" % lado, suave=False,
                textura=lambda x, y, k, c: mezcla(c, (120, 90, 40), 0.4) if y % 5 == 0 else None)
    # los brazos: arrancan bajo la muceta (que los tapa arriba) y bajan por los costados hasta la cintura
    brazo(r, (50, 56), (57, 67), (47, 68), INDIGO, "brazo_d", ancho=8)
    brazo(r, (10, 56), (3, 68), (14, 71), INDIGO, "brazo_i", ancho=8)
    # la muceta de gala sobre los hombros, con el ribete de latón: dibuja la caída de los hombros
    r.forma([(7, 63), (9, 56), (20, 49), (40, 49), (51, 56), (53, 63), (42, 62), (30, 60), (18, 62)], MUCETA, "muceta", suave=False)
    r.trazo([(7, 63), (18, 62), (30, 60), (42, 62), (53, 63)], 1, LATON, "_ribete_muceta")
    for i in range(9):   # la cadena del cargo y su medalla
        x = 22 + i * 2; y = 50 + round(5 * (1 - ((i - 4) / 4.0) ** 2))
        r.pon(x, y, (230, 196, 110), "_cadena")
    r.bola(30, 57, 2, 2, (230, 196, 110), "medalla", grano=0); r.pon(30, 57, (150, 100, 220), "medalla")
    cuello(r, 30, 40, 47, 4, PIEL)
    cp = cara_neutra(r, 30, 22, ancho=7, gesto="sereno")
    # el cuello alto de gala sube hasta la nariz, con el ribete de latón
    r.forma([(20, 48), (21, 34), (25, 33), (30, 34), (35, 33), (39, 34), (40, 48), (30, 50)], (58, 50, 112), "cuello_alto", suave=False,
            textura=lambda x, y, k, c: mezcla(c, (30, 24, 60), 0.35) if x in (25, 30, 35) and y > 36 else None)
    r.trazo([(21, 34), (25, 33), (30, 34), (35, 33), (39, 34)], 1, LATON, "_ribete_cuello")
    for lado in (-1, 1):   # el pelo cano a los lados, bajo el birrete
        for y in range(23, 28): r.pon(30 + lado * 7, y, CANA, "pelo%d" % lado)
    # el birrete blando, que asienta en la cabeza, ceñido por una corona mural de latón con las siete torres (las del
    # centro más altas, las de los lados más bajas, siguiendo la curva de la cabeza) y la borla que cae a un lado
    r.forma([(21, 25), (20, 18), (23, 12), (30, 10), (37, 12), (40, 18), (39, 25), (30, 23)], MUCETA, "birrete", suave=False)
    r.trazo([(30, 10), (24, 13), (21, 18)], 1, mezcla(MUCETA, (255, 255, 255), 0.2), "_luz_birrete")
    banda = lambda x: 21 + round(1.5 * (1 - ((x - 30) / 10.0) ** 2))
    for x in range(20, 41): r.pon(x, banda(x), LATON, "corona"); r.pon(x, banda(x) - 1, mezcla(LATON, (255, 255, 255), 0.2), "corona")
    for k, x in enumerate((21, 24, 27, 30, 33, 36, 39)):
        alto = 4 - abs(k - 3) // 2
        base = banda(x) - 2
        for y in range(base - alto + 1, base + 1):
            r.pon(x, y, LATON, "torre%d" % k); r.pon(x + 1, y, mezcla(LATON, (0, 0, 0), 0.25), "torre%d" % k)
        r.pon(x, base - alto, LATON, "torre%d" % k)
    r.trazo([(30, 10), (37, 11), (41, 16), (42, 24)], 1, LATON, "_borla"); r.pon(42, 25, (230, 196, 110), "_borla"); r.pon(42, 26, (230, 196, 110), "_borla")
    # el cetro de pie en la mano derecha, rematado por una torre
    r.trazo([(46, 76), (46, 40)], 2, (180, 150, 86), "cetro")
    r.forma([(44, 40), (44, 35), (48, 35), (48, 40)], LATON, "cetro_torre", suave=False)
    for x in (44, 46, 48): r.pon(x, 34, LATON, "cetro_torre")
    r.pon(46, 37, (150, 100, 220), "_ventana")
    mano(r, (46, 67), (57, 67), PIEL, "mano_d")
    # la izquierda sostiene el libro de la Academia contra la cadera
    r.forma([(15, 64), (25, 64), (25, 76), (15, 76)], (110, 40, 60), "libro", suave=False)
    r.trazo([(15, 64), (15, 76)], 1, LATON, "_lomo"); r.pon(20, 69, LATON, "_cierre")
    mano(r, (15, 71), (3, 68), PIEL, "mano_i")
    return r

def archimago():
    """Archimago (magia mayor: místico): sombrero de ala ancha y copa puntiaguda doblada, barba blanca larga, la túnica y el
    báculo con un cristal que brilla y suelta motas."""
    r = Retrato(hexc(OJOS["archimago"])); r.fuerte += ("baculo",)
    TUN = (76, 64, 136); SOMB = (88, 70, 150); CRISTAL = (200, 160, 255)
    torso_recto(r, 30, 46, 17, TUN, "torso", caida=5, cuello=5)
    r.trazo([(30, 48), (30, 76)], 1, LATON, "_ribete")
    cuello(r, 30, 40, 48, 4, PIEL)
    cara_neutra(r, 30, 22, ancho=7, sombra_y=29)
    # la barba blanca, larga, y el bigote
    r.forma([(23, 35), (26, 38), (34, 38), (37, 35), (37, 44), (34, 54), (30, 60), (26, 54), (23, 44)], (220, 216, 210), "barba",
            textura=lambda x, y, k, c: mezcla(c, (120, 116, 120), 0.35) if x % 3 == 0 and y > 40 else None)
    r.forma([(25, 34), (30, 33), (35, 34), (34, 37), (30, 36), (26, 37)], (232, 228, 222), "bigote", suave=False)
    # el sombrero: ala ancha y la copa puntiaguda que se dobla a la derecha
    r.forma([(10, 25), (16, 21), (30, 19), (44, 21), (50, 25), (40, 27), (30, 26), (20, 27)], SOMB, "ala", suave=False)
    r.forma([(21, 22), (24, 12), (29, 4), (36, 1), (42, 4), (37, 6), (34, 12), (38, 22)], SOMB, "copa", suave=False)
    r.trazo([(22, 20), (38, 20)], 2, LATON, "_banda")
    # el báculo con el cristal
    r.trazo([(50, 76), (50, 14)], 3, MADERA, "baculo")
    r.forma([(48, 14), (50, 2), (53, 8), (52, 14)], CRISTAL, "cristal", suave=False)
    r.pon(50, 6, (250, 240, 255), "cristal"); r.pon(50, 7, (236, 220, 255), "cristal")
    resplandor(r, 50, 8, 12, (170, 120, 255), 0.35, salvo=("cristal",))
    motas(r, [(45, 6), (55, 12), (46, 16), (56, 3), (44, 12)], (214, 186, 255))
    brazo(r, (13, 53), (9, 68), (12, 84), TUN, "brazo_i", ancho=7)
    brazo(r, (46, 53), (55, 62), (50, 52), TUN, "brazo_d", ancho=7)
    mano(r, (50, 50), (55, 62), PIEL, "mano_d")
    return r

def paladin():
    """Armadura animada (16 de vida, 4 de defensa: muy pesada): una armadura vacía, enorme, con las hombreras anchas; las dos
    manoplas apoyadas en el pomo de un mandoble clavado delante. Por la ranura del yelmo y las runas del peto sale luz violeta;
    por el hueco del cuello se ve que dentro no hay nadie."""
    r = Retrato(hexc(OJOS["paladin"])); r.fuerte += ("mandoble",)
    PLACA = (128, 132, 156); PLACA_O = (92, 94, 116); NADA = (18, 14, 26)
    # el cuerpo: ancho y plantado, más ancho que el marco por abajo
    r.forma([(2, 76), (3, 58), (8, 50), (18, 46), (30, 46), (42, 46), (52, 50), (57, 58), (58, 76)], PLACA, "coraza", suave=False)
    for y in range(50, 76): r.pon(30, y, mezcla(PLACA, (255, 255, 255), 0.3), "_arista")
    for (x, y) in ((24, 56), (30, 54), (36, 56), (30, 60)): r.pon(x, y, RUNA, "_runa")         # runas del peto
    r.trazo([(10, 66), (30, 70), (50, 66)], 1, PLACA_O, "_faja")
    # las hombreras, grandes y en láminas
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        for i, y in enumerate((44, 48, 52)):
            r.forma([(X(12), y + 6), (X(14), y), (X(24), y - 2), (X(30), y + 2), (X(29), y + 7), (X(16), y + 8)], mezcla(PLACA, (0, 0, 0), 0.1 * i), "hombrera%d%d" % (lado, i), suave=False)
    # el hueco del cuello: dentro no hay nadie, solo luz
    r.forma([(25, 46), (35, 46), (34, 42), (26, 42)], NADA, "hueco", suave=False)
    for x in (28, 30, 32): r.pon(x, 44, (120, 80, 200), "_luz_dentro")
    # el yelmo cerrado con la ranura de la visera
    r.forma([(21, 42), (20, 26), (23, 17), (30, 14), (37, 17), (40, 26), (39, 42), (30, 44)], PLACA, "yelmo", suave=False)
    for y in range(16, 43): r.pon(30, y, mezcla(PLACA, (255, 255, 255), 0.3), "_arista_yelmo")
    r.forma([(22, 28), (38, 28), (38, 31), (22, 31)], NADA, "ranura", suave=False)
    r.ojos([(25, 29), (33, 29)], 2, gesto=False)
    for (x, y) in ((24, 35), (27, 35), (33, 35), (36, 35), (24, 38), (36, 38)): r.pon(x, y, NADA, "_respiradero")
    # el mandoble clavado delante: la hoja baja hasta el suelo; las manoplas, una sobre otra, en el puño
    r.trazo([(30, 76), (30, 60)], 4, (176, 180, 196), "mandoble_hoja")
    r.trazo([(22, 59), (38, 59)], 2, LATON, "mandoble_cruz")
    r.trazo([(30, 58), (30, 50)], 3, (80, 60, 50), "mandoble_puno")
    r.bola(30, 49, 2, 2, LATON, "mandoble_pomo", grano=0)
    brazo(r, (12, 52), (10, 64), (27, 56), PLACA, "brazo_i", ancho=8)
    brazo(r, (48, 52), (50, 64), (33, 56), PLACA, "brazo_d", ancho=8)
    mano(r, (30, 54), (10, 64), PLACA_O, "manopla_i", ancho=3.2, guante=True)
    mano(r, (30, 56.5), (50, 64), PLACA, "manopla_d", ancho=3.2, guante=True)
    resplandor(r, 30, 29, 9, (170, 120, 255), 0.25, salvo=("ranura", "ojos"))
    return r

def golem():
    """Gólem de runas (16 de vida, mueve 2: lo más pesado): un bloque de piedra tallada, la cabeza pequeña hundida entre los
    hombros, los puños enormes delante; las runas brillan violeta en los surcos y la piedra tiene grietas."""
    r = Retrato(hexc(OJOS["golem"]))
    PIEDRA = (128, 122, 116); PIEDRA_O = (86, 82, 80); SURCO = (52, 48, 56)
    bloque = lambda x, y, k, c: mezcla(c, SURCO, 0.5) if (y in (56, 66) or (x in (20, 40) and y > 46)) else None
    # el torso: un bloque más ancho arriba, sin cuello
    r.forma([(1, 76), (2, 50), (8, 40), (20, 36), (40, 36), (52, 40), (58, 50), (59, 76)], PIEDRA, "torso", suave=False, textura=bloque)
    # la cabeza, pequeña y hundida, con la frente saliente
    r.forma([(23, 38), (23, 26), (26, 22), (34, 22), (37, 26), (37, 38)], PIEDRA, "cabeza", suave=False)
    r.forma([(22, 29), (38, 29), (38, 31), (22, 31)], PIEDRA_O, "frente", suave=False)
    r.forma([(25, 32), (35, 32), (35, 34), (25, 34)], SURCO, "ojos_surco", suave=False)
    r.ojos([(26, 33), (32, 33)], 2, gesto=False)
    # runas en los surcos del pecho y los hombros
    for (x, y) in ((30, 44), (29, 46), (31, 46), (30, 48), (12, 50), (13, 52), (48, 50), (47, 52), (30, 61), (28, 63), (32, 63)): r.pon(x, y, RUNA, "_runa")
    for pts in ([(14, 42), (17, 47), (15, 52)], [(44, 60), (47, 64)], [(34, 40), (37, 44)]): r.trazo(pts, 1, SURCO, "_grieta%d" % pts[0][0])
    # los puños enormes delante
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(14), 76), (X(13), 64), (X(18), 60), (X(27), 60), (X(29), 66), (X(28), 76)], PIEDRA_O, "puno%d" % lado, suave=False)
        for k in range(3): r.pon(X(17 + k * 3), 63, SURCO, "_nudillo%d" % lado)
        r.pon(X(21), 70, RUNA, "_runa")
    resplandor(r, 30, 33, 8, (170, 120, 255), 0.25, salvo=("ojos",))
    return r

def alquimista():
    """Alquimista de los Humores (apoyo): túnica verde manchada, gafas de cristal grueso, una tela sobre la boca, el
    cinturón cruzado de ampollas de colores y un matraz con líquido verde en la mano."""
    r = Retrato(hexc(OJOS["alquimista"])); r.fuerte += ("matraz",)
    VERDE = (84, 112, 76); MANCHA = (60, 80, 50); TELA = (176, 168, 146)
    manchas = lambda x, y, k, c: mezcla(c, MANCHA, 0.6) if azar(x // 2, y // 2) < 0.15 else None
    torso_recto(r, 30, 46, 16, VERDE, "torso", caida=4, cuello=5)
    r.forma([(14, 76), (16, 52), (44, 52), (46, 76)], VERDE, "tunica", suave=False, textura=manchas)
    # el cinturón cruzado con las ampollas
    r.trazo([(16, 50), (44, 74)], 3, (100, 74, 50), "bandolera")
    for i, c in enumerate(((120, 220, 120), (220, 120, 90), (130, 160, 240), (230, 210, 110))):
        x = 21 + i * 6; y = 55 + i * 5
        r.forma([(x, y - 2), (x + 2, y - 2), (x + 2, y + 2), (x, y + 2)], c, "ampolla%d" % i, suave=False)
        r.pon(x + 1, y - 3, (200, 190, 170), "ampolla%d" % i)
    # la cabeza: capucha corta, gafas redondas y la tela sobre la boca
    r.forma([(18, 46), (19, 28), (23, 18), (30, 15), (37, 18), (41, 28), (42, 46)], VERDE, "capucha", suave=False)
    r.forma([(23, 24), (37, 24), (38, 33), (22, 33)], PIEL, "cara", suave=False)
    r.forma([(21, 33), (39, 33), (39, 44), (30, 46), (21, 44)], TELA, "tela", suave=False,
            textura=lambda x, y, k, c: mezcla(c, MANCHA, 0.4) if (x * 3 + y) % 11 == 0 else None)
    for cx in (26, 34):
        r.bola(cx, 28, 3.2, 3, (60, 50, 40), "montura%d" % cx, grano=0)
        r.bola(cx, 28, 2.2, 2, (150, 190, 140), "cristal%d" % cx, grano=0)
        r.pon(cx - 1, 27, (230, 250, 220), "cristal%d" % cx)
    r.trazo([(29, 28), (31, 28)], 1, (60, 50, 40), "_puente")
    r.ojos([(25, 29), (33, 29)], 2, gesto=False)
    # el matraz en la mano derecha, a la altura del pecho
    brazo(r, (13, 52), (10, 68), (13, 84), VERDE, "brazo_i", ancho=6)
    brazo(r, (46, 52), (52, 64), (43, 56), VERDE, "brazo_d", ancho=6)
    r.forma([(41, 50), (45, 50), (45, 46), (47, 46), (47, 50), (51, 50), (52, 57), (40, 57)], (150, 200, 160), "matraz", suave=False)
    r.forma([(41, 53), (51, 53), (52, 57), (40, 57)], (110, 220, 110), "matraz_liquido", suave=False)
    r.pon(46, 44, (190, 150, 110), "_corcho"); r.pon(46, 45, (190, 150, 110), "_corcho")
    mano(r, (45.5, 57), (52, 64), PIEL, "mano_d", guante=True)
    return r

def volador():
    """Familiar alado (mueve 5: ágil): gato negro con alas de murciélago abiertas y ojos de tinta. El cuerpo estrecho y
    las orejas altas; las alas tensas, con los dedos y la membrana."""
    r = Retrato(hexc(OJOS["volador"]))
    GATO = (40, 34, 48); MEMB = (70, 58, 120); HUESO_A = (50, 42, 70)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        pts = [(X(8), 50), (X(14), 34), (X(26), 22), (X(30), 30), (X(29), 42), (X(28), 52), (X(24), 50), (X(22), 58), (X(16), 56), (X(14), 62)]
        r.forma(pts, MEMB, "ala%d" % lado, suave=False, textura=lambda x, y, k, c: mezcla(c, (30, 24, 60), 0.3) if (x + y) % 9 == 0 else None)
        for (a, b) in (((X(14), 34), (X(29), 42)), ((X(14), 34), (X(24), 50)), ((X(14), 34), (X(16), 56))):
            r.linea(a, b, HUESO_A, "_dedo%d" % lado)
        r.trazo([(X(8), 50), (X(14), 34), (X(26), 22)], 1, HUESO_A, "_brazo_ala%d" % lado)
    # el cuerpo estrecho y la cabeza
    r.forma([(22, 76), (22, 58), (25, 50), (35, 50), (38, 58), (38, 76)], GATO, "cuerpo", suave=False)
    r.forma([(22, 50), (21, 40), (24, 33), (30, 31), (36, 33), (39, 40), (38, 50), (30, 53)], GATO, "cabeza")
    for lado in (-1, 1): r.forma([(30 + lado * 4, 33), (30 + lado * 8, 22), (30 + lado * 9, 36)], GATO, "oreja%d" % lado, suave=False)
    for lado in (-1, 1): r.forma([(30 + lado * 5, 32), (30 + lado * 7.5, 25), (30 + lado * 8, 33)], (90, 60, 90), "oreja_in%d" % lado, suave=False)
    for cx in (25, 33):   # los ojos de tinta: grandes, con la pupila rasgada
        r.forma([(cx - 1, 40), (cx + 2, 39), (cx + 4, 41), (cx + 1, 43)], hexc(OJOS["volador"]), "ojo%d" % cx, suave=False)
        r.pon(cx + 1, 40, (10, 8, 16), "_pupila"); r.pon(cx + 1, 41, (10, 8, 16), "_pupila"); r.pon(cx + 1, 42, (10, 8, 16), "_pupila")
    r.forma([(29, 46), (31, 46), (30, 47)], (140, 90, 110), "nariz", suave=False)
    for (x, y) in ((28, 48), (29, 49), (31, 49), (32, 48)): r.pon(x, y, (16, 12, 20), "_boca")
    for lado in (-1, 1):
        for k in range(3): r.linea((30 + lado * 4, 46 + k), (30 + lado * 10, 45 + k * 2), (120, 110, 130), "_bigote%d%d" % (lado, k))
    return r

def jinete_alado():
    """Jinete de mantícora (mueve 5, 14 de vida). La mantícora según las referencias del usuario (un león dragón): de
    frente, con las dos alas de murciélago abiertas a los lados (el brazo del ala escamoso y la garra curva en el codo),
    la melena roja que cae hasta abajo, la cara cubierta por una placa de escamas violeta, la cresta naranja erizada, los
    cuernos que se curvan hacia fuera, los colmillos y los ojos azules; abajo asoman las patas con las garras. El jinete
    va detrás, encapuchado y embozado, asomando por encima de la cresta."""
    r = Retrato(hexc(OJOS["jinete_alado"])); r.fuerte += ("ala_i", "ala_d", "cara_m", "cuerno_i", "cuerno_d")
    # colores más vivos de lo normal: guardar() los apaga, y la mantícora de las referencias es roja, naranja y violeta
    CAPA = (78, 64, 132); ESCAMA = (176, 112, 190); ESCAMA_C = (226, 176, 236); MEMBRANA = (150, 64, 86); MEMBRANA_C = (200, 100, 104)
    MELENA = (255, 86, 62); MELENA_C = (255, 170, 120); MELENA_O = (170, 40, 40); CRESTA = (255, 150, 40); CRESTA_C = (255, 220, 120)
    CUERNO = (150, 128, 120); MARFIL = (250, 240, 200); OJO_M = (130, 236, 255)
    escamas = lambda x, y, k, c: mezcla(c, (30, 10, 30), 0.3) if (x + (y // 2) * 3) % 6 == 0 and y % 2 == 0 else None
    # el jinete detrás, asomando por encima de la cresta
    r.forma([(16, 30), (20, 22), (30, 20), (40, 22), (44, 30)], CAPA, "cuerpo", suave=False)
    r.forma([(22, 24), (22, 9), (26, 3), (30, 1), (34, 3), (38, 9), (38, 24)], CAPA, "capucha", suave=False)
    r.forma([(25, 8), (35, 8), (35, 12), (25, 12)], (34, 28, 44), "sombra_cara", suave=False)
    r.forma([(25, 12), (35, 12), (35, 19), (30, 21), (25, 19)], (112, 96, 168), "embozo", suave=False)
    r.ojos([(26, 10), (32, 10)], 2, estilo="sereno")
    # las alas abiertas a los lados: el brazo escamoso, la garra en el codo y la membrana festoneada
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        hombro, codo = (X(12), 44), (X(25), 14)
        r.forma([hombro, codo, (X(30), 26), (X(30), 46), (X(27), 42), (X(26), 52), (X(22), 48), (X(19), 56), (X(15), 50)], MEMBRANA, "membrana%d" % lado, suave=False,
                textura=lambda x, y, k, c: MEMBRANA_C if k <= 1 and (x + y) % 7 == 0 else None)
        for p in ((X(30), 26), (X(27), 42), (X(22), 48)): r.linea(codo, p, ESCAMA_C, "_dedo%d%d" % (lado, p[1]))
        r.trazo([hombro, codo], 3, ESCAMA, "ala_i" if lado < 0 else "ala_d")
        r.trazo([codo, (X(26), 8), (X(23), 4)], lambda t: 2 if t < 0.5 else 1, CUERNO, "garra%d" % lado)
    # la melena roja: una gorguera de mechones en punta alrededor de la cara que cae hasta abajo
    izq = []
    for k, y in enumerate(range(28, 77, 4)):
        ancho = 16 + 4 * math.sin(min(1.0, (y - 26) / 30.0) * math.pi / 2) - max(0, (y - 60) * 0.3)
        izq.append((30 - ancho - (2 if k % 2 else 0), y))
    der = [(60 - x, y) for (x, y) in izq]
    r.forma([(26, 27), (34, 27)] + der + list(reversed(izq)), MELENA, "melena", suave=False)
    for k in range(11):   # los mechones salen de la cara hacia fuera y hacia abajo
        a = math.pi * (0.1 + 0.8 * k / 10.0)
        x0, y0 = 30 + math.cos(a) * 9, 42 + math.sin(a) * 7
        x1, y1 = 30 + math.cos(a) * 15, 48 + math.sin(a) * 18
        if k % 2: r.trazo([(x0 + math.cos(a) * 4, y0 + 6), (x1, y1)], 1, MELENA_O, "_mechon%d" % k)
        else: r.trazo([(x0, y0 - 2), (x0 + math.cos(a) * 3, y0 + 3)], 1, MELENA_C, "_brillo_melena%d" % k)
    for (a, b) in (((16, 34), (12, 46)), ((44, 34), (48, 46))): r.trazo([a, b], 1, MELENA_C, "_mechon_lado%d" % a[0])
    # las patas con las garras, abajo
    for x in (17, 43):
        r.forma([(x - 5, 76), (x - 4, 66), (x + 4, 66), (x + 5, 76)], ESCAMA, "pata%d" % x, suave=False, textura=escamas)
        for dx in (-4, -1, 2, 5): r.pon(x + dx - 1, 75, MARFIL, "_garra%d" % x)
    # los cuernos: salen de los lados de la cabeza y se curvan hacia fuera y arriba
    r.trazo([(23, 30), (16, 28), (13, 22), (15, 18)], lambda t: 3 if t < 0.5 else 2, CUERNO, "cuerno_i")
    r.trazo([(37, 30), (44, 28), (47, 22), (45, 18)], lambda t: 3 if t < 0.5 else 2, CUERNO, "cuerno_d")
    # la cresta naranja erizada sobre la frente
    r.forma([(25, 30), (24, 22), (27, 24), (28, 16), (30, 20), (32, 15), (33, 23), (36, 21), (35, 30)], CRESTA, "cresta", suave=False,
            textura=lambda x, y, k, c: CRESTA_C if x % 3 == 0 and y < 26 else None)
    # la cara: la placa de escamas violeta, las orejas en punta, el ceño, los ojos azules, la nariz y los colmillos
    r.forma([(20, 34), (16, 31), (22, 32)], ESCAMA, "oreja_i", suave=False); r.forma([(40, 34), (44, 31), (38, 32)], ESCAMA, "oreja_d", suave=False)
    r.forma([(19, 30), (24, 29), (36, 29), (41, 30), (39, 36), (36, 46), (33, 49), (27, 49), (24, 46), (21, 36)], ESCAMA, "cara_m", suave=False, textura=escamas)
    r.forma([(22, 32), (30, 35), (38, 32), (38, 34), (30, 37), (22, 34)], ESCAMA_C, "_ceno", suave=False)
    for (x, y) in ((25, 36), (26, 36), (34, 36), (35, 36)): r.pon(x, y, OJO_M, "_ojo_m")
    r.pon(27, 37, (30, 20, 30), "_ojo_m"); r.pon(33, 37, (30, 20, 30), "_ojo_m")
    r.forma([(26, 39), (34, 39), (35, 45), (30, 47), (25, 45)], mezcla(ESCAMA_C, (255, 230, 220), 0.3), "hocico_m", suave=False)
    r.trazo([(30, 31), (30, 39)], 1, ESCAMA_C, "_tabique")
    r.forma([(28, 41), (32, 41), (31, 43), (29, 43)], (40, 26, 34), "nariz_m", suave=False)
    r.forma([(26, 45), (34, 45), (33, 48), (27, 48)], (80, 20, 30), "boca_m", suave=False)
    for (x, y) in ((27, 45), (33, 45)): r.pon(x, y + 1, MARFIL, "_diente"); r.pon(x, y + 2, MARFIL, "_diente")
    r.trazo([(24, 44), (23, 49), (25, 52)], 1, MARFIL, "_colmillo_i"); r.trazo([(36, 44), (37, 49), (35, 52)], 1, MARFIL, "_colmillo_d")
    return r

def eco():
    """Eco (magia): la fórmula de los Ecos del usuario (mortaja alta con capucha en ojiva, colores pálidos, un vacío por
    cara con el detalle de la facción, algo en el cuello). Lo de Dolbred: dentro del vacío, un sello de runas violeta en
    círculo, el que repite el mago muerto; al cuello, un anillo de runas; motas de luz que se desprenden."""
    r = Retrato(hexc(OJOS["eco"])); r.fuerte += ("vacio",)
    LUZ = (196, 192, 220); PLIEGUE = (156, 150, 186); CLARO = (220, 216, 236); VACIO = (24, 20, 34)
    r.forma([(5, 76), (8, 64), (14, 54), (21, 48), (30, 47), (39, 48), (46, 54), (52, 64), (55, 76)], LUZ, "mortaja", suave=False,
            textura=lambda x, y, k, c: PLIEGUE if (x in (16, 23, 37, 44) and y > 54) or (x in (11, 49) and y > 64) else None)
    r.forma([(17, 48), (17, 32), (19, 22), (24, 14), (30, 10), (36, 14), (41, 22), (43, 32), (43, 48), (30, 50)], CLARO, "capucha")
    r.forma([(24, 22), (30, 18), (36, 22), (37, 32), (35, 40), (25, 40), (23, 32)], VACIO, "vacio", suave=False)
    # el sello: un círculo de runas violeta dentro del vacío, con los ojos en el centro
    for k in range(12):
        a = k * math.pi / 6; x, y = 30 + math.cos(a) * 5, 30 + math.sin(a) * 6
        r.pon(x, y, (170, 120, 255) if k % 2 == 0 else (110, 80, 190), "_sello")
    r.ojos([(27, 29), (32, 29)], 2, gesto=False)
    # el anillo de runas al cuello
    for i in range(11):
        x = 20 + i * 2; y = 50 + round(3 * (1 - ((i - 5) / 5.0) ** 2))
        r.pon(x, y, (150, 110, 230) if i % 2 == 0 else (200, 170, 255), "_anillo")
    motas(r, [(8, 58), (51, 56), (4, 68), (56, 66), (12, 48), (47, 44), (30, 6)], (230, 220, 255))
    return r

TROPAS = [("guerrero", "Guardian", guerrero), ("cazador", "Cartografo", cazador), ("arcanista", "Adepto", arcanista),
          ("piquero", "Lancero", piquero), ("picaro", "Ilusionista", picaro), ("lider", "Rector", lider), ("archimago", "Archimago", archimago),
          ("paladin", "Armadura", paladin), ("golem", "Golem", golem), ("alquimista", "Alquimista", alquimista), ("volador", "Familiar", volador),
          ("jinete_alado", "Mantícora", jinete_alado), ("eco", "Eco", eco)]

# retratos que no se regeneran: el Cartógrafo lo corrige el usuario a mano; el Archimago está aprobado tal como está
NO_TOCAR = {"archimago", "arcanista"}   # el arcanista del proyecto no sale de este generador (ojos cuadrados y sonrisa): no se pisa
# desde la hoja retocada por el usuario (dolbred_desde_hoja.py), ninguna tropa se regenera sin --forzar
NO_TOCAR |= {"guerrero", "cazador", "paladin", "picaro", "golem", "alquimista", "lider", "piquero", "volador", "jinete_alado"}

if __name__ == "__main__":
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave in NO_TOCAR and "--forzar" not in sys.argv: print("salto %s: no se regenera" % clave); continue
        ESCALA[0] = 1.0
        poner_tono(TONO_TROPA.get(clave, "tostado"))
        r = f()
        ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        lista.append((nombre, guardar_piel(r, ruta, hexc(OJOS[clave]))))
    if lista: hoja(lista, os.path.join(SP, "dolbred_a_mano.png"), E=5 if solo else 4)
    print("ok", len(lista))
