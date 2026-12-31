"""La Compañía Dorada en el tablero: seis fotogramas por tropa, con tablero_anim.py. Lansquenetes y mercenarios: jubones
acuchillados amarillo y negro con el forro rojo, boinas con plumas, morriones, oro. Caras a la vista, como en sus
retratos. Marchan con aire de cuartel (sin prisa, sacando pecho); los pesados pisan fuerte, el Cuchillo va agachado.
Uso: python tablero_compania.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tropas_px import PAL
import efectos as EF

FAC = "compania-dorada"
OJO = (255, 207, 106)
PAL.update({"%": (226, 180, 60), "&": (164, 120, 36), "+": (62, 54, 60), "=": (38, 34, 40), "!": (186, 54, 46), "?": (124, 34, 30),
            "@": (232, 188, 154), "~": (184, 136, 108), "<": (192, 144, 104), ">": (146, 102, 72), "#": (150, 104, 72), "$": (104, 70, 48),
            "*": (238, 234, 224), "|": (98, 64, 44), "/": (44, 36, 36), "^": (118, 52, 66), "(": (82, 34, 46), ")": (226, 178, 72)})

def torso_jubon(base="%", base_s="&", franja="+", franja_s="=", ancho=5, cinto=True, paso=3):
    """jubón acuchillado: franjas verticales de dos colores; por la franja oscura asoma el forro rojo"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; mid = (cx + nx) / 2.0
        def col(x, y):
            fr = (x // paso) % 2 == 1
            if fr and y % 4 == 1 and y > ny + 2: return "!"
            return (franja if x < mid else franja_s) if fr else (base if x < mid else base_s)
        c.poli([(cx - ancho, cy - 1), (cx + ancho - 2, cy - 2), (nx + ancho - 1, ny + 3), (nx + ancho - 1, ny), (nx - 1, ny), (nx - ancho, ny + 4)], base, "torso", col)
        if cinto: c.linea((cx - ancho, cy - 2), (cx + ancho - 2, cy - 3), "e", "_cinto"); c.pon(cx - 1, cy - 2, "G", "_cinto")
    return t

def gola(c, p, col="P", som="p"):
    nx, ny = p["cuello"]
    for x in range(nx - 2, nx + 4): c.pon(x, ny + 1, col if x % 2 else som, "_gola")

# --------------------------------------------------------------------------------------------- Alabardero a sueldo
BOINA_ALABARDERO = ["*!%...........",
                    ".*!%..........",
                    "..k++++++k....",
                    ".k+!++!++++k..",
                    "kk++++++++kk..",
                    "..k||@@@@k....",
                    "..k|@@@o@@k...",
                    "..k~@@@@@@k...",
                    "..k~~@@!@k....",
                    "...k~~~~k....."]

def alabardero():
    """Alabardero a sueldo: boina negra enorme con plumas, cara curtida con una cicatriz, jubón acuchillado; la alabarda.
    Marcha con ella al hombro; la alza y descarga el hacha de arriba abajo."""
    # el modo de la Compañía es sucio: con la alabarda al hombro le planta una patada al enemigo y, cuando lo tiene
    # doblado, le descarga el hacha
    ANG = {"idle": -1.3, "w1": -1.25, "w2": -1.35, "a0": -2.75, "a1": -2.75, "a2": 0.35}
    def arma(c, p, f, mt, md):
        a = ANG[f]; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        m = mt if f == "a1" else md                                   # en la patada la sujeta solo la mano de atrás
        culo = (m[0] - ux * 8, m[1] - uy * 8); cab = (m[0] + ux * 14, m[1] + uy * 14)
        asta(c, culo, cab)
        for k in range(4): c.pon(cab[0] + ux * k, cab[1] + uy * k, "H" if k < 3 else "S", "arma")          # la punta
        for k in range(-1, 4):                                                                          # el hacha
            for j in range(1, 4 if 0 <= k <= 2 else 3):
                c.pon(cab[0] - ux * k + vx * j, cab[1] - uy * k + vy * j, "S" if j == 3 else "H", "arma")
        c.pon(cab[0] - vx * 2, cab[1] - vy * 2, "s", "arma"); c.pon(cab[0] - vx * 3 + ux, cab[1] - vy * 3 + uy, "s", "arma")   # el gancho
        c.pon(cab[0] - ux * 3, cab[1] - uy * 3, "!", "_borla")
        if f == "a2": EF.media_luna(c, md, 15, a - 1.4, a, 4.5, alfa=210); EF.impacto(c, cab[0] + vx * 2, cab[1] + vy * 2, 4)
    def encima(c, p, f):
        gola(c, p)
        if f == "a1":                                                               # la patada
            x, y = p["pie_d"]; EF.velocidad(c, (x + 1, y), 0, 6, 2); EF.impacto(c, x + 3, y, 4)
    POS = dict(CUERPO_GOLPE)
    POS["a1"] = dict(cadera=(19, 27), cuello=(18, 17), rodilla_t=(17, 32), pie_t=(15, 37), rodilla_d=(24, 26), pie_d=(30, 27))
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("%", "&"), "cabeza": BOINA_ALABARDERO, "ancla": (-4, -13),
                  "torso": torso_jubon(), "arma": arma, "arma_detras": True, "arma_delante_en": ("a2",), "poses": POS, "puno": "~",
                  "encima": encima,
                  "manos": {"idle": ((24, 26), (26, 21)), "w1": ((24, 27), (26, 22)), "w2": ((23, 26), (25, 21)),
                            "a0": ((17, 23), (18, 20)), "a1": ((17, 22), (24, 23)), "a2": ((27, 25), (30, 25))}})

# --------------------------------------------------------------------------------------------- Piquero de la Compañía
MORRION = ["....kk.....",
           "...kHSk....",
           "..kHSSsk...",
           ".kHSSSssk..",
           "kSkkkkkkdk.",
           "k.k<<<<k.dk",
           "..k<<<o<k..",
           "..k#<<<<<k.",
           "...k##<<k..",
           "....kkkk..."]

