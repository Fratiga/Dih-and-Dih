"""Los Natonocturnos de Nikaalia en el tablero: seis fotogramas por tropa (ocho el que vuela), con tablero_anim.py,
sacados de los retratos del usuario (26-dic-2026): una mafia de familias que vive de noche; piel grisácea, ojos que
brillan, ropa oscura de ciudad (chaquetas pardas, abrigos grises, trajes negros), el alquimista de orejas de murciélago,
el matasanos de sombrero de seta, el caballo negro del correo y el murciélago espía.

Lo corregido en Balutia vale aquí: el codo del brazo de atrás hacia delante (el brazo cuelga pegado al cuerpo), sin pico
de pecho ni cabeza echada atrás, chaquetas y abrigos por encima de las piernas y abiertos con el paso, ropa con su
material. Ataques de mafia: golpes bajos y sucios, emboscadas desde la sombra, disparos a quemarropa, el capo que manda
y el Don que no se mancha las manos. Al generar, el revisor anota lo que pisa una cabeza.
Uso: python tablero_nikaalia.py [clase ...] [--exportar]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tablero_anim import *
from tablero_anim import hoja as hoja_rev
from habilidades_lider import con_habilidad, HABILIDAD
from tablero_anim import a_pie as _a_pie_comun
def a_pie(spec):
    """el muñeco común con el hombro de atrás pegado al de delante: con la espalda recogida, si nace más atrás el brazo
    asoma por detrás de la espalda y hace joroba"""
    spec.setdefault("hombro_t", 0.3); return _a_pie_comun(spec)

def torso_simple(col, sombra, cinto=True, ancho=5):
    """el torso de tablero_anim con la espalda recogida: no se abre por detrás más que la nuca (una espalda ancha por
    detrás hacía joroba y dejaba la cabeza echada atrás); el pecho, igual"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + ancho - 2, cy - 2), (nx + ancho - 1, ny + 3), (nx + ancho - 2, ny), (nx - 3, ny), (nx - 4, ny + 2)], col, "torso",
               lambda x, y: col if x < (cx + nx) / 2 else sombra)
        if cinto: c.linea((cx - ancho + 1, cy - 2), (cx + ancho - 2, cy - 3), "e", "_cinto"); c.pon(cx - 1, cy - 2, "G", "_cinto")
    return t
import tropas_px
from tropas_px import PAL
import efectos as EF

FAC = "nikaalia"
OJO = (255, 154, 90)
PAL.update({"%": (104, 82, 58), "&": (74, 58, 42), "|": (50, 40, 30),               # la chaqueta parda del matón
            "!": (124, 122, 116), "?": (92, 90, 86), "(": (62, 60, 58),             # el abrigo gris del guardaespaldas
            "[": (58, 56, 62), "]": (40, 38, 44), ";": (24, 24, 28),               # trajes y capuchas negras
            "$": (152, 140, 128), ")": (108, 100, 92),                              # piel grisácea
            "<": (168, 116, 228), ">": (110, 72, 160),                              # el líquido morado del alquimista
            "{": (96, 72, 50), "}": (66, 50, 36),                                   # cuero
            "~": (116, 42, 42), "^": (76, 28, 30),                                  # el granate de la bufanda
            "*": (206, 164, 72), "+": (144, 106, 42),                               # oro
            "#": (116, 96, 72), "@": (80, 66, 50),                                  # la piel del abrigo del Don
            "/": (140, 44, 40),                                                     # los cuadros del pañuelo
            "-": (104, 112, 134), "_": (72, 78, 98),                                # la piel gris azulada del alquimista
            "=": (88, 72, 96), "'": (62, 52, 70), ",": (132, 182, 206),             # el sombrero de seta y sus motas
            "`": (126, 102, 86), '"': (90, 72, 62), ":": (104, 76, 72),            # el murciélago: pelo, sombra, membrana
            "ñ": (84, 56, 58), "Ñ": (60, 40, 44), "ç": (150, 124, 104),            # membrana fina, membrana del ala de atrás, hueso claro
            "0": (255, 214, 128),                                                   # la luz del farol y la brasa del puro
            "1": (156, 162, 170), "2": (108, 112, 120)})                            # rayas del traje del capo, hierro

# --------------------------------------------------------------------------------------------- el revisor
CHOQUES = []; _AHORA = [""]
_pon0 = tropas_px.Lienzo.pon
def _pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza" and not p.startswith("_"): CHOQUES.append((_AHORA[0], p, q))
    _pon0(self, x, y, c, p)
tropas_px.Lienzo.pon = _pon

# --------------------------------------------------------------------------------------------- cabezas
GORRA_MATON = [".kkkkkk...",
               "k]]]]]]k..",
               "k]]]]]]]kk",
               "kkkkkkkkk.",
               "k$$o$$ok..",
               "k$$$$$)k..",
               "k$)$)$)k..",
               ".k$$$)k...",
               "..kkkk...."]
CABEZA_VARA = ["..kkkk....",
               ".k$$$$k...",
               "k$$$$$)k..",
               "k$o$$o)k..",
               "k/^/^/^k..",
               "k^/^/^/k..",
               ".k/^/^k...",
               "..kkkk...."]
CALVO_GUARDA = ["..kkkkk...",
                ".k$$$$)k..",
                "k$$$$$))k.",
                "k$$o$o$)k.",
                "k$$$$$$)k.",
                "k$)$$$))k.",
                ".k$$$$)k..",
                "..kkkkk..."]
CAPUCHA_SICARIO = ["...kkkk...",
                   "..k[[[]k..",
                   ".k[[]]]]k.",
                   "k[[kkkk]k.",
                   "k[]kokok..",
                   "k[]~~~~k..",
                   "k[]~~^^k..",
                   ".k]]^^k...",
                   "..kkkk...."]
SOMBRERO_PISTOLERO = ["...kkkk....",
                      "..k[[[]k...",
                      ".k[[[]]]k..",
                      "kkkkkkkkkkk",
                      "..k$o$ok...",
                      "..k$$$)k...",
                      "..k$)$)k...",
                      "...kkkk...."]
OREJAS_ALQUIMISTA = ["k.......k.",
                     "kk.kkk.kk.",
                     "k-k---k_k.",
                     ".k-----_k.",
                     ".k-o--o_k.",
                     ".k-----_k.",
                     "..k-__-k..",
                     "...kkkk..."]
