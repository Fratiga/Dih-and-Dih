"""Genichiro Nakamuro en el tablero, dibujado a mano (28-dic-2026), con las reglas de la memoria
feedback_heroes_tablero_animacion (3/4 de cuerpo entero, la cabeza gira con el tronco, codos medidos, el brazo que cuelga
dobla el codo hacia atrás, intermedios entre poses, efectos por fases, el rasgo estrella a mano).

Del retrato: dragón rojo de oriente hecho samurái. Cabeza de dragón de escamas rojas con el hocico hacia delante, el ojo
dorado abierto y el otro cerrado por la cicatriz, las astas oscuras ramificadas, los bigotes largos y la melena blanca y
salvaje que le rodea la cara y le cae por la espalda (el rasgo estrella: mechón a mechón). Pecho de escamas con las placas
claras del vientre, el obi y el hakama negro; la cola de dragón. La katana en su vaina negra al costado izquierdo (el
lejano): en guardia de iaijutsu, la mano izquierda en la vaina y la derecha sobre la empuñadura.
Ataque: el desenvaine iai (se agazapa, se lanza y corta en un destello; el corte se abre en el enemigo un instante
después) y vuelve a envainar. Habilidades: Postura del río (desenvaina y guarda con la hoja alta; un río rojo le rodea a
él y a los suyos) y Duelo (señala al rival con la katana y el espíritu del dragón se alza detrás).

Se llama desde tablero_heroes.genichiro(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

CARA = [                       # casi de frente, como el retrato: las cejas de hueso, el ojo dorado, el otro cerrado por
    ".....ГГГГГ.....",          # la cicatriz, el hocico corto y ancho con la nariz y la boca abierta con los colmillos
    "...ГГВВВВВГГ...",
    "..ГВББВВВББВГ..",
    ".ГВДДДВВВДДДВГ.",
    ".ГДЇЇДВВВДДДВГ.",
    ".ГВДДВВБВВЕВВГ.",
    "ГВВВВВББББВЕВВГ",
    "ГВВВДБББББДВВВГ",
    ".ГВВДДДДДДДДДД.",
    ".ГВВВЂВВВЂВВГ..",
    "..ГВВЕЕЕЕЕВГ...",
    "...ГВЕЕЕЕВГ....",
    "....ГГГГГГ.....",
]
CARA_RISA = [                  # la sonrisa de colmillos: la comisura sube y enseña los dientes (zanshin, el duelo)
    ".....ГГГГГ.....",
    "...ГГВВВВВГГ...",
    "..ГВББВВВББВГ..",
    ".ГВДДДВВВДДДВГ.",
    ".ГДЇЇДВВВДДДВГ.",
    ".ГВДДВВБВВЕВВГ.",
    "ГВВВВВББББВЕВДГ",
    "ГВВВДБББББДВДВГ",
    ".ГВВДЂЂЂЂЂДД...",
    ".ГВВВДДДДДВВГ..",
    "..ГВВЕЕЕЕЕВГ...",
    "...ГВЕЕЕЕВГ....",
    "....ГГГГГГ.....",
]
CARA_PERFIL = [                # de lado: el hocico largo, el ojo dorado bajo la ceja y la boca abierta
    "...ГГГГ........",
    "..ГВББББГГ.....",
    ".ГВББВВВВВГГ...",
    "ГВВВВДДДВВВВГ..",
    "ГВВВДЇЇДВВВВВГ.",
    "ГВВВВДДВВВБББББГ",
    "ГВВВВВВВВБББВВДГ",
    ".ГВВВВДДДДДДДДДД",
    ".ГВВВВЂВВВЂВВВГ.",
    "..ГВВВЕЕЕЕЕЕГ...",
    "...ГВВЕЕЕЕГГ....",
    "....ГГГГГ.......",
]
CARA_ESPALDA = [               # de espaldas: la nuca, casi tapada por la melena
    "....ГГГГГ......",
    "..ГГВВВВВГГ....",
    ".ГВВВВВВВВВГ...",
    "ГВВВВДВВВВВВГ..",
    "ГВВВВДВВВВВВГ..",
    "ГВВВВДВВВВВВГ..",
    "ГВВВВДВВВВВВГ..",
    ".ГВВВДВВВВВГ...",
    ".ГВВВВВВВВВГ...",
    "..ГВВВВВВВГ....",
    "...ГВВВВВГ.....",
    "....ГГГГГ......",
]
TORSO = [                      # de lado (columna 6): las placas claras del vientre delante, el obi y el hakama
    "..ГВВВВГ....",
    ".ГВББВВВГ...",
    "ГВББВВВЕГ...",
    "ГВБВВВЕЕГ...",
    "ГВВВВВЁЁЕГ..",
    "ГВВВВВЕЕЕГ..",
    ".ГВВВВЁЁЕГ..",
    ".ГВВВВЕЕГ...",
    ".ГВВВЁЁЁГ...",
    ".ЋЋЋЋЋЋЋЋ...",
    ".ЉЈЈЈЈЈЈЉ...",
    "..ЉЈЈЈЈЉ....",
]
TORSO_FRENTE = [               # el pecho hacia nosotros (columna 7)
    "...ГВВВВВГ....",
    "..ГВББВВВВГ...",
    ".ГВББВЕЕВВВГ..",
    "ГВББВЕЕЕЕВВГ..",
    "ГВБВВЁЁЁЁВВГ..",
    "ГВВВВЕЕЕЕВВГ..",
    ".ГВВВЁЁЁЁВГ...",
    ".ГВВВЕЕЕЕВГ...",
    ".ГВВВЁЁЁВВГ...",
    ".ЋЋЋЋЋЋЋЋЋЋ...",
    ".ЉЈЈЈЈЈЈЈЉ....",
    "..ЉЈЈЈЈЈЉ.....",
]
TORSO_ESPALDA = [              # de espaldas (columna 6): la cresta dorsal oscura
    "..ГВВВВГ....",
    ".ГВВДВВВГ...",
    "ГВВВДВВВВГ..",
    "ГВБВДВВБВГ..",
    "ГВБВДВВБВГ..",
    "ГВВВДВВВВГ..",
    ".ГВВДВВВГ...",
    ".ГВВДВВВГ...",
    ".ГВВДВВВГ...",
    ".ЋЋЋЋЋЋЋЋ...",
    ".ЉЈЈЈЈЈЈЉ...",
    "..ЉЈЈЈЈЉ....",
]
MUSLO = ["ЉЈЈЈЈЉ", "ЉЈЊЈЈЉ", "ЉЈЊЈЈЉ", "ЉЈЈЈЈЉ"]                       # el hakama, ancho
GREBA = ["ЉЈЊЈЈЉ.", "ЉЈЊЈЈЉ.", "ЉЈЈЊЈЈЉ", "ЉЈЈЊЈЈЉ", "ЉЈЈЊЈЈЉ", "ЉЉЈЈЈЉЉ"]
PIE = [".ГВВВ..", "ГВВВВЂЂ"]                                          # el pie de dragón con las garras blancas
MANO = ["ВВ.", "ВВЂ", "Ђ.Ђ"]
OSCURO = {"В": "Г", "Б": "В", "Г": "Д", "Е": "Ё", "Ј": "Љ", "Њ": "Ј", "Ђ": "Ѓ"}

# la melena, mechón a mechón: (raíz, control, punta, grosor) desde la esquina de la cabeza; los de atrás van detrás de la
# cabeza y le caen por la espalda, los de delante son la gorguera blanca de la mejilla y la barba bajo la mandíbula
MECHONES_ATRAS = [((5, 1), (2, -5), (-3, -5), 5.0), ((4, 2), (-2, -2), (-8, 0), 5.2), ((3, 4), (-4, 4), (-10, 7), 5.2),
                  ((2, 6), (-3, 11), (-7, 17), 5.0), ((4, 8), (0, 14), (-3, 21), 4.6), ((6, 10), (5, 14), (3, 19), 4.0),
                  ((12, 4), (16, 7), (15, 13), 4.2), ((12, 8), (15, 12), (12, 17), 3.6), ((10, 1), (14, -2), (17, 0), 3.6)]
MECHONES_DELANTE = [((1, 8), (-1, 11), (0, 14), 3.0), ((6, 13), (6, 15), (7, 17), 2.6)]

SECUENCIAS = {
    # en guardia de iai, chulo: la barbilla alta, la mano en la vaina y la otra en el puño; con el pulgar asoma un dedo de
    # hoja y la vuelve a cerrar (clic), parpadea, resopla humo por la nariz y la cola da un latigazo
    "reposo": [("idle", 260), ("i2", 220), ("i3", 200), ("i4", 160), ("i5", 220), ("i6", 120), ("i7", 240), ("i8", 220)],
    "paso": [("w1", 120), ("w1b", 100), ("w1c", 110), ("w1d", 100), ("w2", 120), ("w2b", 100), ("w2c", 110), ("w2d", 100)],
    # el iai: se agazapa, más abajo con el ojo encendido y humo por la nariz; el destello (ya está delante con la hoja
    # tendida y una raya de luz que cruza), el tajo sigue, zanshin con media sonrisa, el corte se abre en el rival, sacude
    # la sangre, mete la hoja en la vaina y clic
    "ataque": [("idle", 160), ("ap", 140), ("a0", 120), ("a0b", 240), ("a1a", 50), ("a1", 50), ("a1b", 70), ("a1z", 240), ("a2", 180),
               ("a3a", 90), ("a3", 130), ("a3b", 120), ("a4a", 200), ("a4", 180)],
    "postura": [("idle", 160), ("h1p", 140), ("h1a", 200), ("h1b", 180), ("h1c", 260), ("h1d", 300), ("h1g", 140), ("h1e", 200), ("h1f", 180)],
    # el duelo: desenvaina, señala al rival, el dragón cian sale de sus pies y se enrosca sobre él, ruge al rival y lo
    # marca; queda en guardia con el dragón encima mientras dura el duelo (duelo_aura, en bucle) y al acabar (duelo_fin)
    # el dragón se deshace y envaina
    "duelo": [("idle", 160), ("h2p", 140), ("h2a", 220), ("h2b", 200), ("h2q", 160), ("h2c", 280), ("h2d", 220), ("h2e", 220)],
    "duelo_aura": [("h2d", 220), ("h2e", 220), ("h2g", 220), ("h2h", 220)],
    "duelo_fin": [("h2h", 160), ("h2f", 200), ("h2i", 180), ("idle", 200)],
    # atacar en duelo: desde la guardia con el dragón encima, alza la hoja (el dragón se recoge), corta hacia abajo y el
    # dragón se lanza a la vez y muerde al rival; el corte se abre, el dragón vuelve a enroscarse y él vuelve a la guardia
    "ataque_duelo": [("h2d", 160), ("da0b", 220), ("da1a", 50), ("da1", 50), ("da1b", 80), ("da1z", 220), ("da2", 180), ("da3", 120), ("h2e", 200)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "i8", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a0b", "a1a", "a1b", "a1z", "a3a", "a3", "a3b", "a4a", "a4",
         "h1p", "h1d", "h1e", "h1f", "h1g", "h2p", "h2q", "h2d", "h2e", "h2f", "h2g", "h2h", "h2i",
         "da0b", "da1a", "da1", "da1b", "da1z", "da2", "da3"]

BRAZO = 7.5
# de lado los dos hombros casi se tapan (perfil): el lejano no va 2 px detrás sino 1 delante del cercano menos 1
HOMBROS = {"lado": (2, 1), "espalda": (4, -3), "frente": (-2, 5)}
GIRO_BASE = "frente"
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "Б": (210, 74, 58), "В": (160, 42, 38), "Г": (100, 24, 28), "Д": (58, 16, 22),           # las escamas rojas
        "Е": (218, 136, 112), "Ё": (172, 94, 82), "Ї": (255, 214, 60),                            # el vientre y el ojo
        "Ђ": (238, 234, 228), "Ѓ": (196, 190, 186), "Є": (142, 136, 134),                         # la melena blanca
        "Ѕ": (124, 46, 36), "І": (80, 26, 24),                                                    # las astas
        "Ј": (56, 50, 60), "Љ": (32, 28, 36), "Њ": (84, 76, 88), "Ћ": (222, 212, 192),            # el hakama y el obi
        "Ќ": (226, 234, 242), "Ѝ": (150, 162, 176), "Ў": (206, 164, 72), "Џ": (30, 26, 32),       # la katana
    })
    RIO = ((255, 214, 204), (232, 72, 70), (146, 22, 34))
    CIAN = ((226, 255, 255), (86, 222, 240), (24, 122, 172))
    ACERO = ((255, 255, 255), (226, 236, 246), (170, 190, 214))
    ORO = ((255, 240, 170), (255, 214, 60), (200, 140, 30))

    def rejilla(c, filas, x, y, pieza, mapa=None):
        for j, fila in enumerate(filas):
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x + i, y + j, (mapa or {}).get(ch, ch), pieza)

    def cizalla(c, filas, col, a, b, pieza, mapa=None):
        m = max(2, int(round(b[1] - a[1])) + 1)
        for j in range(m):
            t = j / (m - 1); fila = filas[min(len(filas) - 1, int(round(t * (len(filas) - 1))))]
            x = a[0] + (b[0] - a[0]) * t - col; y = a[1] + j
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x + i, y, (mapa or {}).get(ch, ch), pieza)

    def pierna(c, cad, rod, pie, pieza, oscura):
        mp = OSCURO if oscura else None
        rejilla(c, PIE, round(pie[0]) - 2, round(pie[1]) + 1, pieza, mp)
        cizalla(c, MUSLO, 3, cad, rod, pieza, mp)
        cizalla(c, GREBA, 3, (rod[0], rod[1] + 1), pie, pieza, mp)

    def brazo(c, hombro, mano, pieza, oscura, atras=False, alto=False):
        cl, cm, cs = ("В", "Г", "Д") if oscura else ("Б", "В", "Г")
        elige = (lambda x, y: -y) if alto else ((lambda x, y: -x) if atras else (lambda x, y: y))
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, elige)[0]
        TH.miembro(c, hombro, codo, 3.8, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 3.4, cm, cs, pieza, cl)

    def curva(r, q, p, t):
        return ((1 - t) ** 2 * r[0] + 2 * (1 - t) * t * q[0] + t * t * p[0], (1 - t) ** 2 * r[1] + 2 * (1 - t) * t * q[1] + t * t * p[1])

    def mechon(c, hx, hy, r, q, p, g, fase, lag, k, pieza):
        """un mechón blanco con volumen: discos que adelgazan hacia la punta (luz arriba, sombra abajo y en la punta);
        la punta se queda atrás con el movimiento y ondea"""
        ola = math.sin(fase * 1.3 + k * 1.7)
        q = (q[0] + lag * 0.5, q[1] + ola * 0.6); p = (p[0] + lag + ola * 0.8, p[1] + ola * 0.7 - abs(lag) * 0.15)
        n = 22
        for i in range(n + 1):
            t = i / n; x, y = curva(r, q, p, t); rad = g / 2 * (1 - t * 0.75) + 0.3
            R = int(rad) + 1
            for dy in range(-R, R + 1):
                for dx in range(-R, R + 1):
                    if dx * dx + dy * dy > rad * rad: continue
                    col = "Є" if t > 0.82 or dy > rad * 0.45 else ("Ђ" if dy < -rad * 0.2 and dx < rad * 0.4 else "Ѓ")
                    c.pon(hx + x + dx, hy + y + dy, col, pieza)

    def astas(c, hx, hy, lag, giro="frente"):
        """las astas de dragón, finas y ramificadas. Casi de frente se abren a los dos lados (como en el retrato); de lado y
        de espaldas suben hacia atrás"""
        if giro == "frente": cuales = ((hx + 11, hy + 1, 0.9, "І", 1), (hx + 3, hy + 1, 1.0, "Ѕ", -1))
        else: cuales = ((hx + 8, hy + 1, 0.8, "І", -1), (hx + 5, hy + 1, 1.0, "Ѕ", -1))
        for (bx, by, esc, cl, sg) in cuales:
            pts = [(bx, by), (bx + sg * 2 * esc, by - 5 * esc), (bx + sg * 5 * esc, by - 10 * esc), (bx + sg * 9 * esc, by - 13 * esc)]
            ramas = [(pts[1], (pts[1][0] - sg * 3 * esc, pts[1][1] - 5 * esc)), (pts[2], (pts[2][0] - sg * 1.5 * esc, pts[2][1] - 5 * esc)),
                     (pts[2], (pts[2][0] + sg * 4 * esc, pts[2][1] - 1 * esc))]
            for (a, b) in list(zip(pts, pts[1:])) + ramas:
                n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2) + 1
                for i in range(n + 1):
                    t = i / n; c.pon(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, cl, "astas")
            for i in range(6): c.pon(pts[0][0] - sg - i * 0.35 * -sg, pts[0][1] - i * 0.9, cl, "astas")     # la base, más gruesa

    def bigotes(c, hx, hy, fase, lag, giro):
        """los bigotes largos: salen del hocico y ondean; casi de frente uno a cada lado"""
        lados = ((2, 7, -1), (13, 7, 1)) if giro == "frente" else ((13, 7, -1), (13, 8, -1))
        for n_, (bx, by, sg) in enumerate(lados):
            for k in range(13):
                x = hx + bx + sg * k * 0.8 + lag * k / 14; y = hy + by + k * 0.6 + math.sin(k * 0.6 + fase * 1.2 + n_ * 1.4) * 1.2
                c.pon(x, y, "В" if k < 8 else "Г", "melena_bigote")

    def cola(c, cad, fase, lag):
        """la cola de dragón: sale de la cadera, baja hacia atrás y sube en la punta con su borla blanca; va con retraso"""
        r = (cad[0] - 3, cad[1] + 1); q = (cad[0] - 12 + lag * 0.4, cad[1] + 14); p = (cad[0] - 19 + lag, cad[1] + 4 + math.sin(fase * 1.1) * 2)
        n = 30
        for i in range(n + 1):
            t = i / n; x, y = curva(r, q, p, t); w = 3.6 * (1 - t) + 1
            for d in range(int(w)):
                c.pon(x, y - w / 2 + d, "Е" if d == int(w) - 1 and t < 0.85 else ("Б" if d == 0 else "В"), "cola")
        for k in range(3):                                            # la borla de pelo blanco en la punta
            mechon(c, 0, 0, p, (p[0] - 3, p[1] - 2 + k * 2), (p[0] - 6 + lag * 0.3, p[1] - 3 + k * 3), 3.6, fase, lag * 0.3, k + 9, "cola_borla")

    def katana(c, mano, a, largo=22, pieza="katana", vaina=False, filo=1):
        """la katana: el puño negro con el trenzado, la tsuba de oro y la hoja de acero con el filo claro, algo curva"""
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in range(-5, 2):
            c.pon(mano[0] + ux * k, mano[1] + uy * k, "Џ" if k % 2 else "Ћ", pieza)
        for t in (-1.5, -0.5, 0.5, 1.5): c.pon(mano[0] + ux * 2 + vx * t, mano[1] + uy * 2 + vy * t, "Ў", pieza)
        if vaina: return
        for k in range(3, largo + 1):
            cur = -1.6 * (k / largo) ** 2 * filo                      # la curva de la hoja, hacia el lomo
            x, y = mano[0] + ux * k + vx * cur, mano[1] + uy * k + vy * cur
            s_ = 1 if filo >= 0 else -1                               # el filo claro, del lado que corta
            c.pon(x, y, "Ѝ", pieza); c.pon(x + vx * 0.8 * s_, y + vy * 0.8 * s_, "Ќ" if k < largo else "Ѝ", pieza)

    def vaina(c, boca, a, largo=17):
        ux, uy = math.cos(a), math.sin(a)
        for k in range(largo):
            x, y = boca[0] + ux * k, boca[1] + uy * k
            c.pon(x, y, "Љ", "vaina"); c.pon(x, y - 1, "Њ" if k % 5 else "Ў", "vaina")
        c.pon(boca[0], boca[1], "Ў", "vaina"); c.pon(boca[0], boca[1] - 1, "Ў", "vaina")

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (255, 214, 60), TH.EQ); c.fuerte = ("brazo", "mano", "katana"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "mano_d", "katana"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "frente"); fase = P.get("fase", 0)
        dd, dt = HOMBROS[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); lag = P.get("lag", 0)
        hx, hy = round(cue[0]) - 7 + cab[0], round(cue[1]) - 12 + cab[1]
        cola(c, cad, fase, P.get("lcola", lag))
        for k, (r, q, p, g) in enumerate(MECHONES_ATRAS): mechon(c, hx, hy, r, q, p, g, fase, lag, k, "melena")
        astas(c, hx, hy, lag, giro)
        if giro == "frente":                              # a 3/4: la pierna cercana (delante) a la izquierda
            (rt, pt), (rd, pd) = sorted([(P["rt"], P["pt"]), (P["rd"], P["pd"])], key=lambda q: -q[1][0])
            cad_t, cad_d = (cad[0] + 2, cad[1]), (cad[0] - 2, cad[1])
        else:
            rt, pt, rd, pd = P["rt"], P["pt"], P["rd"], P["pd"]; cad_t, cad_d = (cad[0] - 1, cad[1]), (cad[0] + 1, cad[1])
        pierna(c, cad_t, rt, pt, "pierna_t", True)
        boca = (cad[0] + 3, cad[1]); av = P.get("av", math.radians(165))   # la vaina al costado lejano, hacia atrás
        vaina(c, boca, av)
        brazo(c, ht, mt, "brazo_t", True); rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t", OSCURO)
        if P.get("katana") == "mano" and P.get("ktras"): katana(c, md, P["ka"], filo=P.get("filo", 1))   # entrando en la vaina, por detrás
        T, eje = {"lado": (TORSO, 6), "frente": (TORSO_FRENTE, 7), "espalda": (TORSO_ESPALDA, 6)}[giro]
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        pierna(c, cad_d, rd, pd, "pierna_d", False)
        cara = {"frente": CARA_RISA if P.get("risa") else CARA, "lado": CARA_PERFIL, "espalda": CARA_ESPALDA}[giro]   # gira con el tronco
        if P.get("parpadeo") and giro != "espalda": cara = [fila.replace("Ї", "Г") for fila in cara]
        rejilla(c, cara, hx, hy, "cabeza")
        delante = MECHONES_DELANTE if giro != "espalda" else MECHONES_DELANTE + [((2, 3), (5, 5), (8, 9), 3.0), ((4, 1), (8, 3), (11, 6), 3.0)]
        for k, (r, q, p, g) in enumerate(delante): mechon(c, hx, hy, r, q, p, g, fase, lag * 0.5, k + 4, "melena_delante")
        if giro != "espalda": bigotes(c, hx, hy, fase, P.get("lbig", lag), giro)
        if P.get("katana") != "mano":
            katana(c, (boca[0] + math.cos(av) * -5, boca[1] + math.sin(av) * -5), av + math.pi, vaina=True)   # envainada
            if P.get("koi"):                                          # el pulgar empuja la tsuba: asoma un dedo de hoja
                for k in range(2): c.pon(boca[0] - math.cos(av) * (k + 0.5), boca[1] - math.sin(av) * (k + 0.5) - 1, "Ќ", "katana")
        brazo(c, hd, md, "brazo_d", False, P.get("colgando", False), P.get("codo_alto", False))
        if P.get("katana") == "mano" and not P.get("ktras"): katana(c, md, P["ka"], filo=P.get("filo", 1))   # después del brazo: el puño asoma por detrás de la mano
        rejilla(c, MANO, round(md[0]) - 1, round(md[1]) - 1, "mano_d")
        cabp = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cabp); x1 = max(x for x, _ in cabp); y0 = min(y for _, y in cabp); y1 = max(y for _, y in cabp)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        c.ojo = (hx + (3.5 if giro == "frente" else 5.5), hy + 4)
        c.nariz = (hx + 7, hy + 7) if giro == "frente" else (hx + 15, hy + 6)
        c.cabeza = (hx + 7, hy)
        efectos(c, P, P.get("base", f))
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:                                   # las estelas, solo por detrás de la figura
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue                                        # la estela maciza: sin transparencias ni ruido
            if al > hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    def destello(c, x, y, r, al=255):
        """el brillo de una estrella: la cruz de luz del ojo o del acero"""
        for k in range(-r, r + 1):
            a = int(al * (1 - abs(k) / (r + 1)))
            for (px_, py_) in ((x + k, y), (x, y + k)):
                sobre = c.px.get((int(round(px_)), int(round(py_))), (0, ""))[1] == "cabeza"
                EF.fx(c, px_, py_, ORO[0], min(a, 115) if sobre else a)

    def estela(c, piv, a0, a1, r0, r1, alfa=255):
        """el tajo: la franja que barre la punta desde el fotograma anterior, por detrás de la figura, en tonos macizos
        (blanco por fuera, acero, rojo por dentro); la parte más vieja del arco se adelgaza hasta el borde"""
        n = int(abs(a1 - a0) * r1 * 1.5) + 2
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n; t = i / n
            dentro = r1 - (1 if t < 0.3 else (3 if t < 0.6 else 5))
            for k in range(max(r0, dentro), r1 + 1):
                col = ACERO[0] if k >= r1 - 1 else (ACERO[2] if k >= r1 - 3 else RIO[1])
                c.tras.append((round(piv[0] + math.cos(a) * k), round(piv[1] + math.sin(a) * k), col, 255 if alfa >= 110 else alfa))

    def rio(c, cx, r, alto, alfa, fase, n=3):
        """el río rojo: cintas de agua que giran alrededor a distintas alturas, con gotas"""
        for j in range(n):
            for i in range(60):
                a = i / 60 * math.tau + fase * 0.5 + j * 2.1
                x = cx + math.cos(a) * r * (1 - j * 0.15); y = SU - 2 - alto * j / max(1, n - 1) + math.sin(a) * r * 0.22 + math.sin(a * 3 + fase) * 0.8
                atras = math.sin(a) < 0
                if atras: c.tras.append((round(x), round(y), RIO[2], int(alfa * 0.8)))
                else: EF.fx(c, x, y, RIO[1] if i % 7 else RIO[0], alfa)
        rnd = random.Random(fase * 7 + 3)
        for k in range(6): EF.fx(c, cx + rnd.uniform(-r, r), SU - 4 - rnd.uniform(0, alto + 6), RIO[rnd.randint(0, 1)], alfa)

    def dragon_sobre(c, cx, cy, fase, alfa, forma=1.0, cols=None, alcance=0.0, boca=False):
        """el espíritu del dragón del duelo, cian: sale de detrás de él, se enrosca por encima de su cabeza y asoma la
        cabeza por delante mirando al rival, con la crin blanca y el ojo de oro. forma < 1 es mientras se forma"""
        cols = cols or CIAN
        P0, P1, P2, P3 = (cx - 19, cy + 16), (cx - 22, cy - 15), (cx + 6, cy - 24), (cx + 19, cy - 13)
        RIVAL = (62, 30)
        if alcance > 0:                                               # se lanza: la cabeza va al rival
            P3 = (P3[0] + (RIVAL[0] - P3[0]) * alcance, P3[1] + (RIVAL[1] - P3[1]) * alcance)
            P2 = (P2[0] + 15 * alcance, P2[1] + 6 * alcance); P1 = (P1[0] + 6 * alcance, P1[1] - 2 * alcance)
        elif alcance < 0:                                             # se recoge hacia atrás y arriba, listo para lanzarse
            P3 = (P3[0] + 9 * alcance, P3[1] + 4 * alcance); P2 = (P2[0] + 6 * alcance, P2[1] + 2 * alcance)
        n = 48; pts = []
        for i in range(n):
            t = i / (n - 1) * forma
            x = (1 - t) ** 3 * P0[0] + 3 * (1 - t) ** 2 * t * P1[0] + 3 * (1 - t) * t * t * P2[0] + t ** 3 * P3[0]
            y = (1 - t) ** 3 * P0[1] + 3 * (1 - t) ** 2 * t * P1[1] + 3 * (1 - t) * t * t * P2[1] + t ** 3 * P3[1]
            pts.append((x, y + math.sin(t * 11 + fase * 1.3) * 1.8, t))
        for i, (x, y, t) in enumerate(pts[:-2]):
            w = 1.8 + 3.0 * math.sin(math.pi * min(1, t / 0.95))
            R = int(w) + 1
            for dy in range(-R, R + 1):
                for dx in range(-R, R + 1):
                    r2 = dx * dx + dy * dy
                    if r2 > w * w: continue
                    col = cols[0] if dy > w * 0.45 else (cols[2] if dy < -w * 0.45 or r2 > (w - 1) ** 2 else cols[1])
                    c.tras.append((round(x + dx), round(y + dy), col, alfa))
            if i % 3 == 0:                                            # la crin blanca por el lomo
                for k in range(3): c.tras.append((round(x - k * 0.6), round(y - w - 1 - k), (240, 248, 255), max(60, alfa - k * 50)))
        hx_, hy_, _ = pts[-1]
        CAB = (["...s...s..", "..ss..ss..", ".srrrrrr..", "srrorrrRRR", "rrrrrrW.W.", "rrr.......", "rrrrW.W...", ".rrrrrRRR.", "..rrrr...."] if boca
               else ["...s...s..", "..ss..ss..", ".srrrrrr..", "srrorrrRRR", "rrrrrrRRRW", ".rrWrWrrr.", "..rrrrr..."])
        for j, fl in enumerate(CAB):
            for i, ch in enumerate(fl):
                if ch == ".": continue
                col = {"s": (70, 150, 190), "r": cols[1], "R": cols[0], "o": ORO[1], "W": (240, 248, 255)}[ch]
                x, y = hx_ - 3 + i, hy_ - 4 + j
                if c.px.get((int(x), int(y)), (0, ""))[1] == "cabeza": continue
                EF.fx(c, x, y, col, 255 if ch == "o" else min(255, alfa + 50))
        for k in range(6):                                            # los bigotes del dragón, ondeando hacia atrás
            EF.fx(c, hx_ + 5 - k, hy_ + 1 + k * 0.4 + math.sin(k + fase) * 0.8, cols[0], 180 - k * 20)
        return (hx_ + 6, hy_)

    def humo_nariz(c, fase, fuerza=150):
        x, y = c.nariz
        for k in range(3): EF.fx(c, x + 3 + k, y - 1 - k + (fase % 2), (200, 196, 190), min(110, fuerza - k * 40))
        EF.humo(c, (x + 7, y - 4), 1.6, semilla=fase + 2, fuerza=fuerza - 40)

    def raya(c, x0, x1, y, al=255, cols=None):
        """la raya del destello del iai: un hilo blanco largo con el brillo rojo, fino en las puntas"""
        cols = cols or (ACERO[0], RIO[1])
        n = int(x1 - x0)
        for i in range(n + 1):
            t = i / max(1, n); f_ = math.sin(math.pi * t)
            x = x0 + i
            c.tras.append((round(x), round(y), cols[0], int(al * (0.4 + 0.6 * f_))))
            if f_ > 0.35:
                c.tras.append((round(x), round(y) - 1, cols[1], int(al * 0.55 * f_))); c.tras.append((round(x), round(y) + 1, cols[1], int(al * 0.55 * f_)))
            EF.fx(c, x, y, cols[0], int(al * f_)) if x > P_md_x[0] else None

    def corte(c, mano, abierto):
        """el corte en el rival: el tramo del arco que recorrió la punta al pasar por él (de arriba y delante hacia abajo),
        con el mismo centro que la estela; cerrado es un hilo blanco, abierto se ensancha en rojo. Devuelve su centro"""
        R = 16
        for i in range(25):
            t = i / 24; a = -1.3 + 0.8 * t
            x, y = mano[0] + math.cos(a) * R, mano[1] + math.sin(a) * R
            f_ = math.sin(math.pi * t)
            if abierto:
                EF.fx(c, x, y, ACERO[0], 255); EF.fx(c, x - 0.6, y + 0.8, RIO[0], int(240 * f_)); EF.fx(c, x + 0.6, y - 0.8, RIO[1], int(230 * f_))
            else: EF.fx(c, x, y, ACERO[0], int(90 + 150 * f_))
        a = -0.9; return (mano[0] + math.cos(a) * R, mano[1] + math.sin(a) * R)

    P_md_x = [0]
    def efectos(c, P, f):
        md, mt, cad, fase = P["md"], P["mt"], P["cad"], P.get("fase", 0)
        P_md_x[0] = md[0] + 1
        if P.get("duelo"):
            al, bo = {"a0b": (-0.6, True), "a1a": (0.35, True), "a1": (0.8, True), "a1b": (1.0, False), "a1z": (0.85, False),
                      "a2": (0.45, False), "a3": (0.15, False)}.get(f, (0.0, False))
            cx_, cy_ = c.cabeza
            dragon_sobre(c, cx_, cy_, fase, 210, alcance=al, boca=bo)
            if f in ("a1a", "a1"):                                    # el lanzamiento: estelas cian detrás de la cabeza
                for k in range(4): EF.velocidad(c, (cx_ + 10 + k * 3, cy_ - 16 + k * 3), math.pi * 0.95, 8, 1, col=CIAN[1])
            if f == "a1b":                                            # el mordisco: un estallido cian sobre el rival
                EF.impacto(c, 63, 30, 6, cols=CIAN); EF.ondas(c, (63, 30), (4, 8), 0.8, cols=CIAN)
            if f in ("a1b", "a1z", "a2"):
                for k in range(8): a = k / 8 * math.tau + fase * 0.3; EF.fx(c, 60 + math.cos(a) * 4, 34 + math.sin(a) * 4, ORO[1], 150)
        if f in ("i6", "a0"): humo_nariz(c, fase)
        if f == "i3": destello(c, cad[0] + 4, cad[1] - 2, 1, 200)
        if f == "i4": destello(c, cad[0] + 3, cad[1] - 1, 2, 230)
        # el katanazo: desenvaina hacia arriba (aviso: el ojo y el brillo de la punta), la alza a dos manos por delante de la
        # cara (carga), da el paso y corta en diagonal hacia abajo en un solo arco con el filo delante (la estela barre lo
        # que recorre la punta), aguanta abajo y el corte se abre en el rival; sacude la sangre y envaina
        if f == "ap": destello(c, cad[0] + 4, cad[1] - 2, 1, 200)
        if f == "a0": destello(c, c.ojo[0] - 1, c.ojo[1], 3)
        if f == "a0b":
            a = P["ka"]; destello(c, md[0] + math.cos(a) * 21, md[1] + math.sin(a) * 21, 3, 240); humo_nariz(c, fase)
        if f == "a1a":
            estela(c, md, -1.95, -0.9, 16, 24, 200)
            for k in range(4): EF.velocidad(c, (cad[0] - 10, cad[1] - 12 + k * 4), math.pi, 9 - k % 2 * 3, 1, col=RIO[1] if k % 2 else ACERO[1])
        if f == "a1": estela(c, md, -1.3, -0.05, 15, 24, 245); EF.chispas(c, (md[0] + 22, md[1] - 4), 5, 4, semilla=3, cols=ACERO)
        if f == "a1b":
            estela(c, md, -0.6, 0.6, 15, 24, 220)
            for k in range(6): EF.fx(c, P["pd"][0] - 2 + k * 2, SU - 2 - (k % 2), (200, 190, 170), 190 - k * 25)   # el polvo del paso
        if f == "a1z":
            estela(c, md, 0.0, 0.62, 19, 24, 90)
            corte(c, md, False)                                       # la raya del corte en el rival, aún cerrada
        if f == "a2":
            cx_, cy_ = corte(c, md, True)
            EF.impacto(c, cx_, cy_, 6, cols=RIO)
            for k in range(12):                                       # la sangre salta hacia delante y abajo, con el tajo
                a = -0.9 + k * 0.22; d = 5 + k % 3 * 3; EF.fx(c, cx_ + math.cos(a) * d, cy_ + math.sin(a) * d, RIO[k % 2], 230)
        if f == "a3a": TH.motas(c, (61, 34), 5, 6, cols=RIO, semilla=4, sube=6)
        if f == "a3":
            estela(c, md, 0.3, 0.8, 19, 23, 150)
            for k in range(6): EF.fx(c, md[0] + 10 + k * 2, md[1] + 12 - k * 2 + (k % 2), RIO[1], 230 - k * 25)     # la sangre que sacude
        if f in ("a4", "h1f", "h2i"): destello(c, cad[0] + 4, cad[1] - 1, 3, 240)
        # Postura del río
        if f == "h1a": destello(c, md[0] + 6, md[1] - 14, 2, 200)
        if f == "h1b": rio(c, cad[0], 14, 4, 200, fase, 2)
        if f == "h1c": rio(c, cad[0], 22, 14, 230, fase, 3); TH.aro(c, cad[0], SU - 1, 24, 5, cols=RIO, alfa=180)
        if f == "h1d": rio(c, cad[0], 25, 10, 150, fase, 2); TH.motas(c, (cad[0], SU - 10), 8, 22, cols=RIO, semilla=7, sube=6)
        if f == "h1g": rio(c, cad[0], 26, 5, 90, fase, 1); EF.velocidad(c, (md[0] + 3, md[1] + 10), 1.2, 5, 1, col=RIO[1])
        # el duelo
        cx, cy = c.cabeza
        if f == "h2p": destello(c, c.ojo[0] - 1, c.ojo[1], 2, 220)
        if f == "h2a":
            destello(c, c.ojo[0] - 1, c.ojo[1], 4)
            for k in range(6): EF.fx(c, cad[0] - 10 + k * 4, SU - 2 - (k % 2), (200, 190, 170), 180)                 # el viento levanta polvo
        if f == "h2b":
            for k in range(14):                                       # la espiral cian que sube de los pies
                a = k / 14 * math.tau * 1.5 + fase; r = 10 - k * 0.4
                EF.fx(c, cad[0] + math.cos(a) * r, SU - 2 - k * 1.8 + math.sin(a) * 2, CIAN[k % 2], 220)
            dragon_sobre(c, cx, cy, fase, 120, forma=0.35)
        if f == "h2q": dragon_sobre(c, cx, cy, fase, 170, forma=0.75)
        if f == "h2c":
            boca_d = dragon_sobre(c, cx, cy, fase, 220)
            EF.ondas(c, boca_d, (4, 8, 12), 0.7, cols=CIAN, ang=0.15)
            for k in range(12): a = k / 12 * math.tau; EF.fx(c, 60 + math.cos(a) * 4, 34 + math.sin(a) * 4, ORO[1], 240)   # la marca del duelo
            destello(c, 60, 34, 3)
        if f in ("h2d", "h2e", "h2g", "h2h"):
            dragon_sobre(c, cx, cy, fase, 190)
            for k in range(8): a = k / 8 * math.tau + fase * 0.3; EF.fx(c, 60 + math.cos(a) * 4, 34 + math.sin(a) * 4, ORO[1], 150)
            TH.motas(c, (cx, cy - 10), 3, 14, cols=CIAN, semilla=fase + 20, sube=6)
        if f == "h2f":
            for k in range(16):
                a = k * 2.3; EF.fx(c, cx - 4 + math.cos(a) * (6 + k), cy - 10 + math.sin(a) * 8, CIAN[k % 3], 220 - k * 10)
            EF.humo(c, (cx - 2, cy - 14), 5, semilla=9, cols=CIAN, fuerza=110)

    def pose(cue, cad, rt, pt, rd, pd, mt, md, **k):
        P = dict(cue=cue, cad=cad, rt=rt, pt=pt, rd=rd, pd=pd, mt=mt, md=md)
        P.update(k)
        if "dos" in P:                                # a dos manos: la mano lejana agarra el puño «dos» px más atrás
            a = P["ka"]; P["mt"] = (md[0] - math.cos(a) * P["dos"], md[1] - math.sin(a) * P["dos"])
        return P
    G = ((23, 49), (21, 56), (35, 49), (37, 56))                     # la guardia de iai: piernas abiertas y flexionadas
    POSES = {
        "idle": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=0, lag=0, cab=(0, -1)),
        "i2": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=1, lag=-1, lcola=1, cab=(0, -1)),
        "i3": pose((29, 28), (29, 40), *G, (32, 41), (36, 38), fase=2, lag=-2, lcola=2, koi=True, cab=(0, -1)),
        "i4": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=3, lag=-1, cab=(0, -1)),
        "i5": pose((29, 29), (29, 40), *G, (32, 41), (35, 39), fase=4, lag=0, parpadeo=True),
        "i6": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=5, lag=1, lcola=-4, cab=(1, -1)),
        "i7": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=0, lag=1, lcola=3, cab=(0, -1)),
        "i8": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=1, lag=0, lcola=0, cab=(0, -1)),
        # el paso chulo de cuatro tiempos por pie: la mano en la vaina, el otro brazo suelto con el codo atrás
        "w1": pose((30, 28), (29, 40), (24, 49), (21, 56), (34, 48), (37, 56), (32, 41), (26, 41), colgando=True, fase=0, lag=-3, cab=(0, -1)),
        "w1b": pose((30, 29), (29, 41), (24, 50), (22, 56), (33, 49), (35, 56), (32, 42), (27, 42), colgando=True, fase=1, lag=-2, lcola=2),
        "w1c": pose((30, 27), (29, 39), (28, 47), (29, 53), (31, 48), (30, 56), (32, 40), (29, 40), colgando=True, fase=2, lag=-4, cab=(0, -1)),
        "w1d": pose((30, 27), (30, 39), (32, 47), (34, 53), (28, 48), (27, 56), (33, 40), (31, 40), colgando=True, fase=3, lag=-3, lcola=-2, cab=(0, -1)),
        "w2": pose((30, 28), (29, 40), (34, 48), (37, 56), (24, 49), (21, 56), (32, 41), (32, 41), colgando=True, fase=4, lag=-3, cab=(0, -1)),
        "w2b": pose((30, 29), (29, 41), (33, 49), (35, 56), (24, 50), (22, 56), (32, 42), (31, 42), colgando=True, fase=5, lag=-2, lcola=2),
        "w2c": pose((30, 27), (29, 39), (31, 48), (30, 56), (28, 47), (29, 53), (32, 40), (28, 40), colgando=True, fase=0, lag=-4, cab=(0, -1)),
        "w2d": pose((30, 27), (30, 39), (28, 48), (27, 56), (32, 47), (34, 53), (33, 40), (27, 40), colgando=True, fase=1, lag=-3, lcola=-2, cab=(0, -1)),
        # el iai: de lado, se agazapa con la mano en el puño y el pulgar en la tsuba; más abajo, inclinado; el destello: ya
        # está delante, a fondo, la hoja tendida al frente a la altura del hombro; el tajo sigue arriba (de espaldas); zanshin
        # con la hoja baja y media sonrisa; sacude la sangre; vuelve, mete la hoja en la vaina (de 3/4) y clic
        "ap": pose((29, 30), (29, 42), (23, 50), (20, 56), (35, 50), (38, 56), (33, 43), (36, 41), koi=True, fase=1, lag=1, lcola=2),
        "a0": pose((30, 31), (29, 42), (22, 50), (19, 56), (36, 50), (39, 56), (33, 43), (41, 31), katana="mano", ka=-1.2,
                   fase=2, lag=1, lcola=3),
        "a0b": pose((31, 28), (30, 41), (25, 49), (21, 56), (36, 49), (40, 56), None, (45, 25), giro="lado", katana="mano", ka=-1.65, dos=4,
                    fase=3, lag=2, lcola=4, cab=(0, -1)),
        "a1a": pose((36, 30), (34, 41), (28, 49), (23, 56), (42, 49), (46, 56), None, (51.5, 28.6), giro="lado", katana="mano", ka=-0.9, dos=3,
                    fase=4, lag=-6, lcola=-6),
        "a1": pose((39, 31), (36, 42), (30, 49), (24, 56), (45, 49), (49, 56), None, (55, 37), giro="lado", katana="mano", ka=-0.05, dos=2.5,
                   fase=5, lag=-8, lcola=-7),
        "a1b": pose((40, 32), (37, 43), (31, 50), (24, 56), (46, 50), (50, 56), None, (53.2, 43.7), giro="lado", katana="mano", ka=0.6, dos=2.5,
                    fase=0, lag=-5, lcola=-4),
        "a1z": pose((40, 32), (37, 43), (31, 50), (24, 56), (46, 50), (50, 56), None, (53.2, 43.7), giro="lado", katana="mano", ka=0.62, dos=2.5,
                    fase=1, lag=-1, lcola=-1),
        "a2": pose((40, 32), (37, 43), (31, 50), (24, 56), (46, 50), (50, 56), None, (53.2, 43.7), giro="lado", katana="mano", ka=0.62, dos=2.5,
                   fase=2, lag=2, lcola=3),
        "a3a": pose((40, 31), (37, 42), (31, 49), (24, 56), (45, 49), (49, 56), (35, 44), (55.8, 36.4), giro="lado", katana="mano", ka=0.25,
                    fase=3, lag=2, lcola=2),
        "a3": pose((39, 31), (36, 42), (30, 49), (25, 56), (43, 49), (46, 56), (34, 44), (51, 43), giro="lado", katana="mano", ka=0.8, fase=3, lag=2, lcola=2),
        "a3b": pose((34, 29), (33, 41), (27, 49), (25, 56), (39, 49), (41, 56), (36, 42), (41, 41), katana="mano", ka=1.5, fase=4, lag=1, risa=True),
        "a4a": pose((33, 29), (32, 41), (26, 49), (24, 56), (38, 49), (40, 56), (35, 42), (39, 40), katana="mano", ka=math.radians(175), ktras=True, fase=2, lag=1, risa=True),
        "a4": pose((31, 28), (30, 40), (24, 49), (22, 56), (36, 49), (38, 56), (33, 41), (36, 38), fase=3, lag=1, risa=True, cab=(0, -1)),
        # Postura del río: desenvaina despacio hacia arriba, guarda alta a dos manos, baja el cuerpo abriendo las piernas
        # mientras el río sube y se calma; sacude la hoja, la mete en la vaina y clic
        "h1p": pose((29, 28), (29, 40), *G, (32, 41), (37, 33), katana="mano", ka=-1.0, fase=1),
        "h1a": pose((29, 27), (29, 40), *G, (37, 39), (37, 36), katana="mano", ka=-1.2, fase=2, cab=(0, -1)),
        "h1b": pose((29, 30), (29, 42), (22, 50), (19, 56), (36, 50), (39, 56), (37, 41), (37, 38), katana="mano", ka=-1.2, fase=3, lag=-1),
        "h1c": pose((29, 30), (29, 42), (22, 50), (19, 56), (36, 50), (39, 56), (37, 41), (37, 38), katana="mano", ka=-1.2, fase=4, lag=-3, lcola=-3),
        "h1d": pose((29, 30), (29, 42), (22, 50), (19, 56), (36, 50), (39, 56), (37, 41), (37, 38), katana="mano", ka=-1.2, fase=5, lag=-1),
        "h1g": pose((29, 29), (29, 41), *G, (32, 41), (40, 39), katana="mano", ka=1.2, fase=0, lag=1),
        "h1e": pose((29, 28), (29, 40), *G, (32, 41), (36, 39), katana="mano", ka=math.radians(175), ktras=True, fase=1, lag=0),
        "h1f": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=2, lag=0, risa=True, cab=(0, -1)),
        # el duelo: desenvaina (de lado) y señala al rival con la hoja tendida, el ojo arde, el dragón cian sale de los pies
        # y se enrosca sobre él, ruge; él queda en guardia a dos manos con el dragón encima (bucle) y al final envaina
        "h2p": pose((30, 28), (29, 40), (23, 49), (21, 56), (36, 49), (38, 56), (32, 41), (42, 30), giro="lado", katana="mano", ka=-0.6, fase=1),
        "h2a": pose((30, 28), (29, 40), (23, 49), (21, 56), (36, 49), (38, 56), (32, 41), (45, 31), giro="lado", katana="mano", ka=-0.04, fase=2, lag=-4, risa=True),
        "h2b": pose((30, 28), (29, 40), (23, 49), (21, 56), (36, 49), (38, 56), (32, 41), (45, 31), giro="lado", katana="mano", ka=-0.04, fase=3, lag=-5, lcola=-3),
        "h2q": pose((30, 28), (29, 40), (23, 49), (21, 56), (36, 49), (38, 56), (32, 41), (45, 31), giro="lado", katana="mano", ka=-0.04, fase=4, lag=-6, lcola=-4),
        "h2c": pose((30, 28), (29, 40), (23, 49), (21, 56), (36, 49), (38, 56), (32, 41), (45, 31), giro="lado", katana="mano", ka=-0.04, fase=5, lag=-7, lcola=-5),
        "h2d": pose((30, 29), (29, 41), (23, 50), (21, 56), (36, 50), (38, 56), (36.4, 39.4), (39, 38), giro="lado", katana="mano", ka=-0.5, fase=0, lag=-3),
        "h2e": pose((30, 29), (29, 41), (23, 50), (21, 56), (36, 50), (38, 56), (36.4, 39.4), (39, 38), giro="lado", katana="mano", ka=-0.5, fase=1, lag=-2, lcola=1),
        "h2g": pose((30, 30), (29, 41), (23, 50), (21, 56), (36, 50), (38, 56), (36.4, 40.4), (39, 39), giro="lado", katana="mano", ka=-0.5, fase=2, lag=-3, lcola=2),
        "h2h": pose((30, 29), (29, 41), (23, 50), (21, 56), (36, 50), (38, 56), (36.4, 39.4), (39, 38), giro="lado", katana="mano", ka=-0.5, fase=3, lag=-2, lcola=0),
        "h2f": pose((29, 28), (29, 40), *G, (32, 41), (36, 39), katana="mano", ka=math.radians(175), ktras=True, fase=4, lag=0),
        "h2i": pose((29, 28), (29, 40), *G, (32, 41), (35, 38), fase=5, lag=0, risa=True, cab=(0, -1)),
    }
    for b in ("a0b", "a1a", "a1", "a1b", "a1z", "a2"):
        POSES["d" + b] = dict(POSES[b], duelo=True, base=b)
    POSES["da3"] = dict(pose((35, 30), (33, 41), (27, 49), (22, 56), (41, 49), (44, 56), None, (47, 40), giro="lado", katana="mano", ka=0.05, dos=2.5,
                             fase=3, lag=1, lcola=2), duelo=True, base="a3")
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "genichiro"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