def piquero_c():
    """Piquero de la Compañía: morrión, jubón rojo y amarillo, la pica muy larga. Avanza en fila; estocada a fondo."""
    def arma(c, p, f, mt, md):
        a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a)
        culo = (mt[0] - ux * 16, mt[1] - uy * 16); punta = (md[0] + ux * 7, md[1] + uy * 7)
        asta(c, culo, punta); punta_acero(c, punta, a, 4)
        tip = (punta[0] + ux * 4, punta[1] + uy * 4)
        if f == "a1": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 12)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4)
    return a_pie({"ojo": OJO, "pierna": ("%", "+"), "brazo": ("%", "&"), "cabeza": MORRION, "ancla": (-4, -12),
                  "torso": torso_jubon("!", "?", "%", "&"), "arma": arma, "poses": CUERPO_ESTOCADA, "puno": "#",
                  "manos": {"idle": ((21, 25), (26, 21)), "w1": ((21, 26), (26, 22)), "w2": ((20, 25), (25, 21)),
                            "a0": ((15, 26), (21, 24)), "a1": ((21, 26), (28, 23)), "a2": ((24, 25), (31, 23))}})

# --------------------------------------------------------------------------------------------- Ballestero contratado
MORRION_BARBA = ["....kk.....",
                 "...kHSk....",
                 "..kHSSsk...",
                 ".kHSSSssk..",
                 "kSkkkkkkdk.",
                 "k.k@@@@k.dk",
                 "..k@@@o@k..",
                 "..k|@@@@@k.",
                 "...k||||k..",
                 "....kkkk..."]