SETA_MATASANOS = ["....kkkkkkkk....",
                  "..kk===,====kk..",
                  ".k=,=====,==''k.",
                  "k=====,====='''k",
                  "kkkkkkkkkkkkkkkk",
                  ".....k$$$$)k....",
                  ".....k$o$o)k....",
                  ".....k$$$$)k....",
                  "......k$$)k.....",
                  ".......kkk......"]
GORRO_FAMILIA = ["..kkkkk...",
                 ".k]]]]]k..",
                 "k]]]]]]]k.",
                 "k];;;;;;k.",
                 "k;;o;;o;k.",
                 "k;;;;;;;k.",
                 ".k;;;;;k..",
                 "..kkkkk..."]
PELO_CAPO = ["..kkkkk...",
             ".k;;;;;k..",
             "k;;;;$$$k.",
             "k;$$$o$ok.",
             "k;$$$$$)k.",
             ".k$$$)$k..",
             "..k$$)k...",
             "...kkk...."]
SOMBRERO_DON = ["...kkkk.....",
                "..k[[[]k....",
                ".k;;;;;;k...",
                "kkkkkkkkkkk.",
                ".k$$o$o$k...",
                ".k$$$$$)k...",
                ".k$$$$)k{{0.",
                "..k$$$)k....",
                "...kkkk....."]
GORRA_CORREO = [".kkkkkk..",
                "k]]]]]]kk",
                "kkkkkkkkk",
                "k$$o$ok..",
                "k$$$$)k..",
                ".k$$)k...",
                "..kkk...."]

# --------------------------------------------------------------------------------------------- piezas
def falda(col, som, bajo, largo=3):
    """el bajo de una chaqueta o un abrigo, por encima de las dos piernas: cae sobre cada muslo y se abre con el paso
    (una muesca entre las piernas), así las piernas salen de debajo y no lo atraviesan; largo: cuánto baja por el muslo"""
    def f(c, p):
        cx, cy = p["cadera"]; k = min(0.95, largo / 6.0)
        rt = (cx + (p["rodilla_t"][0] - cx) * k, cy + (p["rodilla_t"][1] - cy) * k)
        rd = (cx + (p["rodilla_d"][0] - cx) * k, cy + (p["rodilla_d"][1] - cy) * k)
        mid = ((rt[0] + rd[0]) / 2, min(rt[1], rd[1]) - 0.5)
        atras = max(rt[0] - 2.5, cx - 6.5)              # el bajo de atrás sigue la línea de la espalda, no sale hacia atrás
        c.poli([(cx - 5, cy - 2), (cx + 4, cy - 3), (rd[0] + 2.5, rd[1]), (rd[0] - 1, rd[1] + 1), mid, (rt[0] + 1, rt[1] + 1), (atras, rt[1])], col, "faldon",
               lambda x, y: bajo if y >= min(rt[1], rd[1]) else (col if x < cx else som))
    return f

def tubo(c, mano, ang, L=11, pieza="arma"):
    """el tubo de hierro del matón, con su luz"""
    ux, uy = math.cos(ang), math.sin(ang)
    a, b = (mano[0] - ux * 2, mano[1] - uy * 2), (mano[0] + ux * L, mano[1] + uy * L)
    c.linea(a, b, "2", pieza); c.linea((a[0] - uy * 0.7, a[1] + ux * 0.7), (b[0] - uy * 0.7, b[1] + ux * 0.7), "1", pieza)
    return b

def vara_clavos(c, mt, md, atras=9, delante=9, pieza="arma"):
    """la vara larga de madera con clavos en la punta"""
    a = angulo(mt, md); ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
    culo = (mt[0] - ux * atras, mt[1] - uy * atras); punta = (md[0] + ux * delante, md[1] + uy * delante)
    asta(c, culo, punta, "{", "}", pieza)
    for k in (1, 3, 5):
        q = (punta[0] - ux * k, punta[1] - uy * k)
        c.pon(q[0] + vx * 1.4, q[1] + vy * 1.4, "1", pieza); c.pon(q[0] - vx * 1.4, q[1] - vy * 1.4, "1", pieza)
    return punta, a

def maletin(c, x, y, pieza="maletin"):
    """el maletín negro de cuero con su cierre de latón y el asa"""
    c.rejilla(x, y, [".kkk...", "k;;;;;k", "k]]]]]k", "k]*]]]k", "k];;;;k", "kkkkkkk"], pieza)

def cuchillo_curvo(c, mano, ang, L=5, pieza="arma"):
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for k in range(1, L + 1):
        cur = (k / L) ** 2 * 1.5
        c.pon(mano[0] + ux * (k + 1) + vx * cur, mano[1] + uy * (k + 1) + vy * cur, "1" if k < L else "2", pieza)
    c.pon(mano[0] + ux * 0.5, mano[1] + uy * 0.5, "}", pieza)
    return (mano[0] + ux * (L + 1) + vx * 1.5, mano[1] + uy * (L + 1) + vy * 1.5)

def revolver(c, mano, ang, pieza="arma"):
    """el revólver: el cañón corto, el tambor y la culata bajo la mano"""
    ux, uy = math.cos(ang), math.sin(ang)
    for k in range(1, 5): c.pon(mano[0] + ux * k, mano[1] - 1 + uy * k, "2" if k < 4 else "1", pieza)
    c.pon(mano[0] + ux, mano[1] + uy, "1", pieza); c.pon(mano[0], mano[1] + 1, "{", pieza); c.pon(mano[0] - 1, mano[1] + 2, "}", pieza)
    return (mano[0] + ux * 5, mano[1] - 1 + uy * 5)

def tunica_larga(col, som, bajo):
    """un abrigo o una bata hasta los pies (sin piernas a la vista), con el bajo que se mece"""
    def t(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]; pd = p["pie_d"]
        mece = max(-1, min(1, round((pd[0] - 25) / 2)))
        c.poli([(nx - 4, ny), (nx + 3, ny), (cx + 5, cy - 2), (cx + 6 + mece, 37), (cx + mece, 38), (cx - 6 + mece, 37), (cx - 5, cy - 2)], col, "tunica",
               lambda x, y: bajo if y > 34 else (col if x < (nx + cx) / 2 else som))
    return t

PASOS = {"w1": zancada("d"), "w2": zancada("t")}

