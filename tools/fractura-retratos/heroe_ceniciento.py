"""El Ceniciento en el tablero, dibujado a mano (27-dic-2026), con las reglas que el usuario fue corrigiendo en Adam
(memoria feedback_heroes_tablero_animacion): piezas píxel a píxel desde el retrato, poses heroicas, el hombro en medio del
tronco y el codo medido, un solo arco en el golpe con giro de tronco, la estela por detrás de la figura y vuelta al reposo.

Del retrato: el yelmo de cubo alto con la visera de barrotes y la corona de fuego, el cuerpo de bloques de ceniza con
brasas en las juntas, el manto de ceniza que no deja de caer y las manos que arden. Es espadachín: la espada a una mano,
de hoja negra de carbón con el filo de brasa; la otra mano, libre, en llamas. Su golpe es un tajo de arriba abajo en
diagonal (distinto del tajo horizontal de Adam).

Se llama desde tablero_heroes.ceniciento(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

YELMO = [                      # el cubo ancho del retrato: la visera de cinco barrotes por delante (a la derecha)
    ".{{{{}}}}==.",
    "{â{{{}}}}===",
    "{{{{{}}}}}==",
    "{{{333333333",
    "{â{3}3}3}3}3",
    "{{{3}3}3}3}3",
    "{{{3}3}3}3}3",
    "{â{3}3}3}3}3",
    "{{{333333333",
    "{{{{{}}}}}==",
    ".={{}}}}===.",
    "..===üüüü...",
]
SILUETA_TORSO = [              # columna 7: el eje; ancho de hombros, se rellena de bloques de ceniza
    ".....######.....",
    "....########....",
    "..############..",
    ".##############.",
    "################",
    "################",
    ".##############.",
    ".#############..",
    "..############..",
    "..###########...",
    "..###########...",
    "...#########....",
]
FALDA = [                      # el faldón de placas quemadas, por encima de los muslos
    "..{{}}}}===...",
    ".{{{}}}}====..",
    ".{{=}}}=}==..",
    "..==.=}=.==...",
]
HOMBRERA = [                   # un bloque grande de ceniza con la junta encendida (centro: columna 5, fila 3)
    "...{{{}}}...",
    ".â{{{{}}}}=.",
    "{â{{{{}}}}==",
    "=====í======",
    "{{{{}}}}}}==",
    "{{{}}}}}}==.",
    ".=====í===..",
    "..{{}}}}=...",
]
MUSLO = ["{{}}}=", "{{}}}=", "=í====", "{{}}}=", "{{}}}=", "{{}}}=", "==í===", "{{}}}="]
GREBA = [".{}}=", ".{}}=", ".=í=.", ".{}}=", ".{}}=", ".{}}=", ".{}==", ".==í.", ".{}}=", "..}=."]
RODILLA = [".{{}=.", "{â{}}=", "{{}}=ü", ".===ü."]
ESCARPE = ["{{}}}=..", "{{{}}}}=", "========"]
PUNO = [".}}=", "{â}=", "{}}=", ".==."]
CAPA = [                       # el manto de ceniza, raído por abajo
    ".....}}=",
    "....}}}=",
    "....}}==",
    "...}}}==",
    "...}}=}=",
    "..}}}=}=",
    "..}}=}==",
    "..}}=}==",
    ".}}}=}==",
    ".}}=}}==",
    ".}}=}===",
    ".}}=}==.",
    "}}}=}==.",
    "}}=}}==.",
    "}}=}.==.",
    "}=}..=..",
    "}=....=.",
    "=.......",
]
OSCURO = {"â": "{", "{": "}", "}": "=", "=": "ü", "í": "á"}

SECUENCIAS = {
    "reposo": [("idle", 240), ("i2", 190), ("i3", 230), ("i4", 190), ("i5", 220), ("i6", 190)],
    "paso": [("w1", 150), ("w1d", 120), ("w1b", 130), ("w2", 150), ("w2d", 120), ("w2b", 130)],
    "ataque": [("idle", 220), ("ap1", 140), ("ap", 140), ("a0p", 120), ("a0", 190), ("a1a", 60), ("a1", 60), ("a2", 190),
               ("a3", 150), ("a4", 130), ("a5", 150)],
    "volved": [("idle", 200), ("h1p", 200), ("h1a", 200), ("h1b", 240), ("h1c", 200), ("h1d", 380), ("h1e", 220), ("h1f", 180)],
    "marea de ceniza": [("idle", 200), ("h2p0", 120), ("h2p", 120), ("h2a", 260), ("h2b", 100), ("h2c", 240), ("h2d", 240),
                        ("h2e", 280), ("h2r", 150), ("h2r2", 200)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "w1b", "w1d", "w2b", "w2d", "ap1", "ap", "a0p", "a1a", "a3", "a4", "a5", "h1p", "h1d", "h1e", "h1f", "h2p0", "h2p", "h2d", "h2e", "h2r", "h2r2"]

TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({"â": (152, 134, 112), "3": (14, 12, 18), "é": (255, 204, 96), "á": (240, 136, 52), "í": (184, 72, 30)})
    FUEGO = ((255, 236, 170), (255, 180, 70), (214, 90, 34))
    VERDE = ((210, 255, 190), (120, 230, 120), (50, 150, 80))
    CENIZA = ((176, 164, 150), (130, 120, 110), (92, 84, 78))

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

    def torso_bloques(giro):
        """el torso: la silueta rellena de bloques de ceniza (hileras de dos píxeles y una junta oscura, bloques de 5 a
        tresbolillo con su luz arriba a la izquierda y alguna junta encendida); de frente es un poco más ancho"""
        sil = SILUETA_TORSO if giro != "frente" else ["." + f + "." for f in SILUETA_TORSO]
        filas = []
        for j, f in enumerate(sil):
            r = ""; ancho = len(f)
            for i, ch in enumerate(f):
                if ch != "#": r += "."; continue
                fila_b = j % 3; desp = 0 if (j // 3) % 2 == 0 else 2
                if fila_b == 2: r += "í" if (i + j) % 9 == 4 else "="; continue          # la junta horizontal
                if (i + desp) % 5 == 0: r += "="; continue                               # la junta vertical
                izq = i < ancho * 0.5
                if fila_b == 0: r += "â" if izq else "{"                               # la cara de arriba, con luz
                else: r += "{" if izq else "}"
            filas.append(r)
        return filas

    def pierna(c, cad, rod, pie, pieza, oscura):
        mp = OSCURO if oscura else None
        cizalla(c, MUSLO, 3, cad, rod, pieza, mp)
        cizalla(c, GREBA, 2, (rod[0], rod[1] + 1), pie, pieza, mp)
        rejilla(c, RODILLA, round(rod[0]) - 3, round(rod[1]) - 1, pieza, mp)
        rejilla(c, ESCARPE, round(pie[0]) - 2, round(pie[1]), pieza, mp)

    def brazo(c, hombro, mano, pieza, oscura):
        cl, cm, cs = ("{", "}", "=") if oscura else ("â", "{", "}")       # más luz que el torso, para que el brazo se lea sobre él
        codo = TH._ik(hombro, mano, 8, 8, lambda x, y: y)[0]          # el codo, siempre hacia abajo
        TH.miembro(c, hombro, codo, 5, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 5, cm, cs, pieza, cl)
        c.pon(codo[0], codo[1], "í", pieza)                              # la brasa en la junta del codo

    def llamas_en(c, x, y, alto, fase, pieza, cols=FUEGO, ancho=3, incl=0):
        """unas llamas de píxel (no efecto): lenguas que suben desde (x, y), cambian con la fase"""
        rnd = random.Random(int(x * 31 + y * 17 + fase * 7))
        for i in range(-ancho // 2, ancho // 2 + 1):
            h = max(1, alto - abs(i) - rnd.randint(0, 2))
            for k in range(h):
                col = cols[0] if k < h * 0.35 and abs(i) <= 1 else (cols[1] if k < h * 0.7 else cols[2])
                lado = round(incl * k / max(1, h - 1) * 1.5)                 # la inercia: la punta se va hacia atrás o adelante
                c.pon(x + i + lado + (1 if (k + fase) % 4 == 3 and k > 1 else 0), y - k, col, pieza)

    def espada(c, P, f):
        """la espada de ceniza. La empuñadura tiene que leerse (si no, la hoja parece salir del puño): el mango de cuero asoma
        por los dos lados del puño, la cruz ancha de hierro quemado va separada del puño con las puntas encendidas y el
        pomo de brasa al otro lado. La hoja: carbón en dos tonos y un solo filo de brasa que se aviva en la punta"""
        a, m, L = P["sa"], P["md"], P["largo"]; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in range(5, L):
            x, y = m[0] + ux * k, m[1] + uy * k
            c.pon(x + vx, y + vy, "ü", "arma"); c.pon(x, y, "=" if k % 6 != 4 else "í", "arma")
            c.pon(x - vx, y - vy, "á" if k < L - 3 else "é", "arma")
        c.pon(m[0] + ux * L, m[1] + uy * L, "é", "arma")
        for t in range(-4, 5):                                           # la cruz, a tres píxeles del centro del puño
            col = "á" if abs(t) == 4 else ("{" if t < 0 else "=")
            c.pon(m[0] + ux * 3 + vx * t, m[1] + uy * 3 + vy * t, col, "arma")
            if abs(t) < 4: c.pon(m[0] + ux * 4 + vx * t, m[1] + uy * 4 + vy * t, "ü", "arma")
        for k in (2, -2, -3): c.pon(m[0] + ux * k, m[1] + uy * k, "8", "arma")          # el mango, por los dos lados del puño
        for (k, t) in ((-4, 0), (-4, 1), (-4, -1), (-5, 0)): c.pon(m[0] + ux * k + vx * t, m[1] + uy * k + vy * t, "á" if (k, t) == (-4, 0) else "=", "arma")   # el pomo
        P["tip"] = (m[0] + ux * L, m[1] + uy * L)

    INCL = [0]
    def puno(c, m, pieza, fase, grande=0, lejos_de=None):
        rejilla(c, PUNO, round(m[0]) - 2, round(m[1]) - 2, pieza)
        dx = 0
        if lejos_de is not None:                                         # el puño de la espada: el fuego, hacia el pomo
            dx = -2 if math.cos(lejos_de) > 0.3 else (2 if math.cos(lejos_de) < -0.3 else 0)
        llamas_en(c, round(m[0]) + dx, round(m[1]) - 2, (4 if lejos_de is None else 3) + grande + fase % 2, fase, "llamas_" + pieza, ancho=3 + grande, incl=INCL[0])

    ESTELA = ((255, 220, 150), (240, 140, 60))
    BARRIDO = {"a1a": ("a0", None, 160), "a1": ("a1a", None, 190), "a2": ("a1", None, 120), "a3": ("a2", None, 70)}
    def estela_barrida(c, f):
        """el área que barre la hoja desde el fotograma anterior, en fuego, por detrás de la figura"""
        if f not in BARRIDO: return
        ant, _, alfa = BARRIDO[f]; A, B = POSES[ant], POSES[f]
        a0, a1 = A["sa"], B["sa"]
        while a1 - a0 > math.pi: a0 += 2 * math.pi
        while a0 - a1 > math.pi: a1 += 2 * math.pi
        h0, h1, L = A["md"], B["md"], B["largo"]
        n = int(abs(a1 - a0) * L * 1.6 + math.dist(h0, h1) * 2) + 12
        for i in range(n):
            t = i / n; a = a0 + (a1 - a0) * t; h = (h0[0] + (h1[0] - h0[0]) * t, h0[1] + (h1[1] - h0[1]) * t)
            for k in range(int(L * 0.35), L):
                c.tras.append((round(h[0] + math.cos(a) * k), round(h[1] + math.sin(a) * k), ESTELA[0] if k > L * 0.7 else ESTELA[1], int(alfa * (0.1 + 0.9 * t))))

    def ceniza_cae(c, P, fase):
        """el manto de ceniza no deja de caer: motas grises que bajan alrededor de los hombros"""
        rnd = random.Random(5)
        for k in range(7):
            x = P["cue"][0] - 9 + rnd.randint(0, 16); y0 = P["cue"][1] - 4 + rnd.randint(0, 10)
            EF.fx(c, x + (fase % 2), y0 + (fase * 3 + k * 5) % 14, CENIZA[k % 3], 150)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (255, 150, 60), TH.EQ); c.fuerte = ("brazo", "mano", "arma", "pierna_d", "hombrera"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("arma", "brazo_d", "mano_d"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad, giro, fase = P["cue"], P["cad"], P.get("giro", "lado"), P["fase"]; INCL[0] = P.get("incl", 0)
        dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        cizalla(c, CAPA, 6, (cue[0] - 2, cue[1] + 2), (cue[0] - 4 - P["vuelo"], SU - 2), "capa")
        estela_barrida(c, f)
        rejilla(c, HOMBRERA, ht[0] - 6, ht[1] - 3, "hombrera_t", None if giro == "frente" else OSCURO)
        pierna(c, (cad[0] - 2, cad[1]), P["rt"], P["pt"], "pierna_t", True)
        brazo(c, ht, P["mt"], "brazo_t", True); puno(c, P["mt"], "mano_t", fase, P.get("fuego_t", 0))
        if P.get("detras"): espada(c, P, f)
        cizalla(c, torso_bloques(giro), 7 if giro != "frente" else 8, cue, (cad[0], cad[1] - 1), "torso")
        if giro == "espalda": cizalla(c, CAPA[:9], 6, (cue[0] - 1, cue[1]), (cue[0] - 3, cue[1] + 9), "manto")
        pierna(c, (cad[0] + 2, cad[1]), P["rd"], P["pd"], "pierna_d", False)
        rejilla(c, FALDA, round(cad[0]) - 6, round(cad[1]) - 1, "faldon")
        def brazo_delante():
            brazo(c, hd, P["md"], "brazo_d", False)
            rejilla(c, HOMBRERA, hd[0] - 5, hd[1] - 3, "hombrera_d")
            puno(c, P["md"], "mano_d", fase + 2, lejos_de=P["sa"])
        if P.get("bajo_cabeza"): brazo_delante()
        hx, hy = round(cue[0]) - 5, round(cue[1]) - 12
        if P.get("tras_yelmo"): espada(c, P, f)
        rejilla(c, YELMO, hx, hy, "cabeza")
        for i in range(1, 12, 2):                                        # la corona: las puntas suben y bajan 1 px y se inclinan
            llamas_en(c, hx + i, hy - 1, 4 + (i % 4 == 1) * 2 + ((i // 2 + fase) % 2), fase + i, "llamas_pelo", ancho=1, incl=P.get("incl", 0))
        if not P.get("detras") and not P.get("tras_yelmo") and not P.get("encima"): espada(c, P, f)
        if not P.get("bajo_cabeza"): brazo_delante()
        if P.get("encima"): espada(c, P, f)
        # revisor: ni el brazo de delante ni la espada pueden quedar por detrás (ni por delante) de la cabeza
        cab = {q for q, v in c.px.items() if v[1] in ("cabeza", "llamas_pelo")}
        y0 = min(y for _, y in cab); x0 = min(x for x, _ in cab); x1 = max(x for x, _ in cab); y1 = max(y for _, y in cab)
        zona = {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}
        pisa = [q for q in getattr(c, "trazo", ()) if q in zona]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        efectos(c, P, f); ceniza_cae(c, P, fase)
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:                                   # la estela, solo donde no hay figura
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue                                        # la estela maciza: sin transparencias ni ruido
            if al > hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    POLVO = TH.POLVO
    def efectos(c, P, f):
        tip, cad, md, mt = P.get("tip", P["md"]), P["cad"], P["md"], P["mt"]
        if f == "a2":                                                    # el contacto: estalla en fuego en la punta
            EF.impacto(c, tip[0], tip[1], 5, cols=FUEGO); EF.llamas(c, (tip[0], tip[1] + 2), -math.pi / 2, 6, semilla=3, cols=FUEGO)
            EF.chispas(c, tip, 5, 4, semilla=4, cols=FUEGO)
        if f == "a3":
            EF.humo(c, (tip[0] - 1, tip[1] - 3), 2.6, semilla=5, cols=CENIZA, fuerza=170); EF.chispas(c, (tip[0] + 1, tip[1] - 4), 3, 4, semilla=6, cols=FUEGO)
        if P.get("arrastra"):
            for k, (dx, dy) in enumerate(((-2, -1), (-4, -2), (-6, -1))): EF.fx(c, tip[0] + dx, tip[1] + dy - (P["fase"] + k) % 2, FUEGO[k % 3], 220 - k * 50)
        if P.get("posa"):                                             # la punta vuelve a apoyarse: un poco de ceniza
            for (dx, s_) in ((-2, 31), (2, 32)): EF.humo(c, (tip[0] + dx, SU - 1), 1.5, semilla=s_, cols=CENIZA, fuerza=130)
        # Volved: clava la espada y se apoya en ella; se vuelve de frente y alza la mano libre con fuego verde; la sube a lo
        # alto (el suelo se agrieta); cierra el puño y tira hacia arriba (asoman las manos de hueso); con el brazo en alto,
        # los muertos salen ardiendo en verde; baja la mano y arranca la espada del suelo
        if f == "h1p":
            for (dx, s_) in ((-2, 40), (2, 41)): EF.humo(c, (tip[0] + dx, SU - 1), 1.5, semilla=s_, cols=CENIZA, fuerza=130)
        if f in ("h1a", "h1b", "h1c", "h1d"):
            EF.llamas(c, (mt[0], mt[1] - 3), -math.pi / 2, {"h1a": 3, "h1b": 7, "h1c": 6, "h1d": 9}[f], semilla={"h1a": 7, "h1b": 11, "h1c": 13, "h1d": 17}[f], cols=VERDE)
            if f in ("h1c", "h1d"): EF.llamas(c, (mt[0] + 1, mt[1] - 2), -math.pi / 2 + 0.4, 4, semilla=19 + (f == "h1d"), cols=VERDE)
        if f in ("h1b", "h1c", "h1d"):
            for k in range(5): EF.fx(c, 42 + k * 3, SU - 1 + (k % 2), (60, 52, 44), 220)       # el suelo se agrieta
            TH.aro(c, 49, SU, {"h1b": 7, "h1c": 10, "h1d": 13}[f], 2.5, cols=VERDE)
        if f in ("h1c", "h1d"):
            alto = 3 if f == "h1c" else 7
            for (x, s_) in ((44, 1), (50, 2), (55, 3)):
                for k in range(alto): c.pon(x, SU - 1 - k, "*" if k < alto - 1 else "+", "hueso")
                c.pon(x - 1, SU - alto, "*", "hueso"); c.pon(x + 1, SU - alto, "*", "hueso"); c.pon(x - 1, SU - alto - 1, "+", "hueso"); c.pon(x + 1, SU - alto - 1, "+", "hueso")
                EF.llamas(c, (x, SU - alto - 1), -math.pi / 2, 2 + (f == "h1d") * 3, semilla=s_ + 8, cols=VERDE)
        if f == "h1e":
            for k in range(4): EF.fx(c, mt[0] + k - 1, mt[1] - 4 - k * 2, VERDE[1], 170 - k * 35)
            TH.motas(c, (50, SU - 6), 6, 6, cols=VERDE, semilla=9, sube=6)
        # Marea de ceniza: clava la espada y una ola de ceniza rueda hacia delante
        if f == "h2b":
            EF.impacto(c, tip[0], tip[1] - 1, 4, cols=FUEGO)
            for (dx, s_) in ((-3, 9), (3, 10)): EF.humo(c, (tip[0] + dx, SU - 1), 2, semilla=s_, cols=CENIZA, fuerza=170)
        if f in ("h2c", "h2d", "h2e"):
            x0 = {"h2c": tip[0] + 3, "h2d": 44, "h2e": 52}[f]
            for k in range({"h2c": 6, "h2d": 8, "h2e": 7}[f]):
                base = {"h2c": 11, "h2d": 23, "h2e": 37}[f]; fade = {"h2c": 1.0, "h2d": 0.9, "h2e": 0.65}[f]
                EF.humo(c, (x0 + k * 3, SU - 2 - (k % 2) * 2 - (3 if k in (2, 3, 4) else 0)), 2.6 + (k in (2, 3, 4)), semilla=k + base, cols=CENIZA, fuerza=int((200 - k * 12) * fade))
            for k in range(4): EF.fx(c, x0 + 4 + k * 4, SU - 8 - (k % 2) * 3, FUEGO[1], 200)   # brasas en la ola

    def pose(cue, cad, rt, pt, rd, pd, mt, md, sa, **k):
        P = dict(cue=cue, cad=cad, rt=rt, pt=pt, rd=rd, pd=pd, mt=mt, md=md, sa=sa, vuelo=2, largo=22, fase=0)
        P.update(k); return P
    V = ((22, 48), (18, 57), (32, 48), (36, 57))                     # base ancha y plantada
    POSES = {
        # en reposo, como un rey muerto: el tronco erguido y la cabeza alta (no pierde la dignidad), los brazos sueltos que
        # cuelgan casi rectos y se mecen un poco, la espada pendiendo de la mano con la punta apoyada en el suelo, delante
        "idle": pose((27, 22), (27, 37), *V, (23, 40), (36, 39), 1.04, fase=0),
        "i2": pose((27, 21), (27, 37), *V, (23, 40), (36, 39), 1.05, fase=1, vuelo=3),
        "i3": pose((27, 21), (27, 37), *V, (24, 40), (37, 39), 1.03, fase=2, vuelo=3),
        "i4": pose((27, 22), (27, 37), *V, (24, 40), (37, 39), 1.02, fase=3, vuelo=2),
        "i5": pose((27, 22), (27, 37), *V, (23, 40), (36, 39), 1.04, fase=0, vuelo=2),
        "i6": pose((27, 22), (27, 37), *V, (22, 40), (36, 39), 1.05, fase=1),
        # el paso: pesado, los brazos se mecen sueltos y arrastra la punta de la espada por el suelo (suelta brasas)
        "w1": pose((28, 22), (27, 37), (22, 48), (19, 57), (32, 47), (35, 57), (21, 40), (33, 40), 1.02, fase=0, vuelo=3, arrastra=True, incl=-1),
        "w1d": pose((28, 23), (27, 38), (22, 49), (19, 57), (32, 48), (35, 57), (22, 41), (34, 41), 1.04, fase=1, vuelo=4, arrastra=True, incl=-1),
        "w1b": pose((28, 21), (27, 36), (26, 47), (24, 56), (29, 47), (29, 57), (23, 39), (35, 39), 1.08, fase=2, vuelo=3, arrastra=True, incl=-1),
        "w2": pose((28, 22), (27, 37), (31, 47), (34, 57), (23, 48), (20, 57), (25, 40), (32, 40), 1.06, fase=2, vuelo=3, arrastra=True, incl=-1),
        "w2d": pose((28, 23), (27, 38), (31, 48), (34, 57), (23, 49), (20, 57), (24, 41), (34, 41), 1.06, fase=3, vuelo=4, arrastra=True, incl=-1),
        "w2b": pose((28, 21), (27, 36), (27, 47), (27, 57), (30, 47), (31, 56), (23, 39), (35, 39), 1.08, fase=0, vuelo=3, arrastra=True, incl=-1),
        # el tajo de arriba abajo en diagonal: alza la espada atrás por encima del hombro (el pecho gira hacia nosotros),
        # la hoja pasa por delante en alto, baja tendida hacia delante (el tronco da la espalda), el contacto estalla en
        # fuego, la hoja sigue bajando y frena, vuelve a la guardia y la punta baja hasta el reposo sin voltearse
        "ap1": pose((27, 22), (27, 37), (22, 48), (18, 57), (32, 48), (36, 57), (23, 40), (28, 39), 1.75, largo=20, fase=0, vuelo=2, arrastra=True),
        "ap": pose((26, 22), (26, 37), (21, 48), (17, 57), (32, 48), (36, 57), (22, 40), (26, 39), 2.5, detras=True, fase=1, vuelo=2, giro="frente"),
        "a0p": pose((25, 23), (26, 38), (20, 48), (15, 57), (32, 48), (36, 57), (26, 34), (13, 24), 3.6, detras=True, bajo_cabeza=True, fase=2, vuelo=1, giro="frente"),
        "a0": pose((25, 23), (26, 38), (19, 48), (14, 57), (32, 48), (36, 57), (33, 35), (12, 27), -2.0, giro="frente", detras=True, fase=2, vuelo=1),
        "a1a": pose((29, 22), (28, 37), (20, 48), (15, 57), (35, 47), (38, 57), (23, 35), (40, 18), -0.95, fase=3, vuelo=3, incl=-1),
        "a1": pose((32, 24), (30, 39), (21, 49), (13, 57), (39, 47), (42, 57), (22, 35), (50, 33), 0.55, giro="espalda", fase=0, vuelo=5, incl=-1),
        "a2": pose((33, 25), (31, 40), (21, 50), (12, 57), (40, 48), (43, 57), (22, 36), (50, 36), 0.95, giro="espalda", fase=1, vuelo=6, fuego_t=1, incl=-1),
        "a3": pose((33, 25), (31, 40), (21, 50), (12, 57), (40, 48), (43, 57), (22, 36), (48, 39), 1.3, giro="espalda", fase=2, vuelo=6, incl=1),
        "a4": pose((29, 22), (28, 37), (21, 48), (17, 57), (34, 47), (37, 57), (23, 40), (37, 40), 1.1, fase=3, vuelo=6, incl=1),
        "a5": pose((28, 22), (27, 37), (22, 48), (18, 57), (33, 47), (36, 57), (23, 40), (34, 40), 1.06, fase=0, vuelo=3, posa=True),
        # Volved: la mano libre se alza por delante con fuego verde y del suelo salen manos de hueso
        "h1p": pose((27, 22), (27, 37), *V, (23, 39), (36, 36), math.pi / 2, largo=22, fase=0),
        "h1a": pose((27, 22), (27, 37), *V, (39, 31), (33, 37), math.pi / 2, largo=22, giro="frente", fase=1, fuego_t=1),
        "h1b": pose((27, 23), (27, 38), (22, 49), (18, 57), (32, 49), (36, 57), (39, 18), (33, 38), math.pi / 2, largo=22, giro="frente", fase=2, fuego_t=2, vuelo=3),
        "h1c": pose((26, 22), (27, 37), (21, 48), (17, 57), (32, 48), (36, 57), (39, 19), (33, 37), math.pi / 2, largo=22, giro="frente", fase=3, fuego_t=1, vuelo=4),
        "h1d": pose((27, 21), (27, 37), *V, (40, 13), (33, 37), math.pi / 2, largo=22, giro="frente", fase=0, fuego_t=2, vuelo=4),
        "h1e": pose((27, 22), (27, 37), *V, (33, 36), (36, 36), math.pi / 2, largo=22, fase=1, vuelo=3),
        "h1f": pose((27, 22), (27, 37), *V, (23, 40), (36, 38), 1.25, fase=2, vuelo=4),
        # Marea de ceniza: alza la espada con la punta abajo, la clava de golpe y la ola de ceniza rueda hacia delante
        # (de la guardia a la punta abajo y vuelta: la hoja rota pasando por delante, nunca se voltea de golpe)
        "h2p0": pose((27, 22), (27, 37), *V, (23, 39), (33, 38), 1.22, largo=21, fase=3),
        "h2p": pose((27, 22), (27, 37), *V, (24, 38), (35, 35), 1.35, largo=21, fase=0),
        "h2r": pose((28, 22), (27, 37), *V, (23, 39), (38, 39), 1.1, largo=21, fase=1, vuelo=3),
        "h2r2": pose((27, 22), (27, 37), *V, (23, 40), (36, 39), 1.04, fase=2, vuelo=4, posa=True),
        "h2a": pose((27, 21), (27, 37), (21, 48), (17, 57), (32, 48), (36, 57), (40, 17), (40, 20), math.pi / 2, largo=21, fase=1),
        "h2b": pose((28, 25), (28, 40), (21, 50), (17, 57), (34, 50), (37, 57), (39, 33), (39, 36), math.pi / 2, largo=21, fase=2, vuelo=4),
        "h2c": pose((29, 24), (28, 39), (22, 49), (18, 57), (33, 49), (36, 57), (40, 32), (40, 35), math.pi / 2, largo=21, fase=3, vuelo=4),
        "h2d": pose((32, 24), (30, 39), (21, 49), (13, 57), (39, 47), (42, 57), (22, 36), (48, 36), 0.55, largo=21, giro="espalda", fase=0, vuelo=6, incl=-1),
        "h2e": pose((30, 23), (29, 38), (21, 48), (15, 57), (36, 47), (40, 57), (24, 35), (44, 38), 0.95, largo=21, fase=1, vuelo=5, incl=1),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "ceniciento"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