def ballestero():
    """Ballestero contratado: morrión, coleto de cuero, barba; el pavés pintado a la espalda y la ballesta. Apunta con la
    culata al hombro, dispara (el virote sale) y vuelve a cargar."""
    FIRME = dict(cadera=(20, 27), cuello=(20, 17), rodilla_t=(17, 32), pie_t=(14, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"a0": FIRME, "a1": dict(FIRME, cuello=(19, 17)), "a2": dict(FIRME, cuello=(19, 17))}
    def capa(c, p, f):
        nx, ny = p["cuello"]
        c.poli([(nx - 9, ny - 2), (nx - 3, ny - 3), (nx - 2, ny + 10), (nx - 8, ny + 11)], "%", "paves",
               lambda x, y: "+" if x >= nx - 5 else ("!" if x == nx - 6 else "%"))
    def arma(c, p, f, mt, md):
        alto = f in ("a0", "a1", "a2")
        if alto:                                   # la caja en horizontal a la altura del hombro
            y = md[1]; x0, x1 = mt[0] - 3, md[0] + 4
            c.linea((x0, y), (x1, y), "W", "arma"); c.linea((x0, y + 1), (x1 - 2, y + 1), "w", "arma")
            for k in range(-4, 5): c.pon(x1 - abs(k) * 0.35, y + k, "S" if abs(k) < 4 else "s", "arma")       # la pala
            if f == "a0": c.linea((x1 - 1, y - 4), (x1 - 6, y), "p", "_cuerda"); c.linea((x1 - 1, y + 4), (x1 - 6, y), "p", "_cuerda"); c.linea((x1 - 6, y - 1), (x1 + 2, y - 1), "H", "_virote")
            else: c.linea((x1 - 1, y - 4), (x1 - 1, y + 4), "p", "_cuerda")
            if f == "a1": EF.virote(c, x1 + 11, y - 1, 0)                              # el virote, ya suelto
            if f == "a2": EF.impacto(c, x1 + 12, y - 1, 3)
        else:                                      # al paso, cruzada y apuntando al suelo
            a = 0.5; ux, uy = math.cos(a), math.sin(a)
            c.linea((md[0] - ux * 5, md[1] - uy * 5), (md[0] + ux * 5, md[1] + uy * 5), "W", "arma")
            tip = (md[0] + ux * 5, md[1] + uy * 5)
            for k in range(-3, 4): c.pon(tip[0] + uy * k, tip[1] - ux * k, "S", "arma")
    return a_pie({"ojo": OJO, "pierna": ("L", "l"), "brazo": ("%", "&"), "cabeza": MORRION_BARBA, "ancla": (-4, -12),
                  "torso": torso_simple("L", "l"), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "flex": (-1, 1), "puno": "e",
                  "manos": {"idle": ((20, 26), (25, 25)), "w1": ((21, 26), (26, 25)), "w2": ((20, 25), (25, 24)),
                            "a0": ((22, 19), (28, 19)), "a1": ((22, 19), (28, 19)), "a2": ((21, 19), (27, 19))}})

# --------------------------------------------------------------------------------------------- Hechicero a sueldo
CAPUCHA_HECHICERO_C = ["...kkkkk....",
                       ".kk^^^^^kk..",
                       "k^^^)^^^((k.",
                       "k^^)(((((((k",
                       ".k^)<<<<<(k.",
                       ".k^(<<o<o(k.",
                       ".k^(<<<<<(k.",
                       "..k((<<<(k..",
                       "...k((((k..."]

def hechicero_c():
    """Hechicero a sueldo: túnica y capucha granate con ribete de oro, anillos; las monedas de oro le giran en la mano.
    Camina sin prisa; alza la mano y suelta un chorro de monedas que brillan."""
    def arma(c, p, f, mt, md):
        # el oro hechizado: las monedas brillan sobre la mano y salen en un chorro dorado que estalla
        if f in ("idle", "w1", "w2"): EF.monedas(c, [(md[0] + 1, md[1] - 3)], semilla={"w1": 1}.get(f, 0))      # una moneda que le gira sobre la mano
        if f == "a0":                                   # las monedas se juntan y giran sobre la palma
            EF.brillo(c, (md[0] + 2, md[1] - 3), 3, EF.ORO[0], 200); EF.monedas(c, [(md[0] + 2, md[1] - 5), (md[0] + 5, md[1] - 3), (md[0] + 4, md[1] - 8)], 1)
        if f == "a1":                                   # el chorro: las monedas salen girando en abanico
            EF.monedas(c, [(md[0] + 4, md[1] - 3), (md[0] + 7, md[1] - 5), (md[0] + 9, md[1] - 2), (md[0] + 12, md[1] - 4)], 2)
            EF.velocidad(c, (md[0] + 4, md[1] - 3), -0.1, 5, 2, col=EF.ORO[0])
        if f == "a2":                                   # y llegan en racimo y estallan en chispas de oro
            EF.monedas(c, [(md[0] + 13, md[1] - 3), (md[0] + 15, md[1] - 1), (md[0] + 17, md[1] - 4)], 3)
            EF.velocidad(c, (md[0] + 12, md[1] - 2), 0, 8, 3, col=EF.ORO[0])
            EF.impacto(c, md[0] + 21, md[1] - 2, 4, cols=EF.ORO)
    def encima(c, p, f):
        nx, ny = p["cuello"]; c.pon(nx + 1, ny + 3, "g", "_colgante"); c.pon(nx + 1, ny + 2, "j", "_colgante")
        cx, cy = p["cadera"]; c.rejilla(cx - 6, cy - 1, ["kk", "jG", "kk"], "bolsa")
    POS = {"a0": dict(cuello=(20, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(23, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": (255, 224, 138), "pierna": ("^", "("), "brazo": ("^", "("), "cabeza": CAPUCHA_HECHICERO_C, "ancla": (-5, -11),
                  "torso": tunica("^", "(", "(", raya=lambda nx: (nx,)), "sin_piernas": True, "arma": arma, "encima": encima, "poses": POS, "puno": "<",
                  "manos": {"idle": ((17, 24), (27, 22)), "w1": ((18, 25), (27, 23)), "w2": ((17, 24), (26, 22)),
                            "a0": ((16, 23), (28, 16)), "a1": ((17, 22), (30, 18)), "a2": ((16, 21), (31, 18))}})

# --------------------------------------------------------------------------------------------- Escudero de Oro (grande)
MORRION_ESCUDERO = ["....kk.....",
                    "...kHSk....",
                    "..kHSSsk...",
                    ".kHSSSssk..",
                    "kSkkkkkkdk.",
                    "k.k@@@@k.dk",
                    "..k@~@o@k..",
                    "..k@@~@@@k.",
                    "..k))))))k.",
                    "...k)&&&k..",
                    "....kkkk..."]

def escudo_compania(c, cx, cy, rx=3.4, ry=7.4):
    """la rodela de la Compañía vista de lado: el borde de acero, el campo partido en amarillo y negro con la franja del
    bando y el umbo de oro que asoma hacia delante"""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 3):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1:
                borde = ((x - cx) / (rx - 1)) ** 2 + ((y - cy) / (ry - 1.2)) ** 2 > 1
                k = ("H" if x < cx and y < cy else "S") if borde else ("%" if y < cy else "+")
                if not borde and abs(x - cx) < 0.6: k = "T"
                c.pon(x, y, k, "escudo")
            elif ((x - cx - 1.2) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                c.pon(x, y, "s", "escudo")
    c.pon(cx + 1, cy, "g", "escudo"); c.pon(cx + 1, cy - 1, "G", "escudo")

def escudero_oro():
    """Escudero de Oro (grande): coraza y hombreras doradas, morrión, cicatrices; la rodela de la Compañía, baja y
    adelantada, y la espada: la alza por encima del hombro, tajo de arriba abajo y en el remate aparta la rodela."""
    # al paso, la espada baja junto a la pierna (alzada por detrás hacía joroba); para atacar amaga arriba, baja la hoja a
    # la cadera y entra por debajo de la rodela con la punta: una finta de esgrima de mercenario
    ANG = {"idle": 1.25, "w1": 1.2, "w2": 1.3, "a0": -2.6, "a1": 0.15, "a2": 0.1}
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 5, cy - 1), (cx + 6, cy + 4), (cx - 6, cy + 4)], "+", "faldon", lambda x, y: "!" if (x + y) % 4 == 0 else "+")
        c.poli([(nx - 6, ny + 1), (nx + 6, ny + 1), (nx + 6, ny + 7), (cx + 5, cy), (cx - 4, cy), (nx - 6, ny + 7)], ")", "peto",
               lambda x, y: "g" if x < nx - 1 else ")" if x < nx + 3 else "&")
        c.linea((nx, ny + 2), (nx, cy - 1), "g", "_arista"); c.pon(nx + 2, ny + 5, "&", "_tajo"); c.pon(nx + 3, ny + 6, "&", "_tajo")
        c.linea((cx - 4, cy - 1), (cx + 5, cy - 1), "e", "_cinto"); c.pon(cx, cy - 1, "G", "_cinto")
    def arma(c, p, f, mt, md):
        mandoble(c, mt, ANG[f], 12); a = ANG[f]
        tip = (mt[0] + math.cos(a) * 14, mt[1] + math.sin(a) * 14)
        if f == "a2": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 9); EF.impacto(c, tip[0] + 1, tip[1], 4)
    def encima(c, p, f):
        for k in ("rodilla_t", "rodilla_d"):
            x, y = p[k]; c.pon(x, y, "g", "_rodillera" + k); c.pon(x + 1, y, ")", "_rodillera" + k)
        nx, ny = p["cuello"]
        c.poli([(nx - 6, ny), (nx - 2, ny - 1), (nx - 1, ny + 3), (nx - 5, ny + 4)], "g", "hombrera", lambda x, y: "g" if y < ny + 2 else ")")
        ade = {"a2": 1, "a1": 1}.get(f, 0); sube = {"a1": -2, "a2": -3}.get(f, 0)      # la rodela sube y deja pasar la estocada
        escudo_compania(c, nx + 10 + ade, ny + 12 + sube)
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("s", "d"), "cabeza": MORRION_ESCUDERO, "ancla": (-4, -12), "bota": "))))",
                  "lienzo": (44, 44), "desplaza": (2, 5), "escala": 1.2, "grueso": 1,
                  "torso": torso, "arma": arma, "arma_detras": True, "arma_delante_en": ("a2",), "encima": encima, "poses": CUERPO_ESTOCADA, "puno": "&",
                  "manos": {"idle": ((19, 27), (27, 26)), "w1": ((20, 28), (27, 27)), "w2": ((19, 27), (26, 26)),
                            "a0": ((13, 11), (25, 26)), "a1": ((16, 27), (27, 26)), "a2": ((27, 28), (29, 26))}})