SUCIO = ((240, 222, 255), (176, 124, 226), (98, 60, 146))       # el golpe de Nikaalia: violeta de callejón, nunca el destello azul
SANGRE = ((196, 52, 52), (132, 30, 36))
def golpe_sucio(c, x, y, tam=4, sangre=2, semilla=1):
    """el golpe de los bajos fondos: un chasquido violeta y unas gotas de sangre que salen hacia delante"""
    EF.impacto(c, x, y, tam, cols=SUCIO)
    for k in range(sangre):
        dx = 2 + (k * 3 + semilla) % 4; dy = ((k * 5 + semilla * 3) % 5) - 2
        EF.fx(c, x + dx, y + dy, SANGRE[k % 2], 240); EF.fx(c, x + dx + 1, y + dy + 1, SANGRE[1], 200)

def crujido(c, x, y):
    """las rayitas del hueso que cruje (rodillas, costillas)"""
    for (dx, dy) in ((-2, -2), (2, -2), (-2, 2), (2, 2)):
        EF.fx(c, x + dx, y + dy, SUCIO[0], 230); EF.fx(c, x + dx * 1.5, y + dy * 1.5, SUCIO[1], 200)

# --------------------------------------------------------------------------------------------- Matón
def maton():
    """Matón: gorra plana, chaqueta parda gastada y el tubo de hierro al hombro. Pelea sucio: se enrosca con el tubo
    bajo y atrás, lo descarga a ras de suelo en las rodillas y termina el arco con el tubo arriba."""
    ANG = {"idle": -1.25, "w1": -1.2, "w2": -1.3, "a0": 2.75, "a1": 0.2, "a2": -0.75}
    def arma(c, p, f, mt, md):
        punta = tubo(c, md, ANG[f])
        if f == "a1": EF.media_luna(c, md, 10, 1.6, 0.25, 3, cols=SUCIO); EF.humo(c, (punta[0] - 3, 37), 1.6, semilla=2, fuerza=130)
        if f == "a2": golpe_sucio(c, 35, 31, 4, 3); crujido(c, 35, 31)
    POS = dict(CUERPO_GOLPE)
    POS["a0"] = dict(cadera=(18, 29), cuello=(18, 19), rodilla_d=(23, 32), pie_d=(27, 37), rodilla_t=(14, 33), pie_t=(11, 37))
    POS["a1"] = dict(cadera=(21, 30), cuello=(24, 21), rodilla_d=(27, 33), pie_d=(31, 37), rodilla_t=(16, 34), pie_t=(11, 37))
    POS["a2"] = dict(cadera=(22, 28), cuello=(24, 18), rodilla_d=(27, 32), pie_d=(30, 37), rodilla_t=(17, 33), pie_t=(13, 37))
    return a_pie({"ojo": OJO, "pierna": ("]", ";"), "brazo": ("%", "&"), "cabeza": GORRA_MATON, "ancla": (-4, -10), "bota": "}}}",
                  "torso": torso_simple("%", "&", cinto=False), "faldon": falda("%", "&", "|", 2), "arma": arma, "arma_encima": True,
                  "poses": POS, "puno": "$",
                  "manos": {"idle": ((19, 26), (26, 24)), "w1": ((20, 27), (27, 25)), "w2": ((19, 26), (26, 24)),
                            "a0": ((17, 29), (16, 30)), "a1": ((23, 30), (25, 31)), "a2": ((25, 22), (28, 20))}})

# --------------------------------------------------------------------------------------------- Matón de la vara
def maton_vara():
    """Matón de la vara: rapado, el pañuelo a cuadros tapándole la cara y la vara larga con clavos. Contra los jinetes
    no pincha: barre a ras de suelo para tumbar las patas del caballo y remata de punta."""
    def arma(c, p, f, mt, md):
        punta, a = vara_clavos(c, mt, md)
        # la vara pasa por dentro de los puños: el brazo de delante se pinta después y el puño de atrás encima del asta
        for (dx, dy) in ((0, 0), (1, 0), (0, -1), (1, -1)): c.pon(mt[0] + dx, mt[1] + dy, "$" if dy == 0 else ")", "mano_atras")
        if f == "a1":                                   # el barrido a ras de suelo levanta polvo
            EF.velocidad(c, (punta[0] - 2, punta[1] - 2), math.pi, 9, 2, col=SUCIO[1])
            for (dx, s_) in ((-1, 3), (-7, 4), (-13, 5)): EF.humo(c, (punta[0] + dx, 37), 1.8, semilla=s_, fuerza=150)
        if f == "a2": golpe_sucio(c, punta[0] + 1, punta[1], 4, 2, 2)
    POS = dict(CUERPO_GOLPE)
    POS["a0"] = dict(cadera=(18, 29), cuello=(18, 19), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(14, 33), pie_t=(11, 37))
    POS["a1"] = dict(cadera=(21, 31), cuello=(25, 23), rodilla_d=(28, 33), pie_d=(32, 37), rodilla_t=(15, 35), pie_t=(9, 37))
    POS["a2"] = dict(cadera=(22, 29), cuello=(24, 19), rodilla_d=(27, 32), pie_d=(30, 37), rodilla_t=(16, 33), pie_t=(12, 37))
    return a_pie({"ojo": OJO, "pierna": ("]", ";"), "brazo": ("$", ")"), "cabeza": CABEZA_VARA, "ancla": (-4, -9), "bota": "}}}",
                  "torso": torso_simple("{", "}", cinto=False), "faldon": falda("{", "}", "|", 2), "arma": arma,
                  "poses": POS, "puno": "$",
                  # al paso, la vara en vertical delante del cuerpo, apoyada en el suelo y a dos manos (su retrato)
                  "manos": {"idle": ((27, 28), (27, 21)), "w1": ((28, 29), (28, 22)), "w2": ((27, 28), (27, 21)),
                            "a0": ((16, 28), (21, 28)), "a1": ((24, 31), (29, 34)), "a2": ((23, 27), (28, 23))}})

