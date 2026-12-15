"""Brurland en el tablero: una función por tropa, cada una con su pose de combate."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tropas_px import Lienzo, PAL, tono_equipo
from PIL import Image, ImageDraw
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)   # hojas de revisión
PAL.update({"X": (164, 154, 78), "N": (104, 66, 38),
            "1": (220, 190, 120), "2": (178, 144, 82), "3": (118, 90, 50)})      # oro apagado del Escudero   # cimera del Escudero; madera oscura del escudo

# ---------------- MILICIANO: a la carrera, cargando con la lanza corta hacia arriba y adelante.
# Zancada: la pierna de atrás empuja desde la punta del pie y la de delante va levantada; cuerpo inclinado al frente ----------------
def miliciano(eq):
    c = Lienzo(40, 40, (255, 200, 106), eq)
    # pierna de atrás: empuja desde la punta del pie
    c.tramo((16, 27), (12, 32), 4, "y", "u", "pierna_t"); c.tramo((12, 32), (8, 36), 3, "y", "u", "pierna_t")
    c.rejilla(6, 36, [".ee", "eee"], "pierna_t")
    # brazo lejano: se estira adelante y agarra la lanza por delante
    c.tramo((19, 19), (24, 20), 3, "y", "u", "brazo_t"); c.tramo((24, 20), (28, 19), 2, "y", "u", "brazo_t")
    # faldón del gambesón y torso inclinados al frente
    c.poli([(15, 25), (23, 24), (25, 30), (20, 29), (14, 30)], "y", "faldon", lambda x, y: "y" if x < 20 else "u")
    c.poli([(15, 26), (16, 21), (20, 17), (25, 17), (26, 20), (23, 26), (18, 27)], "B", "torso", lambda x, y: "B" if x < 20 else "y")
    c.linea((24, 18), (17, 26), "l", "_correa"); c.pon(20, 22, "g", "_correa"); c.pon(21, 22, "G", "_correa")
    c.linea((15, 25), (23, 24), "e", "_cinto"); c.pon(19, 25, "G", "_cinto")
    # pierna de delante: levantada en la zancada, la rodilla adelante
    c.tramo((20, 27), (26, 28), 4, "y", "u", "pierna_d"); c.tramo((26, 28), (26, 33), 3, "y", "u", "pierna_d")
    c.rejilla(25, 33, ["eeee"], "pierna_d")
    c.rejilla(17, 5, ["....kkkkkk....",
                      "...kAAAAaak...",
                      "..kAAAAAaaak..",
                      "..kbbbbbbbbk..",
                      "kkAAAAAAaaaakk",
                      "kaaaaaaaaaaaak",
                      ".kkkccccccckk.",
                      "...kcffofofk..",
                      "...kccffffck..",
                      "....kcccccck.."], "cabeza")
    # la lanza corta: apunta arriba y adelante; la hoja ancha con travesaño
    c.linea((8, 30), (32, 16), "W", "arma"); c.linea((8, 31), (32, 17), "w", "arma")
    c.linea((31, 18), (32, 14), "s", "arma")
    for (x, y, k) in [(33, 15, "S"), (33, 16, "s"), (34, 14, "H"), (34, 15, "H"), (35, 13, "H"), (35, 14, "S"), (36, 13, "H"), (37, 12, "H"), (36, 12, "S")]:
        c.pon(x, y, k, "arma")
    for (x, y) in [(29, 18), (30, 18), (29, 19), (30, 17)]: c.pon(x, y, "a", "mano_t")
    # brazo cercano: agarra la lanza a la altura de la cadera, empujando
    # brazo cercano en V: el codo baja por debajo de la lanza y el antebrazo sube hasta el puño, que agarra el asta delante del pecho
    c.tramo((22, 18), (21, 24), 3, "B", "y", "brazo_d"); c.tramo((21, 24), (25, 23), 2, "B", "y", "brazo_d")
    for (x, y) in [(26, 22), (27, 22), (26, 21), (27, 21)]: c.pon(x, y, "a", "mano_d")              # el puño, de cuero oscuro, cerrado en el asta
    return c

# ---------------- MONTARAZ: tensa el arco, de perfil, codo atrás y alto ----------------
def montaraz(eq):
    c = Lienzo(40, 40, (255, 207, 106), eq)
    c.poli([(15, 18), (22, 18), (21, 30), (11, 33), (13, 24)], "u", "capa", lambda x, y: "u" if (x + y) % 5 else "e")
    c.poli([(12, 13), (15, 12), (17, 25), (14, 26)], "L", "carcaj", lambda x, y: "L" if x < 15 else "l")
    for (x, y) in [(11, 10), (12, 9), (13, 10), (14, 9), (12, 11), (14, 11)]: c.pon(x, y, "P", "plumas")
    c.tramo((17, 27), (14, 32), 3, "y", "u", "pierna_t"); c.tramo((14, 32), (12, 37), 3, "y", "u", "pierna_t")
    c.rejilla(10, 37, ["eeee"], "pierna_t")
    c.tramo((19, 19), (14, 17), 3, "y", "u", "brazo_t"); c.tramo((14, 17), (20, 15), 2, "y", "u", "brazo_t")
    c.poli([(17, 18), (24, 18), (24, 28), (17, 28)], "y", "torso", lambda x, y: "y" if x < 21 else "u")
    c.linea((17, 26), (24, 26), "e", "_cinto")
    c.tramo((22, 27), (25, 32), 3, "y", "u", "pierna_d"); c.tramo((25, 32), (27, 36), 3, "y", "u", "pierna_d")
    c.rejilla(26, 37, ["eeee"], "pierna_d")
    c.poli([(15, 17), (25, 17), (26, 21), (23, 23), (20, 22), (16, 23), (14, 21)], "R", "esclavina", lambda x, y: "R" if x < 21 else "r")
    for x in range(15, 26, 2): c.pon(x, 23 - (x % 3 == 0), "q", "esclavina")
    c.rejilla(15, 3, ["....k.......",
                      "...kRk......",
                      "...kRRk.....",
                      "..kRRRrk....",
                      "..kRRRrrk...",
                      ".kRRqqqqrk..",
                      ".kRqffPPPkk.",
                      ".kRqfoPPPPPk",
                      ".kRqffPPkkk.",
                      ".kRRqfPk....",
                      "..kRRrrk...."], "cabeza")
    c.tramo((23, 19), (30, 18), 3, "y", "u", "brazo_d")
    for y in range(8, 30):
        x = 31 + round(2.6 * math.sin(math.pi * (y - 8) / 21))
        c.pon(x, y, "W", "arma"); c.pon(x + 1, y, "w", "arma")
    c.linea((31, 8), (20, 15), "p", "_cuerda"); c.linea((31, 29), (20, 15), "p", "_cuerda")
    c.linea((20, 15), (35, 17), "W", "_flecha"); c.rejilla(35, 16, ["H.", "HH", "H."], "_flecha")
    c.pon(20, 15, "y", "mano_t")
    c.pon(31, 18, "u", "mano_d"); c.pon(30, 18, "u", "mano_d")
    return c

# ---------------- HECHICERO DE ARMAS: lanza un conjuro, inclinado, el brazo de la varita adelantado ----------------
def hechicero(eq):
    c = Lienzo(40, 40, (143, 232, 255), eq)
    c.tramo((18, 19), (14, 22), 3, "x", "z", "brazo_t"); c.tramo((14, 22), (11, 23), 3, "x", "z", "brazo_t")
    c.pon(10, 23, "f", "brazo_t"); c.pon(10, 24, "f", "brazo_t")
    def tela(x, y):
        if y > 34: return "z"
        if x in (19, 24) and y > 25: return "x"
        return "C" if x < 21 else "x"
    c.poli([(17, 17), (25, 17), (28, 25), (31, 37), (25, 38), (17, 38), (10, 37), (14, 28)], "C", "tunica", tela)
    c.rejilla(29, 37, ["eee"], "pie")

    c.pon(22, 21, "g", "_colgante"); c.pon(22, 20, "j", "_colgante"); c.pon(21, 19, "j", "_colgante"); c.pon(23, 19, "j", "_colgante")
    c.rejilla(15, 6, ["...kkkkk....",
                      ".kkCCCCCkk..",
                      "kCCCCCCxxxk.",
                      "kCCCCxxxxxk.",
                      ".kCxfffffxk.",
                      ".kCxffofoxk.",
                      ".kCxfffffxk.",
                      "..kxxfffxk..",
                      "...kxxxxk..."], "cabeza")
    c.pon(14, 8, "C", "cabeza"); c.pon(13, 9, "x", "cabeza"); c.pon(13, 10, "x", "cabeza")   # la punta caída de la capucha
    c.tramo((24, 19), (28, 17), 3, "C", "x", "brazo_d"); c.tramo((28, 17), (31, 14), 3, "C", "x", "brazo_d")
    c.pon(32, 13, "f", "mano_d")
    c.linea((32, 13), (36, 9), "d", "arma")
    for (x, y, k) in [(37, 8, "E"), (36, 7, "o"), (38, 7, "o"), (37, 6, "o"), (38, 9, "o"), (39, 6, "E"), (35, 6, "E")]: c.pon(x, y, k, "_chispa")
    return c

# ---------------- ESCUDERO DE HIERRO: guardia defensiva, escudo delante y la maza alzada ----------------
def escudero(eq):
    c = Lienzo(40, 40, (255, 210, 122), eq)
    c.tramo((18, 19), (14, 14), 3, "2", "3", "brazo_t"); c.tramo((14, 14), (16, 9), 3, "2", "3", "brazo_t")
    c.pon(14, 14, "n", "brazo_t"); c.pon(15, 14, "m", "brazo_t")                       # la malla del codo
    c.linea((16, 10), (19, 4), "w", "maza"); c.rejilla(17, 0, [".s.s.", "sSSSs", "kSHSk", "sSSSs", ".s.s."], "maza")
    c.pon(16, 9, "e", "mano_t"); c.pon(16, 10, "e", "mano_t")
    c.tramo((17, 28), (13, 32), 3, "2", "3", "pierna_t"); c.tramo((13, 32), (11, 36), 3, "2", "3", "pierna_t")
    c.rejilla(9, 37, ["3333"], "pierna_t"); c.pon(13, 32, "n", "pierna_t"); c.pon(12, 32, "m", "pierna_t")   # la malla de la rodilla
    c.poli([(16, 27), (25, 27), (26, 31), (15, 31)], "m", "malla", lambda x, y: "m" if y % 2 else "n")
    c.poli([(17, 18), (25, 18), (26, 24), (24, 28), (18, 28), (16, 23)], "2", "peto", lambda x, y: "1" if x < 19 else "2" if x < 23 else "3")
    c.linea((21, 19), (21, 27), "1", "_arista"); c.linea((17, 27), (24, 27), "e", "_cinto"); c.pon(20, 27, "G", "_cinto")
    c.poli([(16, 17), (20, 16), (21, 20), (17, 21)], "1", "hombrera", lambda x, y: "1" if y < 19 else "2")   # hombrera de oro
    c.tramo((22, 28), (26, 32), 3, "2", "3", "pierna_d"); c.tramo((26, 32), (27, 36), 3, "2", "3", "pierna_d")
    c.rejilla(26, 37, ["3333"], "pierna_d"); c.pon(26, 32, "n", "pierna_d"); c.pon(27, 32, "m", "pierna_d")
    c.rejilla(17, 6, ["...kkk...",
                      "..kXXXk..",
                      "..kXXXk..",
                      ".k1112k..",
                      ".k1222k..",
                      ".k1kkkk..",
                      ".k1kok3k.",
                      ".k12k23k.",
                      ".k12k23k.",
                      "..k223k..",
                      "...knk..."], "cabeza")
    c.tramo((24, 19), (27, 22), 3, "2", "3", "brazo_d")
    # escudo redondo: madera oscura, aro de oro, el emblema con el color del bando y el umbo
    for y in range(15, 30):
        for x in range(22, 36):
            d = math.hypot(x - 28.5, y - 22)
            if d <= 6.8:
                k = "2" if d > 5.6 else ("N" if (x + y // 2) % 4 else "l")
                if d <= 5.6 and (abs(x - 28.5) < 1.1 or abs(y - 22) < 1.1): k = "T" if d > 1.5 else "1"
                if 5.6 < d <= 6.8 and x < 26 and y < 21: k = "1"
                c.pon(x, y, k, "escudo")
    return c

# ---------------- BATIDOR: agachado, al acecho, la daga por delante ----------------
def batidor(eq):
    c = Lienzo(40, 40, (168, 240, 214), eq)
    c.poli([(14, 18), (22, 17), (22, 30), (16, 34), (7, 37), (10, 28)], "v", "capa", lambda x, y: "v" if (x + 2 * y) % 6 else "t2")
    c.tramo((17, 30), (13, 35), 3, "v", "t2", "pierna_t"); c.tramo((13, 35), (8, 37), 3, "v", "t2", "pierna_t")
    c.rejilla(6, 37, ["eee"], "pierna_t")
    c.tramo((19, 22), (17, 26), 3, "v", "t2", "brazo_t"); c.tramo((17, 26), (21, 28), 2, "v", "t2", "brazo_t")
    c.poli([(18, 20), (25, 19), (27, 24), (25, 30), (18, 31)], "v", "torso", lambda x, y: "V" if x < 21 else "v")
    c.linea((25, 20), (19, 29), "l", "_correa")
    c.tramo((22, 30), (27, 30), 3, "v", "t2", "pierna_d"); c.tramo((27, 30), (28, 36), 3, "v", "t2", "pierna_d")
    c.rejilla(27, 37, ["eee"], "pierna_d")
    c.rejilla(20, 12, ["..kkkkk..",
                       ".kVVVVvk.",
                       "kVVVvvvvk",
                       "kVvffffvk",
                       "kVvfofofk",
                       "kVvffffvk",
                       ".kvvvvvk."], "cabeza")
    c.tramo((24, 22), (28, 25), 3, "v", "t2", "brazo_d"); c.tramo((28, 25), (31, 26), 2, "v", "t2", "brazo_d")
    c.pon(31, 26, "f", "mano_d")
    c.linea((32, 25), (35, 24), "H", "arma"); c.pon(32, 26, "S", "arma"); c.pon(33, 25, "S", "arma")
    return c

# ---------------- PIQUERO: estocada. Una diagonal recta del talón de atrás a la cabeza; el pie de atrás plano y plantado;
# la mano de atrás junto a la cadera empujando, la de delante guiando cerca de la punta; el hombro de delante casi tapa el pecho ----------------
def piquero(eq):
    c = Lienzo(40, 40, (255, 200, 106), eq)
    # pierna de atrás: extendida pero no de más, con el pie plano en el suelo y la punta hacia delante
    c.tramo((15, 28), (10, 33), 4, "y", "u", "pierna_t"); c.tramo((10, 33), (7, 36), 3, "y", "u", "pierna_t")
    c.rejilla(6, 37, ["eeeee"], "pierna_t")
    c.poli([(14, 25), (21, 24), (23, 30), (18, 29), (13, 30)], "y", "faldon", lambda x, y: "y" if x < 18 else "u")
    # torso de perfil, inclinado en la misma diagonal; el hombro de delante muy adelantado
    c.poli([(14, 27), (17, 21), (22, 17), (27, 17), (27, 20), (22, 25), (18, 28)], "B", "torso", lambda x, y: "B" if x + y < 42 else "y")
    c.linea((25, 18), (16, 26), "l", "_correa"); c.linea((14, 25), (21, 24), "e", "_cinto"); c.pon(18, 24, "G", "_cinto")
    # pierna de delante: zancada amplia, la rodilla sobre el pie, recibe el peso
    c.tramo((19, 28), (26, 31), 4, "y", "u", "pierna_d"); c.tramo((26, 31), (27, 36), 3, "y", "u", "pierna_d")
    c.rejilla(26, 37, ["eeeee"], "pierna_d")
    c.rejilla(22, 8, ["...kkkkk...",
                      "..kHHSSsk..",
                      ".kHSSSSssk.",
                      "kkkkkkkkkkk",
                      "kSSSSSsssdk",
                      ".kkcccccck.",
                      "..kcffofok.",
                      "..kccffffk.",
                      "...kccccck."], "cabeza")
    # la pica: pasa por la mano de la cadera y por la de delante; larga, casi horizontal
    c.linea((0, 31.5), (33, 23.25), "W", "arma"); c.linea((0, 32.5), (33, 24.25), "w", "arma")
    c.linea((29, 24.2), (33, 23.25), "s", "arma")
    c.linea((33, 23), (39, 21.5), "H", "arma"); c.pon(34, 24, "S", "arma")
    for (x, y) in [(32, 25), (32, 26), (33, 25), (31, 27)]: c.pon(x, y, "T", "borla")
    # brazo de atrás: estirado del hombro a la cadera, empujando la pica
    c.tramo((19, 21), (16, 25), 3, "B", "y", "brazo_t"); c.tramo((16, 25), (14, 28), 2, "B", "y", "brazo_t")
    c.pon(14, 28, "L", "mano_t"); c.pon(15, 28, "L", "mano_t")
    # brazo de delante: estirado, guía la pica junto a la punta
    c.tramo((26, 18), (28, 21), 3, "B", "y", "brazo_d"); c.tramo((28, 21), (30, 24), 2, "B", "y", "brazo_d")
    c.pon(30, 24, "L", "mano_d"); c.pon(31, 24, "L", "mano_d")
    return c

TROPAS = [("Miliciano", miliciano), ("Montaraz", montaraz), ("Hechicero de armas", hechicero), ("Escudero de Hierro", escudero), ("Batidor", batidor), ("Piquero del Reino", piquero)]
ARMAS = ("arma", "maza", "escudo", "_flecha", "_cuerda", "_chispa")

def hoja(tropas, nombre, E=6):
    rojo, azul = tono_equipo("#d6453c"), tono_equipo("#3d86e0")
    figs = [(n, f, f(rojo)) for (n, f) in tropas]
    mw = max(lz.w for _, _, lz in figs); mh = max(lz.h for _, _, lz in figs)
    ancho = max(mw * E, 2 * 68 + 40) + 16
    alto = 20 + mh * E + 8 + mh * 3 + 8 + 70 + 8
    H = Image.new("RGBA", (ancho * len(figs), alto), (26, 22, 30, 255)); dr = ImageDraw.Draw(H)
    for i, (n, f, lz) in enumerate(figs):
        x0 = i * ancho + 8
        dr.text((x0, 4), n, fill=(233, 226, 207, 255))
        H.alpha_composite(lz.imagen().resize((lz.w * E, lz.h * E), Image.Resampling.NEAREST), (x0, 20 + (mh - lz.h) * E))
        sil = lz.imagen(sin=ARMAS); ps = sil.load()
        for y in range(sil.height):
            for x in range(sil.width):
                if ps[x, y][3]: ps[x, y] = (210, 200, 180, 255)
        y1 = 20 + mh * E + 8
        H.alpha_composite(sil.resize((lz.w * 3, lz.h * 3), Image.Resampling.NEAREST), (x0, y1 + (mh - lz.h) * 3))
        # tamaño de juego: casilla de 64 píxeles en pantalla (la figura a 2 píxeles por píxel), dos bandos
        y2 = y1 + mh * 3 + 8
        for k, eq in enumerate((rojo, azul)):
            cw = 64 if lz.w <= 40 else 96
            cas = Image.new("RGBA", (cw, 70), (70, 96, 52, 255)); cp = cas.load()
            for yy in range(70):
                for xx in range(cw):
                    if (xx * 7 + yy * 13) % 11 == 0: cp[xx, yy] = (84, 112, 60, 255)
            ImageDraw.Draw(cas).ellipse((cw // 2 - 14, 58, cw // 2 + 14, 66), fill=(0, 0, 0, 70))
            fig = f(eq).imagen()
            if k == 1: fig = fig.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            fg = fig.resize((fig.width * 2, fig.height * 2), Image.Resampling.NEAREST)
            cas.alpha_composite(fg, ((cw - fg.width) // 2, 64 - fg.height + 2 * (1 if lz.h <= 40 else 0)) if fg.width <= cw else (0, 0))
            H.alpha_composite(cas, (x0 + k * (cw + 4), y2))
    H.save(os.path.join(SP, nombre))
    print("hoja", nombre, H.size)



# ======================================================================================================
PAL.update({"4": (128, 96, 60), "5": (92, 66, 40), "6": (200, 170, 110), "7": (150, 112, 70), "8": (100, 72, 46),   # caballos, grifo
            "9": (236, 232, 222), "0": (190, 182, 166)})

# ---------------- HERALDO: avanza con el estandarte inclinado hacia delante ----------------
def heraldo(eq):
    c = Lienzo(40, 40, (255, 200, 106), eq)
    c.poli([(32, 0), (20, 0), (15, 3), (19, 5), (16, 8), (31, 7)], "T", "bandera", lambda x, y: "t" if (x + y) % 6 == 0 or y > 6 else "T")
    c.pon(24, 3, "g", "bandera"); c.pon(25, 2, "g", "bandera"); c.pon(25, 4, "g", "bandera"); c.pon(26, 3, "g", "bandera")
    c.tramo((17, 28), (14, 32), 3, "s", "d", "pierna_t"); c.tramo((14, 32), (12, 36), 3, "s", "d", "pierna_t")
    c.rejilla(10, 37, ["dddd"], "pierna_t")
    c.poli([(17, 18), (25, 18), (26, 28), (16, 28)], "S", "torso", lambda x, y: "S" if x < 21 else "s")
    c.poli([(18, 19), (24, 19), (25, 31), (17, 31)], "9", "tabardo", lambda x, y: "9" if x < 21 else "0")
    for (x, y) in [(21, 23), (20, 24), (21, 24), (22, 24), (21, 25), (19, 24), (23, 24), (21, 22), (21, 26)]: c.pon(x, y, "T", "_sol")
    c.pon(25, 27, "G", "_cuerno"); c.pon(26, 27, "G", "_cuerno"); c.pon(26, 28, "j", "_cuerno")
    c.tramo((22, 28), (25, 31), 3, "s", "d", "pierna_d"); c.tramo((25, 31), (27, 36), 3, "s", "d", "pierna_d")
    c.rejilla(26, 37, ["dddd"], "pierna_d")
    c.rejilla(16, 7, ["...kkkkk...",
                      "..kHHSSsk..",
                      ".kHSSSSssk.",
                      "kkkkkkkkkkk",
                      "kSSSSSsssdk",
                      ".kknnnnnnk.",
                      "..knffofok.",
                      "..knnffffk.",
                      "...knnnnnk."], "cabeza")
    c.linea((25, 37), (32, 0), "W", "asta"); c.linea((26, 37), (33, 0), "w", "asta")
    c.tramo((19, 19), (22, 24), 3, "S", "s", "brazo_t2"); c.tramo((22, 24), (26, 26), 2, "S", "s", "brazo_t2")
    c.pon(26, 26, "d", "mano_t"); c.pon(27, 26, "d", "mano_t")              # la mano de abajo, en el asta
    c.tramo((24, 19), (27, 18), 3, "S", "s", "brazo_d"); c.tramo((27, 18), (29, 16), 2, "S", "s", "brazo_d")
    c.pon(29, 16, "d", "mano_d"); c.pon(30, 16, "d", "mano_d")              # la de arriba, también en el asta
    return c

# ---------------- CAPELLÁN: avanza alzando el frasco de agua bendita, las gotas caen hacia delante ----------------
def capellan(eq):
    c = Lienzo(40, 40, (255, 240, 176), eq)
    c.tramo((19, 19), (17, 23), 3, "p", "i", "brazo_t"); c.tramo((17, 23), (21, 24), 2, "p", "i", "brazo_t")
    c.poli([(17, 17), (25, 17), (27, 25), (29, 37), (23, 38), (17, 38), (12, 37), (15, 27)], "P", "habito",
           lambda x, y: "i" if y > 35 else ("p" if x in (19, 24) and y > 26 else ("P" if x < 21 else "p")))
    c.rejilla(27, 37, ["eee"], "pie")

    c.poli([(12, 24), (16, 24), (16, 30), (12, 30)], "L", "bolsa", lambda x, y: "L" if x < 14 else "l")
    c.pon(14, 26, "P", "_cruz"); c.pon(14, 27, "P", "_cruz"); c.pon(14, 28, "P", "_cruz"); c.pon(13, 27, "P", "_cruz"); c.pon(15, 27, "P", "_cruz")
    c.rejilla(16, 6, ["....k....",
                      "...kPk...",
                      "..kPPpk..",
                      ".kPPPppk.",
                      ".kPPfffpk",
                      "kPPfofofk",
                      "kPpffpffk",
                      "kPppfffpk",
                      ".kpppppk."], "cabeza")
    c.pon(20, 5, "g", "cabeza")
    c.tramo((24, 19), (28, 15), 3, "P", "p", "brazo_d"); c.tramo((28, 15), (29, 11), 3, "P", "p", "brazo_d")
    c.rejilla(28, 6, [".l.", "khk", "hEh", "hhk"], "frasco")
    for (x, y, k) in [(32, 11, "h"), (33, 14, "E"), (31, 16, "h"), (34, 18, "h"), (32, 20, "E")]: c.pon(x, y, k, "_gotas")
    return c

# ---------------- MARISCAL: guardia alta con el mandoble, capa al viento, pisada ancha ----------------
def mariscal(eq):
    c = Lienzo(44, 44, (255, 90, 58), eq)
    c.poli([(17, 19), (23, 19), (21, 33), (16, 40), (9, 40), (12, 30)], "T", "capa", lambda x, y: "t" if x in (13, 17) or x < 12 else "T")
    c.tramo((19, 30), (15, 35), 4, "s", "d", "pierna_t"); c.tramo((15, 35), (12, 40), 3, "s", "d", "pierna_t")
    c.rejilla(10, 41, ["ddddd"], "pierna_t")
    c.tramo((20, 21), (22, 25), 3, "s", "d", "brazo_t"); c.tramo((22, 25), (27, 24), 3, "s", "d", "brazo_t")
    c.poli([(18, 19), (29, 19), (30, 26), (27, 31), (19, 31), (17, 25)], "s", "peto", lambda x, y: "S" if x < 22 else "s" if x < 27 else "d")
    c.linea((18, 30), (28, 30), "e", "_cinto"); c.pon(23, 30, "G", "_cinto")
    c.tramo((25, 31), (30, 35), 4, "s", "d", "pierna_d"); c.tramo((30, 35), (31, 40), 3, "s", "d", "pierna_d")
    c.rejilla(30, 41, ["ddddd"], "pierna_d")
    # cuello de piel con dientes blancos, sobre los hombros
    c.poli([(17, 18), (21, 16), (27, 16), (31, 18), (30, 20), (18, 20)], "9", "piel", lambda x, y: "9" if y < 19 else "0")
    for x in range(19, 30, 2): c.pon(x, 21, "9", "piel")
    c.rejilla(18, 7, ["k..k.k.k..k.",
                      "4k.4k4k4.k4.",
                      "44k4444k44k.",
                      ".k44444444k.",
                      ".kkkkkkkkkk.",
                      ".kssssssddk.",
                      ".ksoksokddk.",
                      ".kskkkkkdk..",
                      "..ksssssk...",
                      "...kdddk...."], "cabeza")
    # mandoble: pomo abajo, empuñadura entre las manos, cruz y la hoja hacia arriba y adelante
    c.linea((32, 18), (43, 1), "H", "espada"); c.linea((33, 18), (44, 2), "S", "espada")
    c.linea((30, 16), (35, 20), "j", "espada"); c.pon(30, 16, "G", "espada"); c.pon(35, 20, "G", "espada")   # la cruz
    c.linea((27, 25), (31, 19), "e", "espada"); c.pon(26, 26, "G", "espada")                                 # empuñadura y pomo
    c.tramo((27, 20), (29, 23), 3, "s", "d", "brazo_d")
    c.pon(28, 23, "d", "mano"); c.pon(29, 22, "d", "mano"); c.pon(30, 21, "d", "mano"); c.pon(29, 21, "d", "mano")
    return c

# ---------------- ECO DE ARMAS: armadura vacía que flota, se lanza en estocada; deja jirones detrás ----------------
PAL.update({"U": (180, 194, 204), "Y": (140, 156, 168), "I": (96, 110, 124), "D": (24, 36, 36), "F": (92, 106, 108)})
def eco(eq):
    """el Eco del retrato nuevo: capucha alta en arco apuntado, cara oscura con ramas, un solo ojo blanco y cuello de escarcha"""
    c = Lienzo(40, 40, (233, 251, 255), eq)
    c.poli([(16, 19), (25, 19), (28, 25), (27, 31), (22, 34), (16, 36), (8, 33), (12, 28), (13, 23)], "Y", "tunica",
           lambda x, y: "U" if x < 16 and y < 27 else ("I" if y > 30 or x > 25 else "Y"))
    for (x, y) in [(9, 34), (6, 33), (12, 36), (4, 32), (15, 36)]: c.pon(x, y, "I", "tunica")
    c.tramo((18, 21), (15, 24), 3, "Y", "I", "brazo_t")
    c.rejilla(15, 4, [".....kk.....",
                      "....kUUk....",
                      "...kUUUYk...",
                      "..kUUYYYYk..",
                      "..kUYDDDYk..",
                      ".kUYDDFDDYk.",
                      ".kUYDFFFDYk.",
                      ".kUYFDFDoYk.",
                      ".kUYDDFDDYk.",
                      ".kUYDFFFDYk.",
                      ".kUYFDFDFYk.",
                      ".kUUYDFDYYk.",
                      "..kUYYYYYk.."], "cabeza")
    c.poli([(14, 16), (27, 16), (28, 20), (13, 20)], "Y", "tunica")                                   # el manto llega al cuello
    for x in range(14, 28):                                                                         # cuello de escarcha quebrado, continuo
        c.pon(x, 17, "E", "_escarcha"); c.pon(x, 18, "E" if x % 3 else "U", "_escarcha")
        if x % 4 == 1: c.pon(x, 19, "E", "_escarcha")
    c.tramo((24, 20), (28, 22), 3, "Y", "I", "brazo_d"); c.tramo((28, 22), (30, 22), 2, "Y", "I", "brazo_d")
    c.linea((31, 22), (39, 19), "E", "espada"); c.linea((31, 23), (39, 20), "h", "espada")
    c.linea((30, 20), (30, 24), "I", "espada")
    return c

# ---------------- CABALLERO: carga con la lanza en ristre sobre un caballo con gualdrapa ----------------
def caballo_cuerpo(c, cuerpo, sombra, oscuro, patas, cola, cabeza_pts, cuello, pieza="caballo"):
    for (a, b, m) in patas: c.tramo(a, b, 3, cuerpo, sombra, pieza + "_p" + m); 
    c.poli(cuello, cuerpo, pieza, lambda x, y: cuerpo if x + y < 72 else sombra)
    mk = Image.new("L", (c.w, c.h), 0)
    c.poli(cabeza_pts, cuerpo, pieza, lambda x, y: cuerpo if y < 19 else sombra)
    c.linea(cola[0], cola[1], oscuro, pieza + "_cola"); c.linea((cola[0][0], cola[0][1] + 1), (cola[1][0], cola[1][1] + 1), oscuro, pieza + "_cola")

def caballero(eq):
    c = Lienzo(58, 46, (255, 184, 74), eq)
    # patas lejanas (detrás del cuerpo): la trasera estirada atrás, la delantera alcanzando adelante
    pata(c, [(17, 26), (12, 31), (8, 35), (5, 39), (3, 41)], [5, 3, 2, 2], "5", "e", "e", "pata_t1")
    pata(c, [(36, 27), (41, 32), (45, 37), (47, 40)], [4, 3, 2], "5", "e", "e", "pata_d1")
    c.poli([(13, 23), (6, 25), (3, 30), (5, 31), (10, 28)], "e", "cola")
    # cuerpo
    c.poli([(15, 21), (37, 20), (42, 25), (40, 32), (17, 33), (12, 29), (12, 24)], "4", "cuerpo")
    # cuello y cabeza con testera de acero, bajos, cargando
    c.poli([(35, 21), (41, 13), (46, 14), (44, 22), (40, 27)], "4", "cuello", lambda x, y: "4" if x < 42 else "5")
    c.poli([(42, 12), (47, 12), (53, 18), (53, 21), (48, 21), (43, 17)], "S", "testera", lambda x, y: "S" if y < 17 else "s")
    c.pon(41, 10, "5", "orejas"); c.pon(42, 11, "5", "orejas"); c.pon(46, 15, "f", "testera"); c.pon(52, 20, "e", "testera")
    # patas cercanas (la gualdrapa les tapa el muslo): la trasera bajo el cuerpo empujando, la delantera doblada en alto
    pata(c, [(20, 29), (23, 34), (19, 38), (19, 42), (19, 43)], [5, 3, 2, 2], "4", "5", "e", "pata_t2")
    pata(c, [(36, 30), (42, 35), (42, 39), (39, 41)], [4, 3, 2], "4", "5", "e", "pata_d2")
    # gualdrapa con el color del bando: tapa el cuerpo y cae hasta media pata
    c.poli([(14, 20), (39, 19), (42, 26), (41, 35), (36, 34), (31, 36), (26, 34), (21, 36), (16, 34), (12, 35), (11, 26)], "T", "gualdrapa",
           lambda x, y: "t" if y >= 33 or (x + y) % 9 == 0 else "T")
    for (x, y) in [(28, 26), (27, 27), (29, 27), (28, 28)]: c.pon(x, y, "g", "gualdrapa")
    # el jinete: pierna, torso con la franja roja, yelmo con penacho
    c.tramo((26, 21), (29, 27), 3, "s", "d", "pierna_j"); c.tramo((29, 27), (28, 31), 2, "s", "d", "pierna_j")
    c.poli([(23, 11), (30, 11), (31, 17), (29, 22), (24, 22), (22, 16)], "S", "jinete", lambda x, y: "S" if x < 27 else "s")
    c.linea((27, 13), (27, 21), "R", "_franja"); c.linea((28, 13), (28, 21), "r", "_franja")
    c.poli([(22, 3), (17, 2), (13, 5), (18, 5), (21, 7)], "R", "penacho", lambda x, y: "R" if y < 5 else "r")
    c.rejilla(22, 2, ["..kkkk..",
                      ".kHHSsk.",
                      "kHSSSssk",
                      "kSkkkkdk",
                      "kSkoofdk",
                      "kSSsssdk",
                      ".kssssk."], "yelmo")
    c.poli([(20, 12), (25, 12), (25, 19), (22, 23), (20, 19)], "T", "escudo", lambda x, y: "g" if x == 20 or y == 12 else ("T" if x < 23 else "t"))
    c.linea((12, 20), (57, 17), "W", "lanza"); c.linea((12, 21), (57, 18), "w", "lanza")
    c.rejilla(53, 16, ["HHHk", "SS.."], "lanza")
    c.poli([(40, 19), (46, 19), (44, 21), (46, 23), (40, 22)], "T", "banderola", lambda x, y: "T" if y < 21 else "t")
    c.tramo((28, 14), (31, 18), 3, "S", "s", "brazo_d"); c.pon(31, 18, "d", "mano"); c.pon(32, 18, "d", "mano")
    return c

# ---------------- JINETE LIGERO: galope tendido, a punto de lanzar la jabalina ----------------
def jinete(eq):
    c = Lienzo(58, 46, (255, 200, 106), eq)
    # patas lejanas, estiradas: la trasera hacia atrás, la delantera hacia delante
    pata(c, [(17, 26), (14, 31), (8, 32), (4, 35), (2, 35)], [5, 3, 2, 2], "K", "M", "e", "pata_t1")
    pata(c, [(36, 26), (41, 30), (46, 29), (50, 31)], [4, 3, 2], "K", "M", "e", "pata_d1")
    c.poli([(13, 22), (5, 20), (2, 23), (8, 25)], "e", "cola")
    c.poli([(14, 21), (37, 20), (41, 24), (38, 30), (17, 31), (12, 27), (12, 23)], "J", "cuerpo", lambda x, y: "J" if y < 25 else "K")
    c.poli([(35, 21), (41, 13), (46, 14), (45, 20), (40, 26)], "J", "cuello", lambda x, y: "J" if x < 43 else "K")
    c.poli([(43, 12), (48, 13), (54, 18), (54, 21), (49, 21), (44, 17)], "J", "cabeza_c", lambda x, y: "J" if y < 17 else "K")
    c.pon(43, 10, "K", "orejas"); c.pon(44, 11, "K", "orejas"); c.pon(47, 15, "f", "cabeza_c"); c.pon(53, 20, "M", "cabeza_c")
    for (x, y) in [(40, 14), (39, 16), (38, 18), (37, 20), (41, 13)]: c.pon(x, y, "e", "_crin")
    for (x, y) in [(44, 13), (50, 19), (46, 17)]: c.pon(x, y, "l", "_brida")
    c.poli([(22, 20), (32, 20), (33, 26), (21, 26)], "T", "manta", lambda x, y: "T" if y < 24 else "t")
    # patas cercanas, también estiradas, un poco por debajo de las lejanas
    pata(c, [(20, 28), (17, 33), (11, 35), (7, 38), (5, 38)], [5, 3, 2, 2], "J", "K", "e", "pata_t2")
    pata(c, [(35, 28), (40, 32), (45, 32), (49, 35)], [4, 3, 2], "J", "K", "e", "pata_d2")
    # el jinete, echado sobre el cuello, con el sombrero de acero del retrato
    c.tramo((27, 21), (31, 26), 3, "y", "u", "pierna_j")
    c.poli([(25, 12), (31, 11), (35, 15), (33, 21), (26, 21)], "B", "jinete", lambda x, y: "B" if x < 30 else "y")
    c.linea((33, 12), (27, 20), "l", "_correa")
    c.rejilla(29, 3, ["...kkkkk...",
                      "..kHHSSsk..",
                      ".kHSSSSssk.",
                      "kkkkkkkkkkk",
                      "kSSSSSsssdk",
                      ".kkcccccck.",
                      "..kcffofok.",
                      "...kcccck.."], "cabeza")
    c.tramo((27, 13), (22, 9), 3, "B", "y", "brazo_t"); c.tramo((22, 9), (21, 5), 2, "B", "y", "brazo_t")
    c.linea((10, 10), (37, 0), "W", "jabalina"); c.rejilla(35, 0, ["HHk"], "jabalina")
    c.pon(21, 5, "L", "mano"); c.pon(22, 5, "L", "mano")
    c.tramo((32, 14), (36, 18), 3, "B", "y", "brazo_d"); c.pon(37, 18, "L", "mano_d")
    return c

# ---------------- CABALLERO GRIFO: en vuelo, alas alzadas, el grifo con las garras por delante ----------------
def grifo(eq):
    c = Lienzo(58, 48, (230, 176, 74), eq)
    # ala lejana
    c.poli([(22, 20), (12, 4), (18, 3), (28, 14)], "e", "ala_t", lambda x, y: "e" if (x + y) % 4 else "Z")
    # patas de león recogidas hacia atrás (vuela)
    pata(c, [(16, 26), (11, 30), (6, 31), (2, 31)], [5, 3, 2], "8", "5", "5", "pata_t1")
    c.poli([(12, 25), (5, 28), (2, 33), (6, 31)], "8", "cola"); c.pon(1, 34, "e", "cola"); c.pon(2, 34, "e", "cola")
    c.poli([(14, 22), (36, 20), (40, 25), (37, 31), (17, 32), (12, 28)], "7", "cuerpo", lambda x, y: "6" if y < 24 else "7" if y < 29 else "8")
    pata(c, [(19, 28), (14, 33), (9, 35), (5, 35)], [5, 3, 2], "7", "8", "8", "pata_t2")
    # cuello de plumas y cabeza blanca de águila con pico amarillo
    c.poli([(34, 21), (39, 13), (45, 13), (44, 21), (39, 26)], "P", "cuello", lambda x, y: "P" if x < 42 else "p")
    c.rejilla(40, 9, ["..kkkk....",
                      ".kPPPPk...",
                      "kPPPPPPkk.",
                      "kPPfoPPggk",
                      "kpPPPPggjk",
                      ".kppPPkjk.",
                      "..kppk.k.."], "cabeza_g")
    # patas de águila adelantadas, con las garras abiertas
    pata(c, [(35, 27), (39, 31), (43, 33)], [4, 3], "6", "7", "j", "garra")
    c.rejilla(43, 32, ["gg.", "g.g", "g.g"], "garra")
    pata(c, [(32, 29), (35, 33), (38, 36)], [4, 3], "7", "8", "j", "garra2")
    c.rejilla(38, 35, ["gg", "g.", "g."], "garra2")
    # el caballero, con la franja roja del retrato
    c.tramo((26, 21), (28, 27), 3, "s", "d", "pierna_j")
    c.poli([(23, 11), (30, 11), (31, 17), (29, 22), (24, 22), (22, 16)], "S", "jinete", lambda x, y: "S" if x < 27 else "s")
    c.linea((27, 13), (27, 21), "R", "_franja")
    c.poli([(22, 3), (17, 2), (13, 5), (18, 5), (21, 7)], "R", "penacho", lambda x, y: "R" if y < 5 else "r")
    c.rejilla(22, 2, ["..kkkk..",
                      ".kHHSsk.",
                      "kHSSSssk",
                      "kSkkkkdk",
                      "kSkoofdk",
                      "kSSsssdk",
                      ".kssssk."], "yelmo")
    # ala cercana, alzada: pardo oscuro, con el canto claro y las plumas marcadas
    c.poli([(20, 21), (8, 8), (2, 0), (14, 1), (24, 8), (30, 16)], "l", "ala_d",
           lambda x, y: "L" if y < 5 or (x * 2 + y) % 9 == 0 else ("l" if (x + y) % 5 else "e"))
    for (a, b) in [((20, 20), (4, 1)), ((24, 18), (12, 2)), ((27, 16), (19, 3))]: c.linea(a, b, "e", "_plumas")
    c.linea((14, 19), (55, 13), "W", "lanza"); c.rejilla(52, 12, ["HHHk"], "lanza")
    c.tramo((28, 14), (31, 16), 3, "S", "s", "brazo_d"); c.pon(32, 16, "d", "mano")
    return c

PAL.update({"J": (156, 102, 58), "K": (120, 78, 44), "M": (84, 54, 32)})

def pata(c, puntos, anchos, col, sombra, casco, pieza):
    """una pata de montura: muslo grueso que se afina, con sus articulaciones, y el casco al final"""
    for (a, b, w) in zip(puntos, puntos[1:], anchos): c.tramo(a, b, w, col, sombra, pieza)
    hx, hy = puntos[-1]
    for (dx, dy) in ((0, 0), (1, 0), (-1, 0), (0, -1)): c.pon(hx + dx, hy + dy, casco, pieza)

TROPAS2 = [("Heraldo del Reino", heraldo), ("Capellán del Reino", capellan), ("Mariscal del Reino", mariscal), ("Eco de armas", eco)]
MONTADOS = [("Caballero", caballero), ("Jinete ligero", jinete), ("Caballero grifo", grifo)]
ARMAS = ARMAS + ("asta", "bandera", "frasco", "_gotas", "espada", "lanza", "banderola", "jabalina", "bolsa")

# clase del juego de cada figura (así se llaman los PNG del tablero)
CLASE = {"Miliciano": "guerrero", "Montaraz": "cazador", "Hechicero de armas": "arcanista", "Escudero de Hierro": "paladin", "Batidor": "picaro",
         "Piquero del Reino": "piquero", "Heraldo del Reino": "heraldo", "Capellán del Reino": "capellan", "Mariscal del Reino": "lider",
         "Eco de armas": "eco", "Caballero": "caballero", "Jinete ligero": "jinete", "Caballero grifo": "jinete_alado"}

def exportar(dest=None):
    """las 13 figuras con las dos claves magenta del bando (el juego las cambia por el color de cada bando)"""
    dest = dest or os.environ.get("DEST_FIGURAS") or r"C:/Users/mherr/OneDrive/Desktop/dnd/dnd_compendio/assets/fractura/figuras/caballeros-del-reino"
    os.makedirs(dest, exist_ok=True)
    for n, f in TROPAS + TROPAS2 + MONTADOS:
        f(((255, 0, 255), (160, 0, 160))).imagen().save(os.path.join(dest, CLASE[n] + ".png"))
    print("exportadas", len(TROPAS + TROPAS2 + MONTADOS), "figuras en", dest)

if __name__ == "__main__":
    if "--exportar" in sys.argv: exportar()
    else:
        hoja(TROPAS, "brurland_tablero_1.png"); hoja(TROPAS2, "brurland_tablero_2.png"); hoja(MONTADOS, "brurland_tablero_montados.png")