# --------------------------------------------------------------------------------------------- Cuchillo de alquiler
CAPUCHA_CUCHILLO = ["..kkkkk..",
                    ".k^^^^(k.",
                    "k^^^((((k",
                    "k^(kkkkkk",
                    "k^(k<o<ok",
                    "k^(<<<<<k",
                    ".k!!!!!!k",
                    "..k!!??k."]

def cuchillo():
    """Cuchillo de alquiler: capucha corta, antifaz, el embozo rojo; agachado y ligero, las dos dagas al revés. Se
    escurre a ras de suelo; se encoge y salta a apuñalar con las dos."""
    AGACHADO = dict(cadera=(19, 29), cuello=(22, 20), rodilla_t=(15, 33), pie_t=(11, 37), rodilla_d=(25, 31), pie_d=(27, 37))
    POS = {"idle": AGACHADO,
           "w1": dict(AGACHADO, rodilla_d=(26, 32), pie_d=(30, 37), rodilla_t=(15, 33), pie_t=(10, 36)),
           "w2": dict(AGACHADO, rodilla_t=(22, 32), pie_t=(25, 37), rodilla_d=(20, 33), pie_d=(15, 36)),
           "a0": dict(cadera=(18, 30), cuello=(19, 21), rodilla_t=(14, 33), pie_t=(10, 37), rodilla_d=(23, 32), pie_d=(25, 37)),
           "a1": dict(cadera=(22, 28), cuello=(27, 20), rodilla_t=(16, 32), pie_t=(11, 37), rodilla_d=(28, 31), pie_d=(31, 37)),
           "a2": dict(cadera=(23, 28), cuello=(28, 20), rodilla_t=(17, 32), pie_t=(12, 37), rodilla_d=(29, 31), pie_d=(32, 37))}
    def capa(c, p, f):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; vuelo = {"a1": 3, "a2": 4, "w1": 1, "w2": 1}.get(f, 0)
        c.poli([(nx - 4, ny), (nx + 2, ny - 1), (cx + 1, cy + 1), (cx - 4, cy + 2), (cx - 10 - vuelo, cy + 3 - vuelo), (cx - 8, cy - 3)], "^", "capa",
               lambda x, y: "^" if x > cx - 6 else "(")
    def daga(c, m, a):
        for k in range(1, 5): c.pon(m[0] + math.cos(a) * k, m[1] + math.sin(a) * k, "H" if k < 4 else "S", "arma")
        c.pon(m[0] - math.cos(a), m[1] - math.sin(a), "G", "arma")
    ARENA = ((222, 202, 152), (190, 166, 116), (140, 120, 82))
    def arma(c, p, f, mt, md):
        # el truco del cuchillo de alquiler: coge un puñado de tierra, se la tira a los ojos y apuñala con las dos dagas
        a = {"a0": 1.2, "a1": 1.0, "a2": 0.3}.get(f, 1.3)
        daga(c, md, a)
        if f != "a1": daga(c, mt, a + 0.3)
        if f == "a0":
            for (dx, dy) in ((0, 1), (1, 1), (-1, 1)): EF.fx(c, mt[0] + dx, mt[1] + dy, ARENA[1], 220)      # el puñado de tierra
        if f == "a1":                                                               # la arena, a la cara
            for k, (dx, dy) in enumerate(((3, -1), (5, -2), (7, -1), (6, 1), (9, -3), (8, 0))): EF.fx(c, mt[0] + dx, mt[1] + dy, ARENA[k % 3], 230 - k * 15)
            EF.humo(c, (mt[0] + 9, mt[1] - 2), 2.5, semilla=5, cols=ARENA, fuerza=170)
        if f == "a2":
            EF.media_luna(c, md, 7, -1.2, 0.3, 2.5); EF.media_luna(c, mt, 6, -0.9, 0.6, 2, alfa=180); EF.impacto(c, md[0] + 6, md[1] + 2, 3)
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("+", "="), "cabeza": CAPUCHA_CUCHILLO, "ancla": (-3, -8),
                  "torso": torso_simple("+", "=", cinto=True), "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "<",
                  "manos": {"idle": ((22, 27), (28, 25)), "w1": ((23, 27), (29, 25)), "w2": ((22, 26), (28, 24)),
                            "a0": ((21, 33), (25, 27)), "a1": ((31, 21), (27, 26)), "a2": ((31, 25), (34, 24))}})

# --------------------------------------------------------------------------------------------- Mercenario
PANUELO_MERCENARIO = ["...kkkkk.....",
                      "..k!!!!!k....",
                      ".k!!*!!!!k!k.",
                      ".k!!!!!!!!?k.",
                      "..k>>>>>k.k?k",
                      "..k/kk>o>k...",
                      "..k>>>>>>>k..",
                      "..k$>**>>k...",
                      "...k$$$$k....",
                      "....kkkk....."]

def mercenario_c():
    """Mercenario: pañuelo rojo anudado, parche, la sonrisa ancha; el espadón a dos manos. Pisa firme; carga el espadón
    por encima del hombro y suelta un tajo en diagonal hasta abajo."""
    # el mercenario no carga por encima de la cabeza: baja el espadón a la cadera, por detrás, y lo sube de abajo arriba
    ANG = {"idle": -1.15, "w1": -1.1, "w2": -1.2, "a0": 2.6, "a1": -0.1, "a2": -0.6}
    def arma(c, p, f, mt, md):
        mandoble(c, md, ANG[f], 16); a = ANG[f]
        if f == "a1": EF.media_luna(c, md, 16, 2.1, a, 4)                         # el tajo de abajo arriba
        if f == "a2": EF.media_luna(c, md, 16, 1.2, a, 5, alfa=210); EF.impacto(c, md[0] + math.cos(a) * 18, md[1] + math.sin(a) * 18, 4)
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("!", "?"), "cabeza": PANUELO_MERCENARIO, "ancla": (-5, -12), "grueso": 1,
                  "torso": torso_jubon("+", "=", "!", "?", ancho=6), "arma": arma, "arma_detras": True, "arma_delante_en": ("idle", "w1", "w2", "a1", "a2"),
                  "poses": CUERPO_GOLPE, "puno": ">", "lienzo": (44, 44), "desplaza": (2, 4),
                  "manos": {"idle": ((25, 23), (27, 22)), "w1": ((25, 24), (27, 23)), "w2": ((24, 23), (26, 22)),
                            "a0": ((17, 27), (18, 27)), "a1": ((28, 24), (30, 24)), "a2": ((29, 22), (31, 22))}})