# --------------------------------------------------------------------------------------------- Guardaespaldas
def guardaespaldas():
    """Guardaespaldas: calvo y corpulento, el abrigo gris largo y el maletín negro. Tropa pesada y lenta: alza el maletín
    a dos manos por delante de la cabeza y lo estampa contra el suelo; la onda tumba a los que están cerca."""
    esc = lambda v: (round(20 + (v[0] - 20) * 1.2) + 2, round(37 + (v[1] - 37) * 1.2) + 5)
    def encima(c, p, f):
        m = esc(MANOS[f][1])
        if f in ("a0", "a1"):                            # a dos manos: el maletín entre las dos
            maletin(c, m[0] - 2, m[1] - 4)
        else: maletin(c, m[0] - 1, m[1] - 1)
        if f == "a1": EF.velocidad(c, (m[0] + 1, m[1] - 6), -1.3, 6, 3, col=SUCIO[1])
        if f == "a2":                                    # contra el suelo: la onda a ras de tierra y el polvo
            x, y = m[0] + 3, 41
            golpe_sucio(c, x + 1, y - 3, 5, 0)
            EF.velocidad(c, (x + 6, y), 0, 7, 2, col=SUCIO[1]); EF.velocidad(c, (x - 6, y), math.pi, 5, 2, col=SUCIO[1])   # la onda a ras de suelo
            for (dx, s_) in ((-5, 2), (6, 3), (10, 4)): EF.humo(c, (x + dx, y - 1), 1.8, semilla=s_, fuerza=160)
    MANOS = {"idle": ((21, 28), (25, 29)), "w1": ((22, 29), (26, 30)), "w2": ((21, 28), (25, 29)),
             "a0": ((28, 15), (30, 15)), "a1": ((28, 22), (30, 22)), "a2": ((26, 31), (29, 32))}
    POS = dict(CUERPO_GOLPE)               # tropa pesada: golpea erguido; al estampar dobla las rodillas, no la espalda
    POS["a0"] = dict(cadera=(19, 27), cuello=(19, 17), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(16, 32), pie_t=(13, 37))
    POS["a1"] = dict(cadera=(20, 28), cuello=(21, 18), rodilla_d=(24, 32), pie_d=(27, 37), rodilla_t=(16, 33), pie_t=(13, 37))
    POS["a2"] = dict(cadera=(21, 30), cuello=(23, 21), rodilla_d=(26, 33), pie_d=(28, 37), rodilla_t=(16, 34), pie_t=(13, 37))
    return a_pie({"ojo": OJO, "pierna": ("]", ";"), "brazo": ("!", "?"), "cabeza": CALVO_GUARDA, "ancla": (-3, -9), "bota": ";;;;",
                  "lienzo": (44, 44), "desplaza": (2, 5), "escala": 1.2, "grueso": 1,
                  "torso": torso_simple("!", "?", cinto=False, ancho=5), "faldon": falda("!", "?", "(", 5), "arma": lambda c, p, f, mt, md: None,
                  "encima": encima, "poses": POS, "puno": "$", "manos": MANOS})

# --------------------------------------------------------------------------------------------- Sicario
def sicario():
    """Sicario: capucha negra, la bufanda granate hasta la nariz y el cuchillo curvo. Embosca: se funde en la sombra,
    sale de ella pegado al blanco y le abre un tajo de abajo arriba."""
    AG = dict(cadera=(19, 29), cuello=(22, 20), rodilla_t=(15, 33), pie_t=(12, 37), rodilla_d=(24, 32), pie_d=(27, 37))
    POS = {"idle": AG, "w1": dict(AG, rodilla_d=(25, 33), pie_d=(29, 37), rodilla_t=(15, 34), pie_t=(11, 37)),
           "w2": dict(AG, rodilla_t=(21, 33), pie_t=(23, 37), rodilla_d=(20, 34), pie_d=(16, 37)),
           "a0": dict(cadera=(17, 31), cuello=(18, 23), rodilla_t=(12, 34), pie_t=(9, 37), rodilla_d=(22, 34), pie_d=(24, 37)),
           "a1": dict(cadera=(26, 31), cuello=(29, 23), rodilla_t=(21, 34), pie_t=(17, 37), rodilla_d=(30, 33), pie_d=(32, 37)),
           "a2": dict(cadera=(26, 28), cuello=(28, 19), rodilla_t=(21, 33), pie_t=(17, 37), rodilla_d=(30, 32), pie_d=(33, 37))}
    def arma(c, p, f, mt, md):
        a = {"a0": 1.2, "a1": 0.9, "a2": -1.1}.get(f, 0.8)
        punta = cuchillo_curvo(c, md, a)
        if f == "a2":                                   # el tajo de abajo arriba, con la sangre que sigue a la hoja
            EF.media_luna(c, md, 7, 1.0, -1.1, 2.5, cols=SUCIO)
            for k, (dx, dy) in enumerate(((3, 4), (5, 1), (6, -2))): EF.fx(c, md[0] + dx, md[1] + dy, SANGRE[k % 2], 240)
    def capa(c, p, f):
        SOMBRA = ((70, 66, 80), (44, 42, 54), (26, 26, 32))
        if f == "a0":                                   # se funde en la sombra: humo negro que lo envuelve hasta la cintura
            cx, cy = p["cadera"]
            for (dx, dy, s_) in ((-5, 0, 1), (2, -3, 2), (-2, 5, 3), (5, 4, 4), (0, 2, 5)):
                EF.humo(c, (cx + dx, cy + dy), 3.2, semilla=s_, cols=SOMBRA, fuerza=190)
        if f == "a1":                                   # y sale de ella pegado al otro: la estela de sombra queda donde estaba
            for (x, y, r, s_) in ((12, 30, 3, 6), (16, 28, 2.6, 7), (20, 31, 2.2, 8)):
                EF.humo(c, (x, y), r, semilla=s_, cols=SOMBRA, fuerza=150)
    MANOS = {"idle": ((21, 29), (25, 27)), "w1": ((22, 29), (26, 27)), "w2": ((21, 28), (25, 26)),
             "a0": ((18, 31), (21, 31)), "a1": ((27, 30), (31, 31)), "a2": ((27, 26), (33, 18))}
    return a_pie({"ojo": OJO, "pierna": ("]", ";"), "brazo": ("[", "]"), "cabeza": CAPUCHA_SICARIO, "ancla": (-4, -10), "bota": ";;;",
                  "torso": torso_simple("[", "]", cinto=False, ancho=4), "capa": capa, "arma": arma, "poses": POS, "puno": ";",
                  "brazo_t_tras_pierna": True, "manos": MANOS})