# --------------------------------------------------------------------------------------------- Cobrador de la Compañía
BOINA_COBRADOR = [".........!!.",
                  "..kkkkkk!!..",
                  ".k++++++!k..",
                  "kk+++++++kk.",
                  "..k<<<<<k...",
                  "..k<<<o<<k..",
                  "..k<<<<<<<k.",
                  ".)k/<GgGk...",
                  "...k////k...",
                  "....kkkk...."]

def cobrador_c():
    """Cobrador de la Compañía: flaco, bigote y sonrisa de oro, boina con pluma roja, el libro de cuentas al cinto; la porra
    con clavos al hombro. Anda suelto y deprisa; levanta la porra y la deja caer."""
    # el cobrador echa atrás la porra y se la clava de frente; del golpe saltan las monedas que se le debían
    ANG = {"idle": -1.2, "w1": -1.15, "w2": -1.25, "a0": 3.0, "a1": 0.0, "a2": 0.0}
    def porra(c, m, a):
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in range(-1, 10):
            x, y = m[0] + ux * k, m[1] + uy * k
            c.pon(x, y, "W" if k < 5 else "L", "arma")
            if k >= 5: c.pon(x + vx, y + vy, "l", "arma"); c.pon(x - vx, y - vy, "W", "arma")
        for k in (6, 8):
            c.pon(m[0] + ux * k + vx * 2, m[1] + uy * k + vy * 2, "H", "arma"); c.pon(m[0] + ux * k - vx * 2, m[1] + uy * k - vy * 2, "H", "arma")
        c.pon(m[0] + ux * 10, m[1] + uy * 10, "H", "arma")
    def arma(c, p, f, mt, md):
        porra(c, md, ANG[f]); a = ANG[f]
        tip = (md[0] + math.cos(a) * 10, md[1] + math.sin(a) * 10)
        if f == "a1": EF.velocidad(c, (tip[0], tip[1]), a, 9, 3)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 4); EF.monedas(c, [(tip[0] + 3, tip[1] - 4), (tip[0] + 6, tip[1] - 2), (tip[0] + 4, tip[1] + 2)], 1)
    def capa(c, p, f):
        cx, cy = p["cadera"]; c.rejilla(cx - 7, cy - 3, ["kkkk", "kRRk", "kGRk", "kkkk"], "libro")
    return a_pie({"ojo": OJO, "pierna": ("+", "="), "brazo": ("+", "="), "cabeza": BOINA_COBRADOR, "ancla": (-4, -12), "grueso": -0.5,
                  "torso": torso_jubon("+", "=", "%", "&", ancho=4), "capa": capa, "arma": arma, "arma_detras": True, "arma_delante_en": ("idle", "w1", "w2", "a1", "a2"),
                  "poses": CUERPO_ESTOCADA, "puno": "<",
                  "manos": {"idle": ((22, 25), (28, 24)), "w1": ((22, 26), (28, 25)), "w2": ((21, 25), (27, 24)),
                            "a0": ((17, 25), (22, 25)), "a1": ((24, 24), (29, 24)), "a2": ((26, 24), (31, 24))}})

# --------------------------------------------------------------------------------------------- Barbero de la Compañía (sanador)
CALVA_BARBERO = ["...kkkkk...",
                 "..k@@@@@k..",
                 ".kp@@@@@@k.",
                 ".kpkkk@kkk.",
                 ".kp@Po@Pk..",
                 "..k@@@@@@k.",
                 "..k~@!!@k..",
                 "...k~~~k..."]

def barbero_c():
    """Barbero de la Compañía: calvo con mechones canos, anteojos, mandil de cuero manchado y la bolsa de cobrar. Es
    sanador y no ataca: sus tres fotogramas de acción son curar: saca la venda, la desenrolla hacia delante y suben motas
    doradas (y cae una moneda en la bolsa)."""
    def torso(c, p):
        torso_simple("p", "i", cinto=False)(c, p)
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(nx - 2, ny + 2), (nx + 3, ny + 2), (cx + 4, cy + 4), (cx - 3, cy + 4)], "L", "mandil", lambda x, y: "q" if (x * 3 + y) % 11 == 0 else ("L" if x < nx + 1 else "l"))
    def capa(c, p, f):
        cx, cy = p["cadera"]
        c.rejilla(cx - 7, cy - 2, [".k.", "kLk", "kll", ".k."], "bolsa")
        if f == "a2": c.pon(cx - 6, cy - 4, "g", "_moneda")
    def arma(c, p, f, mt, md):
        x, y = md
        c.rejilla(x - 1, y - 1, ["PP", "Pp"], "venda")
        largo = {"a0": 2, "a1": 6, "a2": 9}.get(f, 0)
        for k in range(largo): c.pon(x + 2 + k, y + (k // 3), "P" if k % 2 else "p", "_venda")
        if f == "a2":                                    # al curar, suben motas doradas
            for (dx, dy) in ((4, -3), (7, -5), (10, -2), (6, -8), (11, -6)):
                EF.fx(c, x + dx, y + dy, EF.ORO[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, x + dx + ex, y + dy + ey, EF.ORO[1], 160)
    POS = {"a0": dict(cuello=(21, 17)), "a1": dict(cuello=(22, 17), cadera=(21, 27)), "a2": dict(cuello=(22, 17), cadera=(21, 27))}
    POS.update({"w1": zancada("d"), "w2": zancada("t")})
    return a_pie({"ojo": OJO, "pierna": ("e", "u"), "brazo": ("p", "i"), "cabeza": CALVA_BARBERO, "ancla": (-4, -10),
                  "torso": torso, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS, "puno": "@",
                  "manos": {"idle": ((19, 25), (26, 24)), "w1": ((19, 26), (26, 25)), "w2": ((18, 25), (25, 24)),
                            "a0": ((20, 22), (26, 20)), "a1": ((20, 22), (28, 20)), "a2": ((20, 22), (29, 21))}})

# --------------------------------------------------------------------------------------------- Capitán General
SOMBRERO_CAPITAN = ["..........*!%.",
                    "........k*!%..",
                    "....kkkkk*%...",
                    "...k+++++kk...",
                    "kkk+++)+++++kk",
                    "..k#####k.....",
                    "..k####o#k....",
                    "..k#////##k...",
                    "..k##$$##k....",
                    "...k$$$$k....."]

def capitan():
    """Capitán General: sombrero de ala ancha con un penacho enorme, coraza dorada con la banda de mando del bando y la
    gola; el estoque. Pasea erguido; se pone en guardia y tira a fondo."""
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 4, ny), (nx - 1, ny), (nx - 5, ny + 4)], ")", "torso",
               lambda x, y: "g" if x < nx - 1 else (")" if x < (cx + nx) / 2 + 1 else "&"))
        c.linea((nx + 3, ny + 1), (cx - 4, cy - 2), "T", "_banda"); c.linea((nx + 3, ny + 2), (cx - 3, cy - 2), "t", "_banda")
        gola(c, p)
    def arma(c, p, f, mt, md):
        a = {"a0": -0.45, "a1": 0.5, "a2": -0.02}.get(f, -1.0); ux, uy = math.cos(a), math.sin(a)
        c.pon(md[0] - ux, md[1] - uy, "G", "arma"); c.linea((md[0] - uy * 2, md[1] + ux * 2), (md[0] + uy * 2, md[1] - ux * 2), "j", "arma")
        c.linea((md[0] + ux, md[1] + uy), (md[0] + ux * 13, md[1] + uy * 13), "H", "arma")
        tip = (md[0] + ux * 14, md[1] + uy * 14)
        if f == "a1": EF.fx(c, tip[0] + 1, tip[1], EF.BLANCO, 200)                 # la finta: la punta amaga abajo
        if f == "a2": EF.velocidad(c, (tip[0] - 2, tip[1]), a, 13, 2); EF.impacto(c, tip[0] + 1, tip[1], 3)   # y entra a fondo
    POS_CAP = dict(CUERPO_ESTOCADA)
    POS_CAP["a0"] = dict(cadera=(20, 28), cuello=(20, 18), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(16, 32), pie_t=(13, 37))   # en guardia
    POS_CAP["a1"] = dict(POS_CAP["a0"], cuello=(21, 18))
    POS_CAP["a2"] = dict(cadera=(23, 29), cuello=(26, 20), rodilla_d=(29, 31), pie_d=(33, 37), rodilla_t=(18, 33), pie_t=(12, 37))   # a fondo
    def capa(c, p, f):
        cx, cy = p["cadera"]; vu = {"w1": 1, "w2": 2, "a1": 2, "a2": 3}.get(f, 0)
        c.linea((cx - 3, cy - 1), (cx - 6 - vu, cy + 5), "e", "baston"); c.pon(cx - 3, cy - 2, "G", "baston")
    return a_pie({"ojo": OJO, "pierna": ("!", "?"), "brazo": ("!", "?"), "cabeza": SOMBRERO_CAPITAN, "ancla": (-5, -12),
                  "torso": torso, "capa": capa, "arma": arma, "arma_encima": True, "poses": POS_CAP, "puno": "#",
                  "manos": {"idle": ((20, 26), (26, 23)), "w1": ((20, 27), (26, 24)), "w2": ((19, 26), (25, 23)),
                            "a0": ((18, 26), (25, 22)), "a1": ((18, 26), (27, 24)), "a2": ((19, 27), (33, 23))}})

# --------------------------------------------------------------------------------------------- Espíritu contratado
CAPUCHA_ESPIRITU = [".....kk.....",
                    "....kPPk....",
                    "...kPPPpk...",
                    "..kPPpppPk..",
                    "..kPpfffpk..",
                    ".kPpffffffk.",
                    ".kPpfoffofk.",
                    ".kPpffffffk.",
                    ".kPpfgfgffk.",
                    ".kPpffgfffk.",
                    ".kPPpfffppk.",
                    "..kPPpppPk.."]

def espiritu():
    """Espíritu contratado: mortaja pálida y capucha en ojiva con el vacío por cara y la firma de oro; flota y deja
    jirones. Sujeta el contrato con el lacre; para atacar lo despliega y la firma sale disparada como un latigazo de oro."""
    fotos = {}
    FLOTA = {"idle": (0, 0), "w1": (0, -1), "w2": (0, 1), "a0": (-2, 0), "a1": (2, 0), "a2": (3, 0)}
    MANO = {"idle": (28, 23), "w1": (28, 22), "w2": (28, 24), "a0": (25, 19), "a1": (31, 21), "a2": (32, 21)}
    for f in FOTOS:
        dx, dy = FLOTA[f]; d = lambda x, y: (x + dx, y + dy)
        c = Lienzo(W, H, (255, 240, 192), EQ); c.fuerte = ("brazo", "contrato")
        cola = {"w1": 2, "w2": -1, "a1": 3, "a2": 4}.get(f, 0)
        c.poli([d(16, 19), d(25, 19), d(28, 25), d(27, 31), d(22, 34), d(16, 36), d(8 - cola, 33 + (cola > 2)), d(12, 28), d(13, 23)], "p", "tunica",
               lambda x, y: "P" if x < 17 + dx and y < 28 + dy else ("i" if y > 31 + dy or x > 25 + dx else "p"))
        for (x, y) in [(9 - cola, 34), (6 - cola, 33), (12, 36), (4 - cola, 32), (15, 36)]: c.pon(*d(x, y), "i", "tunica")
        c.tramo(d(18, 21), d(15, 24), 3, "p", "i", "brazo_t")
        c.rejilla(15 + dx, 5 + dy, CAPUCHA_ESPIRITU, "cabeza")
        mx, my = MANO[f]
        brazo(c, d(23, 20), ik(d(23, 20), (mx, my), 4, 4, 1), (mx, my), "p", "i", "brazo_d", "i")
        abierto = {"a1": 6, "a2": 8}.get(f, 3)
        for k in range(abierto): c.pon(mx + 1 + k, my - 1, "P", "contrato"); c.pon(mx + 1 + k, my, "p" if k % 2 else "P", "contrato")
        c.pon(mx + 1, my + 1, "!", "contrato"); c.pon(mx + 2, my + 1, "?", "contrato")
        if f in ("a1", "a2"):                            # la firma del contrato, que brilla y se va
            for k in range(4 if f == "a1" else 7): EF.fx(c, mx + abierto + 1 + k * 1.5, my - 1 - (k % 2), EF.ORO[0] if k % 2 else EF.ORO[1])
            if f == "a2": EF.impacto(c, mx + abierto + 12, my - 1, 3, cols=EF.ORO)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- los jinetes