# --------------------------------------------------------------------------------------------- Pistolero de callejón
def pistolero():
    """Pistolero de callejón: sombrero negro de ala y traje oscuro; el revólver. No apunta: desenfunda en la cadera,
    dispara desde ahí abanicando el percutor con la otra mano y el arma le salta hacia arriba con el segundo tiro."""
    def arma(c, p, f, mt, md):
        a = {"idle": -1.3, "w1": -1.25, "w2": -1.35, "a0": 1.35, "a1": 0.0, "a2": -0.45}[f]
        boca = revolver(c, md, a)
        if f == "a1":
            EF.llamas(c, (boca[0] + 1, boca[1]), 0, 4, semilla=2); EF.brillo(c, (boca[0] + 2, boca[1]), 3, EF.FUEGO[0], 230)
            EF.bala(c, boca[0] + 9, boca[1], 0, 6)
        if f == "a2":                                   # el segundo tiro, con el arma saltando, y el humo del primero
            EF.llamas(c, (boca[0] + 1, boca[1]), a, 3, semilla=6); EF.bala(c, boca[0] + 7, boca[1] - 3, a, 5)
            EF.humo(c, (boca[0] - 1, boca[1] + 3), 2.2, semilla=4, fuerza=150)
            golpe_sucio(c, 36, 25, 3, 2, 3)
    def encima(c, p, f):                                # al abanicar, la palma de la otra mano pasa por encima del percutor
        if f in ("a1", "a2"):
            m = MANOS[f][1]; c.rejilla(m[0] - 1, m[1] - 3, [".kk.", "k$$k", ".kk."], "mano_abanico")
    MANOS = {"idle": ((19, 27), (27, 22)), "w1": ((20, 28), (28, 23)), "w2": ((19, 27), (27, 22)),
             "a0": ((21, 27), (24, 28)), "a1": ((25, 25), (27, 27)), "a2": ((25, 24), (27, 26))}
    POS = dict(CUERPO_ESTOCADA)
    POS["a0"] = dict(cadera=(20, 29), cuello=(20, 19), rodilla_d=(24, 32), pie_d=(27, 37), rodilla_t=(16, 33), pie_t=(12, 37))
    POS["a1"] = dict(cadera=(21, 29), cuello=(22, 19), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(16, 33), pie_t=(12, 37))
    POS["a2"] = dict(cadera=(20, 29), cuello=(21, 19), rodilla_d=(25, 32), pie_d=(28, 37), rodilla_t=(16, 33), pie_t=(12, 37))
    return a_pie({"ojo": OJO, "pierna": ("]", ";"), "brazo": ("[", "]"), "cabeza": SOMBRERO_PISTOLERO, "ancla": (-4, -9), "bota": ";;;",
                  "torso": torso_simple("[", "]", cinto=False), "faldon": falda("[", "]", ";", 2), "arma": arma, "arma_encima": True,
                  "encima": encima, "poses": POS, "puno": "$", "manos": MANOS})

# --------------------------------------------------------------------------------------------- Alquimista de Bajovela
def alquimista():
    """Alquimista de Bajovela: piel gris azulada, orejas de murciélago y ojos violeta, el mandil de cuero; el frasco de
    líquido morado. Lo agita, lo lanza en arco y revienta en una nube violeta que alcanza a los de alrededor."""
    MORADO = ((220, 186, 255), (168, 116, 228), (110, 72, 160))
    def arma(c, p, f, mt, md):
        if f in ("idle", "w1", "w2", "a0"):
            c.rejilla(md[0] - 1, md[1] - 3, [".k.", "k<k", "k>k"], "frasco")
            if f == "a0":
                for (dx, dy) in ((2, -4), (-1, -5), (1, -6)): EF.fx(c, md[0] + dx, md[1] + dy, MORADO[0], 200)      # burbujas al agitarlo
        if f == "a1": EF.frasco(c, md[0] + 6, md[1] - 11, giro=1, liquido=MORADO, estela=[(md[0] + 2, md[1] - 5), (md[0] + 4, md[1] - 10)])
        if f == "a2":
            x, y = md[0] + 12, md[1] - 2
            EF.humo(c, (x, y), 4.5, semilla=6, cols=MORADO, fuerza=220); EF.ondas(c, (x, y), (4,), 3, cols=MORADO)
            for (dx, dy) in ((-5, -3), (4, -4), (5, 2), (-4, 3)): EF.fx(c, x + dx, y + dy, (230, 240, 250), 230)
    POS = {"a0": dict(cuello=(19, 19), cadera=(19, 28), rodilla_t=(15, 33), pie_t=(12, 37), rodilla_d=(23, 32), pie_d=(26, 37)),
           "a1": dict(cuello=(22, 18), cadera=(21, 28), rodilla_t=(16, 33), pie_t=(12, 37), rodilla_d=(25, 32), pie_d=(28, 37)),
           "a2": dict(cuello=(22, 18), cadera=(21, 28), rodilla_t=(16, 33), pie_t=(12, 37), rodilla_d=(25, 32), pie_d=(28, 37)),
           "w1": zancada("d"), "w2": zancada("t")}
    return a_pie({"ojo": (192, 138, 255), "pierna": ("_", ";"), "brazo": ("-", "_"), "cabeza": OREJAS_ALQUIMISTA, "ancla": (-4, -8), "bota": "}}}",
                  "torso": torso_simple("{", "}", cinto=False), "faldon": falda("{", "}", "|", 3), "arma": arma, "arma_encima": True,
                  "poses": POS, "puno": "-",
                  "manos": {"idle": ((18, 26), (26, 24)), "w1": ((19, 27), (27, 25)), "w2": ((18, 26), (26, 24)),
                            "a0": ((19, 26), (26, 22)), "a1": ((20, 26), (29, 22)), "a2": ((21, 26), (28, 20))}})

# --------------------------------------------------------------------------------------------- Matasanos de la familia
def matasanos():
    """Matasanos de la familia: el sombrero enorme de seta con motas azules, la cara pálida y la bata oscura hasta los
    pies. Sanador: no ataca; alza la mano y le salen esporas que flotan hacia los suyos y los curan."""
    ESPORA = ((214, 240, 250), (132, 182, 206), (84, 120, 150))
    def arma(c, p, f, mt, md):
        if f == "a0": EF.brillo(c, (md[0] + 1, md[1] - 2), 2.5, ESPORA[0], 180)
        if f in ("a1", "a2"):
            for (dx, dy) in [(3, -3), (6, -6), (2, -8), (8, -2), (5, -10), (10, -6)][: 3 if f == "a1" else 6]:
                EF.fx(c, md[0] + dx, md[1] + dy, ESPORA[0])
                for (ex, ey) in ((1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, md[0] + dx + ex, md[1] + dy + ey, ESPORA[1], 150)
        for (x, y) in ((11, 14), (30, 13), (9, 22)):                    # las esporas que siempre le flotan alrededor
            if (x + {"w1": 1, "w2": 2}.get(f, 0)) % 3: EF.fx(c, x, y, ESPORA[1], 150)
    POS = {"a0": dict(cuello=(20, 18)), "a1": dict(cuello=(22, 18), cadera=(21, 27)), "a2": dict(cuello=(22, 18), cadera=(21, 27)),
           "w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37))}
    return a_pie({"ojo": (155, 232, 255), "pierna": ("'", ";"), "brazo": ("'", ";"), "cabeza": SETA_MATASANOS, "ancla": (-7, -8),
                  "torso": tunica_larga("'", "]", ";"), "sin_piernas": True, "arma": arma, "poses": POS, "puno": "$",
                  "manos": {"idle": ((18, 25), (26, 24)), "w1": ((19, 26), (26, 25)), "w2": ((18, 25), (25, 24)),
                            "a0": ((17, 24), (26, 18)), "a1": ((18, 23), (29, 19)), "a2": ((17, 23), (29, 20))}})

# --------------------------------------------------------------------------------------------- Sicario de la familia
def sicario_familia():
    """Sicario de la familia: gorro de lana y la cara tapada, el cuchillo y la bolsa de oro. Golpea sin que le
    respondan: tira una moneda para que el otro mire, se le pega por el costado y le hunde el cuchillo."""
    def arma(c, p, f, mt, md):
        a = {"a0": 0.9, "a1": -0.1, "a2": 0.0}.get(f, 0.9); ux, uy = math.cos(a), math.sin(a)
        for k in range(1, 6): c.pon(md[0] + 1 + ux * k, md[1] + uy * k, "1" if k < 5 else "2", "arma")
        c.pon(md[0], md[1], "}", "arma")
        if f == "a0": EF.monedas(c, [(md[0] + 6, md[1] - 12)], 1); EF.fx(c, md[0] + 6, md[1] - 9, EF.ORO[0], 160)    # la moneda al aire
        if f == "a1": EF.monedas(c, [(md[0] + 3, 6)], 1)                      # la moneda arriba: el otro mira, él pasa por debajo
        if f == "a2": golpe_sucio(c, md[0] + 7, md[1], 3, 3, 4)
    def capa(c, p, f):                                   # la bolsa de oro en la mano de atrás
        m = MANOS[f][0]; c.rejilla(m[0] - 2, m[1] - 1, [".k.", "k*k", "k+k", ".k."], "bolsa")
    MANOS = {"idle": ((18, 28), (26, 26)), "w1": ((19, 28), (27, 26)), "w2": ((18, 27), (26, 25)),
             "a0": ((18, 27), (24, 21)), "a1": ((22, 30), (26, 31)), "a2": ((24, 29), (32, 28))}
    POS = dict(CUERPO_ESTOCADA)
    POS["a0"] = dict(cadera=(19, 28), cuello=(19, 18), rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(15, 33), pie_t=(12, 37))
    POS["a1"] = dict(cadera=(23, 31), cuello=(26, 23), rodilla_d=(28, 33), pie_d=(31, 37), rodilla_t=(18, 35), pie_t=(13, 37))
    POS["a2"] = dict(cadera=(24, 30), cuello=(27, 22), rodilla_d=(29, 33), pie_d=(32, 37), rodilla_t=(18, 34), pie_t=(14, 37))
    return a_pie({"ojo": (255, 210, 122), "pierna": ("]", ";"), "brazo": ("]", ";"), "cabeza": GORRO_FAMILIA, "ancla": (-4, -9), "bota": ";;;",
                  "torso": torso_simple("]", ";", cinto=False), "faldon": falda("]", ";", ";", 2), "capa": capa, "arma": arma,
                  "poses": POS, "puno": "$", "brazo_t_tras_pierna": True, "manos": MANOS})

# --------------------------------------------------------------------------------------------- Capo
def capo():
    """Capo: pelo engominado, traje de rayas con la flor roja en la solapa y el vaso de licor en la mano. Manda: alza
    el vaso a los suyos y, cuando hace falta, le estampa el vaso en la cara al otro, entre cristales."""
    def torso(c, p):
        cx, cy = p["cadera"]; nx, ny = p["cuello"]
        c.poli([(cx - 5, cy - 1), (cx + 3, cy - 2), (nx + 4, ny + 3), (nx + 3, ny), (nx - 2, ny), (nx - 5, ny + 4)], "[", "torso",
               lambda x, y: "1" if (x - nx) % 3 == 0 and y > ny + 1 else ("[" if x < (cx + nx) / 2 else "]"))
        c.pon(nx + 2, ny + 3, "~", "_flor"); c.pon(nx + 3, ny + 3, "^", "_flor"); c.pon(nx + 2, ny + 4, "^", "_flor")
    def arma(c, p, f, mt, md):
        if f != "a2": c.rejilla(md[0], md[1] - 3, ["k.k", "k*k", "kkk"], "vaso")
        if f == "a0":
            for (dx, dy) in ((4, -6), (7, -4), (1, -8)): EF.fx(c, md[0] + dx, md[1] + dy, EF.ORO[0], 200)        # el brindis: los suyos se animan
        if f == "a1":                                   # le tira el licor a la cara: un chorro ámbar
            for k in range(7): EF.fx(c, md[0] + 3 + k, md[1] - 4 - (k * (6 - k)) / 4, EF.ORO[1 + (k % 2)], 230)
        if f == "a2":
            golpe_sucio(c, md[0] + 5, md[1] - 1, 4, 2, 5)
            for (dx, dy) in ((7, -4), (9, 0), (6, 3), (10, -2)): EF.fx(c, md[0] + dx, md[1] + dy, (220, 236, 240), 230)   # los cristales
    POS = dict(CUERPO_GOLPE)
    return a_pie({"ojo": (255, 210, 122), "pierna": ("[", "]"), "brazo": ("[", "]"), "cabeza": PELO_CAPO, "ancla": (-4, -9), "bota": ";;;",
                  "torso": torso, "faldon": falda("[", "]", ";", 2), "arma": arma, "arma_encima": True, "poses": POS, "puno": "$",
                  "manos": {"idle": ((19, 27), (27, 22)), "w1": ((20, 28), (28, 23)), "w2": ((19, 27), (27, 22)),
                            "a0": ((18, 26), (26, 15)), "a1": ((19, 26), (30, 19)), "a2": ((20, 26), (32, 21))}})

# --------------------------------------------------------------------------------------------- El Don
def don():
    """El Don: sombrero negro, el puro en la boca, el abrigo con cuello de piel y la cadena de oro; las manos juntas.
    No se mancha: da una calada (la brasa se enciende), echa el humo en un aro hacia el otro y el aro estalla en oro."""
    def torso(c, p):
        tunica_larga("#", "@", "|")(c, p)
        nx, ny = p["cuello"]
        c.poli([(nx - 5, ny), (nx + 4, ny), (nx + 4, ny + 3), (nx - 5, ny + 3)], "#", "_piel", lambda x, y: "#" if (x + y) % 3 else "@")
        c.linea((nx - 2, ny + 4), (nx + 2, ny + 6), "*", "_cadena")
    def arma(c, p, f, mt, md):
        nx, ny = p["cuello"]; boca = (nx + 7, ny - 3)
        if f == "a0": EF.brillo(c, (boca[0] + 2, boca[1]), 2.5, EF.FUEGO[0], 220)
        if f in ("a1", "a2"):
            d = 9 if f == "a1" else 21; x, y = boca[0] + d, boca[1] + (1 if f == "a1" else 4)       # a distancia: el aro cruza el campo
            if f == "a1":
                for k in range(3): EF.fx(c, boca[0] + 2 + k * 2, boca[1] + k * 0.3, (200, 196, 190), 150)      # la estela de humo
            for k in range(10):
                t = k / 10 * math.pi * 2; EF.fx(c, x + math.cos(t) * 2.2, y + math.sin(t) * 2.8, (200, 196, 190), 200)   # el aro de humo
            if f == "a2": EF.impacto(c, x + 2, y + 1, 4, cols=EF.ORO); EF.monedas(c, [(x + 4, y - 3), (x + 1, y + 4)], 2)
    POS = {"w1": dict(rodilla_d=(23, 32), pie_d=(26, 37), rodilla_t=(18, 32), pie_t=(15, 37)),
           "w2": dict(rodilla_d=(22, 32), pie_d=(23, 37), rodilla_t=(19, 32), pie_t=(18, 37)),
           "a0": dict(cuello=(21, 18)), "a1": dict(cuello=(22, 17)), "a2": dict(cuello=(22, 17))}
    return a_pie({"ojo": (255, 210, 122), "pierna": ("#", "@"), "brazo": ("#", "@"), "cabeza": SOMBRERO_DON, "ancla": (-5, -9),
                  "torso": torso, "sin_piernas": True, "arma": arma, "poses": POS, "puno": "$",
                  "manos": {k: ((22, 26), (24, 26)) for k in FOTOS}})

# --------------------------------------------------------------------------------------------- Correo nocturno
def correo():
    """Correo nocturno: el caballo negro de las demás facciones (el estándar, en negro), el jinete de gorra y chaqueta
    oscura y el farol encendido. Pasa al galope y le revienta el farol al otro: estalla en llamas."""
    fotos = {}
    MANO = {"idle": (34, 20), "w1": (34, 19), "w2": (34, 20), "a0": (27, 12), "a1": (37, 15), "a2": (39, 20)}
    for f in FOTOS:
        _AHORA[0] = "jinete"
        c = Lienzo(58, 46, OJO, EQ); c.fuerte = ("farol", "brazo", "mano")
        dy = {"w2": 1, "a0": -1}.get(f, 0)
        caballo(c, f, "[", "]", ";", ";", dy=dy)
        g = lambda pts: [(x, y + dy) for x, y in pts]
        c.poli(g([(22, 20), (32, 20), (33, 26), (21, 26)]), "T", "manta", lambda x, y: "T" if y < 24 + dy else "t")
        inc = 1 if f in ("w1", "w2", "a1", "a2") else 0
        c.tramo((27, 21 + dy), (30, 26 + dy), 3, "]", ";", "pierna_j"); c.tramo((30, 26 + dy), (29, 30 + dy), 2, "]", ";", "pierna_j")
        c.poli(g([(24 + inc, 12), (30 + inc, 11), (32 + inc, 17), (30, 22), (24, 22), (23 + inc, 16)]), "[", "jinete", lambda x, y: "[" if x < 27 + inc else "]")
        c.rejilla(23 + inc, 4 + dy, GORRA_CORREO, "cabeza")
        mx, my = MANO[f]; my += dy; h_ = (29 + inc, 14 + dy)
        brazo(c, h_, ik(h_, (mx, my), 4, 4, 1), (mx, my), "[", "]", "brazo_d", "$")
        if f != "a2":
            c.linea((mx, my + 1), (mx, my + 2), ";", "farol"); c.rejilla(mx - 1, my + 3, ["k;k", "k0k", "k0k", "kkk"], "farol")
            EF.brillo(c, (mx, my + 4), 2.5, EF.FUEGO[0], 150)
        if f == "a1": EF.velocidad(c, (mx + 2, my + 4), 0.3, 6)
        if f == "a2":                                    # el farol revienta contra el otro: cristales y llamas
            EF.impacto(c, mx + 3, my + 3, 4, cols=EF.FUEGO); EF.llamas(c, (mx + 3, my + 5), -1.2, 6, semilla=4)
            for (ex, ey) in ((6, 0), (5, 5), (8, 3)): EF.fx(c, mx + ex, my + ey, (230, 240, 246), 230)
        fotos[f] = c.imagen()
    return fotos

# --------------------------------------------------------------------------------------------- Murciélago espía
def ala_murcielago(c, hombro, cadera, ang, pieza, membrana="ñ", membrana_s="ñ", hueso="ç"):
    """ala de murciélago de perfil: el hueso del brazo hasta la muñeca, tres dedos largos en abanico y la membrana entre
    ellos con el borde festoneado (entre dedo y dedo el borde se mete hacia el cuerpo); ang: hacia dónde va el brazo"""
    ux, uy = math.cos(ang), math.sin(ang)
    mu = (hombro[0] + ux * 7, hombro[1] + uy * 7)                       # la muñeca
    dedos = []
    hacia = -1 if uy < 0 else 1                     # los dedos se abren siempre hacia atrás (hacia la cola)
    for k, (da, L) in enumerate(((0.15, 13), (0.85, 12), (1.5, 10))):
        a = ang + da * hacia
        dedos.append((mu[0] + math.cos(a) * L, mu[1] + math.sin(a) * L))
    borde = [mu, dedos[0]]
    for k in range(1, 3):                                               # el festón entre dedo y dedo, metido hacia el cuerpo
        a, b = dedos[k - 1], dedos[k]
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); m = (m[0] + (mu[0] - m[0]) * 0.45, m[1] + (mu[1] - m[1]) * 0.45)
        borde += [m, b]
    ult = dedos[2]; m = ((ult[0] + cadera[0]) / 2, (ult[1] + cadera[1]) / 2); m = (m[0] + (mu[0] - m[0]) * 0.25, m[1] + (mu[1] - m[1]) * 0.25)
    borde += [m, cadera, hombro]
    c.poli(borde, membrana, pieza, lambda x, y: membrana if (x * 2 + y) % 7 else membrana_s)
    c.linea(hombro, mu, hueso, pieza + "_hueso")
    for d in dedos: c.linea(mu, d, hueso, pieza + "_hueso")

def murcielago():
    """Murciélago espía: un murciélago pardo grande, de perfil mirando a la derecha: orejas enormes, ojos rojos, la boca
    con colmillos; las alas con su hueso, tres dedos y la membrana festoneada. Vuela siempre (aletea despacio en reposo y
    rápido al moverse); para atacar chilla en ondas, se lanza en picado con las alas plegadas atrás y muerde."""
    fotos = {}
    # hacia dónde va el brazo del ala (radianes): arriba y atrás, en cruz hacia atrás o abajo y atrás
    ANG = {"idle": -1.45, "v1": -1.25, "v2": 1.55, "w1": -1.2, "w2": 1.45, "a0": -1.5, "a1": -2.6, "a2": 1.8}
    for f in FOTOS + VUELO:
        _AHORA[0] = "volador"
        c = Lienzo(54, 50, (255, 74, 74), EQ); c.fuerte = ("cabeza",)
        ade = {"a1": 4, "a2": 6, "a0": -2}.get(f, 0); dy = {"w1": -1, "w2": 1, "v1": -1, "v2": 1, "a1": 2, "a2": 3}.get(f, 0) + 3
        inc = {"a1": 0.35, "a2": 0.15}.get(f, 0.0)                      # en picado el cuerpo se inclina hacia abajo
        cx, cy = 22 + ade, 24 + dy
        rot = lambda x, y: (cx + (x - cx) * math.cos(inc) - (y - cy) * math.sin(inc), cy + (x - cx) * math.sin(inc) + (y - cy) * math.cos(inc))
        hombro = rot(cx + 1, cy - 2); cadera = rot(cx - 6, cy + 1)
        a = ANG[f]
        # el ala de atrás, en sombra y un poco desplazada
        ala_murcielago(c, (hombro[0] - 1, hombro[1] - 1), (cadera[0] - 1, cadera[1]), a + 0.25, "ala_t", "Ñ", "Ñ", '"')
        # las patas colgando atrás, con las garras
        pa = rot(cx - 5, cy + 3); c.linea(pa, (pa[0] - 3, pa[1] + 2), "`", "pata"); c.pon(pa[0] - 4, pa[1] + 2, "k", "pata")
        # el cuerpo: un óvalo peludo horizontal, el pecho claro
        pts = [rot(cx + math.cos(t) * 7, cy + math.sin(t) * 3.6) for t in [k * math.pi / 8 for k in range(16)]]
        c.poli(pts, "`", "cuerpo", lambda x, y: ":" if y > cy + 1 + (x - cx) * math.sin(inc) else "`")
        # la cabeza de perfil, con las orejas enormes, el hocico chato y la boca
        hx, hy = rot(cx + 8, cy - 2)
        boca = f in ("a0", "a1", "a2")
        cab = ["...kk.....", "..k`k.kk..", "..k`kk`k..", ".k``k``k..", "k``````kk.", "k``o```$`k", "k```````k.",
               (".k`kkk`k.." if boca else ".k``$`k..."), (".k$.$.k..." if boca else "..kkkk...."), ("..kkkk...." if boca else "..........")]
        c.rejilla(round(hx) - 4, round(hy) - 6, cab, "cabeza")
        # el ala de delante
        ala_murcielago(c, hombro, cadera, a, "ala_d")
        boca_p = (hx + 5, hy + 1)
        if f == "a0": EF.ondas(c, (boca_p[0] + 2, boca_p[1]), (3, 5, 7), 1.4)                    # el chillido
        if f == "a1": EF.velocidad(c, (cadera[0] - 2, cadera[1] - 2), 0.35, 8, 3)
        if f == "a2": EF.impacto(c, boca_p[0] + 3, boca_p[1] + 1, 4)
        fotos[f] = c.imagen()
    return fotos

TROPAS = [("guerrero", "Matón", maton), ("piquero", "Matón de la vara", maton_vara), ("paladin", "Guardaespaldas", guardaespaldas),
          ("picaro", "Sicario", sicario), ("cazador", "Pistolero de callejón", pistolero), ("arcanista", "Alquimista de Bajovela", alquimista),
          ("matasanos", "Matasanos de la familia", matasanos), ("sicario", "Sicario de la familia", sicario_familia),
          ("capo", "Capo", capo), ("lider", "El Don", con_habilidad(don, FAC)), ("jinete", "Correo nocturno", correo), ("volador", "Murciélago espía", murcielago)]

def generar(clave, f):
    _AHORA[0] = clave; return f()

if __name__ == "__main__":
    pedidos = [a for a in sys.argv[1:] if not a.startswith("-")]
    lista = [(k, n, generar(k, f)) for k, n, f in TROPAS if not pedidos or k in pedidos]
    if "--exportar" in sys.argv:
        dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "figuras", FAC); os.makedirs(dest, exist_ok=True)
        for clave, _, fotos in lista:
            orden = [k for k in FOTOS + VUELO + HABILIDAD if k in fotos]; fw, fh = fotos["idle"].size
            tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
            for i, f in enumerate(orden): tira.alpha_composite(fotos[f], (i * fw, 0))
            tira.save(os.path.join(dest, clave + "_anim.png"))
    hoja_rev(FAC, lista); print("ok", FAC, [k for k, _, _ in lista])
    if CHOQUES:
        from collections import Counter
        print("pisan una cabeza:", Counter((t, p) for t, p, _ in CHOQUES).most_common(12))