CABEZA_LANZA = ["*!%.........",
                ".*!%........",
                "..kkkkkkk...",
                ".k+!++!++k..",
                "kk+++++++kk.",
                "..k<<<<<k...",
                "..k<<<o<<k..",
                "..k<<<<<<<k.",
                "..k<GgG<k...",
                "...k<<<k...."]

def lanza_sueldo():
    """Lanza a sueldo: caballo ligero alazán con la manta del bando; el jinete de jubón acuchillado y boina de plumas, la
    lanza de torneo a rayas con su arandela. Galopa con la lanza alta y la baja en ristre para la carga."""
    fotos = {}
    LANZA = {"idle": (-0.9, (31, 18)), "w1": (-0.75, (31, 18)), "w2": (-0.8, (31, 17)), "a0": (-1.25, (30, 16)), "a1": (-0.08, (32, 18)), "a2": (-0.04, (34, 18))}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("lanza", "brazo", "mano")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "J", "K", "M", "e", dy=dy, cabeza_baja=1 if f in ("a1", "a2") else 0)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(20, 20), (33, 20), (34, 27), (19, 27)]), "T", "manta", lambda x, y: "T" if y < 25 + dy else "t")
        ade = 2 if f in ("a1", "a2") else 0
        c.tramo((26, 21 + dy), (29, 27 + dy), 3, "+", "=", "pierna_j"); c.tramo((29, 27 + dy), (28, 31 + dy), 2, "+", "=", "pierna_j")
        c.poli(g([(23 + ade, 12), (30 + ade, 12), (31 + ade, 17), (29, 22), (24, 22), (22 + ade, 16)]), "%", "jinete",
               lambda x, y: "+" if (x // 2) % 2 else ("%" if x < 27 + ade else "&"))
        c.rejilla(20 + ade, 2 + dy, CABEZA_LANZA, "cabeza")
        ang, mano = LANZA[f]; mano = (mano[0] + ade, mano[1] + dy); ux, uy = math.cos(ang), math.sin(ang)
        culo = (mano[0] - ux * 12, mano[1] - uy * 12); punta = (mano[0] + ux * 24, mano[1] + uy * 24)
        for k in range(0, 37):
            x, y = culo[0] + ux * k, culo[1] + uy * k
            c.pon(x, y, "%" if (k // 3) % 2 else "!", "lanza")
        punta_acero(c, punta, ang, 3, "lanza")
        tip = (punta[0] + ux * 3, punta[1] + uy * 3)
        if f == "a1": EF.velocidad(c, (tip[0] - 3, tip[1]), ang, 14)
        if f == "a2": EF.impacto(c, tip[0] + 1, tip[1], 5)
        a0 = (mano[0] + ux * 2, mano[1] + uy * 2)
        for k in range(-2, 3): c.pon(a0[0] - uy * k, a0[1] + ux * k, "S", "lanza")                  # la arandela
        brazo(c, (28 + ade, 14 + dy), ik((28 + ade, 14 + dy), mano, 3.5, 3.5, 1), mano, "%", "&", "brazo_d", "e")
        fotos[f] = c.imagen()
    return fotos

SOMBRERO_PISTOLERO = ["...kkkkk....",
                      "..k$$$$$k...",
                      "kk$!!!!!$kk.",
                      "k$$$$$$$$$$k",
                      "..k@@@@@k...",
                      "..k@@@o@@k..",
                      "..k@///@@@k.",
                      "..k@@@@@k...",
                      "...k~~~k...."]

def pistolero():
    """Pistolero montado: caballo castaño nervioso, sombrero de ala con banda roja y bigote; la pistola. Al paso, la
    pistola en alto; para atacar baja el brazo, apunta por delante, dispara (fogonazo y humo) y el humo se queda."""
    fotos = {}
    MANO = {"idle": (34, 17), "w1": (34, 16), "w2": (34, 17), "a0": (34, 14), "a1": (36, 14), "a2": (35, 14)}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("pistola", "brazo", "mano")
        dy = {"w2": 1}.get(f, 0)
        caballo(c, f, "4", "5", "e", "e", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(22, 20), (32, 20), (33, 26), (21, 26)]), "T", "manta", lambda x, y: "T" if y < 24 + dy else "t")
        inc = 1 if f in ("w1", "w2") else 0
        c.tramo((27, 21 + dy), (31, 26 + dy), 3, "+", "=", "pierna_j")
        c.poli(g([(25 + inc, 12), (31 + inc, 11), (34, 15), (32, 21), (26, 21)]), "+", "jinete", lambda x, y: "%" if (x // 2) % 2 else "+")
        c.rejilla(24 + inc, 3 + dy, SOMBRERO_PISTOLERO, "cabeza")
        mx, my = MANO[f]; my += dy; hombro = (30 + inc, 13 + dy)
        brazo(c, hombro, ik(hombro, (mx, my), 4, 4, 1), (mx, my), "+", "=", "brazo_d", "e")
        if f in ("idle", "w1", "w2"):                   # al paso, baja y apuntando al suelo por delante (en alto tapaba la cara)
            c.linea((mx + 1, my), (mx + 5, my + 2), "s", "pistola"); c.pon(mx, my + 1, "W", "pistola")
        else:                                           # por delante, apuntando
            c.linea((mx + 1, my - 1), (mx + 6, my - 1), "s", "pistola"); c.pon(mx, my, "W", "pistola"); c.pon(mx, my + 1, "W", "pistola")
            if f == "a1":                               # el fogonazo: fuego por la boca del cañón, y la bala ya sale
                EF.llamas(c, (mx + 7, my - 1), 0, 5, semilla=3); EF.brillo(c, (mx + 8, my - 1), 3, EF.FUEGO[0], 230)
                EF.bala(c, mx + 19, my - 1, 0)
            if f == "a2":                               # y el humo de la pólvora que se deshace
                EF.humo(c, (mx + 11, my - 3), 3, semilla=4); EF.humo(c, (mx + 14, my - 5), 2.5, semilla=5, fuerza=150)
                EF.impacto(c, mx + 21, my - 1, 3)
        fotos[f] = c.imagen()
    return fotos

BORGONOTA = ["..k!!.....",
             ".k!*!kk...",
             "..kk))kk..",
             ".k)gg))&k.",
             "k)gg)))&&k",
             "kkkkkkkkkk",
             "k)oo)k)o&k",
             "k)))))))&k",
             "k)k)k)k)&k",
             ".k))))))k.",
             "..kkkkkk.."]

def testera_oro(c, f, dy):
    """la testera de verdad: el caballo sigue pardo y encima lleva una placa dorada que baja de la frente hasta encima
    del hocico (filo claro arriba, borde oscuro abajo), el ojo asoma por su agujero, una crinera de láminas por el cuello
    y un penacho rojo entre las orejas, como el del yelmo del jinete"""
    s_ = -2 if TRANCO[f] == "encabritado" else 0
    y = lambda v: v + dy + s_
    c.poli([(44, y(12)), (46, y(12)), (52, y(17)), (52, y(18)), (50, y(18)), (45, y(14)), (44, y(14))], "G", "testera")
    placa = [q for q, v in c.px.items() if v[1] == "testera"]
    for (px, py) in placa:                                   # filo claro arriba, borde oscuro abajo
        if (px, py - 1) not in placa: c.pon(px, py, "g", "testera")
        elif (px, py + 1) not in placa: c.pon(px, py, "j", "testera")
    c.pon(47, y(14), "k", "testera"); c.pon(47, y(15), "f", "testera")              # el agujero del ojo
    c.pon(50, y(16), "j", "testera"); c.pon(51, y(17), "j", "testera")              # el remache
    for k, (px, py) in enumerate(((41, 14), (40, 16), (38, 18), (37, 20))):          # la crinera: láminas por el cuello
        c.pon(px, y(py), "g" if k % 2 == 0 else "G", "crinera"); c.pon(px + 1, y(py), "G", "crinera"); c.pon(px, y(py + 1), "j", "crinera")
    for (px, py, col) in ((43, 10, "!"), (44, 9, "!"), (44, 10, "?"), (45, 8, "!")):  # el penacho
        c.pon(px, y(py), col, "penacho")

def coracero():
    """Coracero: caballo bardado en oro (testera y gualdrapa del bando), coraza y borgoñota doradas con penacho; la espada.
    Carga pesado; alza la espada y tajo de arriba abajo por encima del cuello del caballo."""
    fotos = {}
    ANG = {"idle": -1.3, "w1": -1.25, "w2": -1.35, "a0": -2.4, "a1": -0.5, "a2": 0.5}
    MANO = {"idle": (31, 16), "w1": (31, 16), "w2": (31, 15), "a0": (27, 9), "a1": (34, 13), "a2": (35, 19)}
    for f in FOTOS:
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("espada", "brazo", "mano")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "4", "5", "5", "e", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        testera_oro(c, f, dy)
        c.poli(g([(14, 20), (39, 19), (42, 26), (41, 35), (36, 34), (31, 36), (26, 34), (21, 36), (16, 34), (12, 35), (11, 26)]), "T", "gualdrapa",
               lambda x, y: "t" if y >= 33 + dy else ("g" if y == 20 + dy else "T"))
        c.tramo((26, 21 + dy), (29, 27 + dy), 3, ")", "&", "pierna_j"); c.tramo((29, 27 + dy), (28, 31 + dy), 2, ")", "&", "pierna_j")
        c.poli(g([(22, 11), (30, 11), (31, 17), (29, 22), (24, 22), (21, 16)]), ")", "jinete", lambda x, y: "g" if x < 25 else (")" if x < 28 else "&"))
        c.linea((23, 13 + dy), (29, 20 + dy), "T", "_banda")
        c.rejilla(21, 2 + dy, BORGONOTA, "yelmo")
        mx, my = MANO[f]; my += dy
        brazo(c, (28, 14 + dy), ik((28, 14 + dy), (mx, my), 3.5, 3.5, 1), (mx, my), ")", "&", "brazo_d", "&")
        mandoble(c, (mx, my), ANG[f], 12); a = ANG[f]
        if f == "a1": EF.media_luna(c, (mx, my), 13, a - 1.2, a, 3.5)            # el tajo desde el caballo
        if f == "a2": EF.impacto(c, mx + math.cos(a) * 14, my + math.sin(a) * 14, 4)
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Alabardero a sueldo", alabardero), ("piquero", "Piquero", piquero_c), ("cazador", "Ballestero", ballestero),
          ("arcanista", "Hechicero a sueldo", hechicero_c), ("paladin", "Escudero de Oro", escudero_oro), ("picaro", "Cuchillo de alquiler", cuchillo),
          ("mercenario", "Mercenario", mercenario_c), ("cobrador", "Cobrador", cobrador_c), ("barbero", "Barbero", barbero_c),
          ("lider", "Capitán General", con_habilidad(capitan, FAC)), ("eco", "Espíritu contratado", espiritu), ("jinete", "Lanza a sueldo", lanza_sueldo),
          ("hostigador", "Pistolero montado", pistolero), ("catafracto", "Coracero", coracero)]

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = [(k, n, f()) for k, n, f in TROPAS if not pedidos or k in pedidos]
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista); print("ok", FAC, [k for k, _, _ in lista])
