"""Doña Ottavia Umbral en el tablero, dibujada a mano (27-dic-2026), con las reglas de la memoria
feedback_heroes_tablero_animacion (las que el usuario fue corrigiendo en Adam y el Ceniciento).

Del retrato: sombrero negro de ala ancha con la cinta rosa y una carta metida, el mechón sobre un ojo (el otro brilla rosa),
la melena oscura, el lazo rosa, la blusa clara, el abrigo morado casi negro, abierto y los guantes negros. El usuario quiso que lleve
una Thompson de cargador de tambor y que ataque a distancia: la mano de atrás en la empuñadura de pistola, la de delante
en la empuñadura delantera; el ataque es una ráfaga desde la cadera (fogonazos alternos, trazadoras, casquillos y el
retroceso en el cuerpo). Habilidades: Una oferta (lanza una bolsa de oro) y La noche es nuestra (el velo de sombra).

Se llama desde tablero_heroes.ottavio(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

CABEZA = [                     # el cuello en la columna 7 de la última fila; mira a la derecha
    "....@@@@@@.....",
    "...@##~@@@@....",
    "...@#~~#@@@....",
    "...öööööööö....",
    "@@@@@@@@@@@@@..",
    ".@@@@@@@@@@@@@@",
    "..\\//00000ª....",
    "..//\\0/0o0ª9...",
    "..///0/00009...",
    "..////00000....",
    "..\\///0009.....",
    "...///.99......",
    "...//..........",
]
MELENA = [".//\\.", "///\\.", "//\\/.", "/\\//.", "//\\/.", ".//\\.", "..//."]
TORSO = [                      # columna 6: el eje. Blusa clara con el lazo rosa, el abrigo morado casi negro, abierto a los lados
    "....^~~^....",
    "...ŋ~öö~Ŋ...",
    "..ŋŋ~~Ö~ŊŊ..",
    ".ŋŋŋ~~~^ŊŊŧ.",
    ".ŋŋŋ~~~^ŊŊŧ.",
    ".ŋŋ¬~~~^ŊŊŧ.",
    ".ŋŋŋ~~^^ŊŊŧ.",
    "..ŋŋ~~~^ŊŊ..",
    "..ŋŋ#@@#ŊŊ..",
    "..ŋŋ~~~^ŊŊ..",
    "..ŋŋŋ~~ŊŊŊ..",
    "..ŋŋŋ~^ŊŊ...",
]
TORSO_FRENTE = [               # el pecho hacia nosotros: la blusa centrada, el abrigo a los dos lados (columna 7: el eje)
    ".....^~~^.....",
    "....ŋ~öö~Ŋ....",
    "..ŋŋŋ~~Ö~ŊŊŊ..",
    ".ŋŋŋŋ~~~^ŊŊŊŧ.",
    ".ŋŋŋ¬~~~^ŊŊŊŧ.",
    ".ŋŋŋŋ~~~^ŊŊŊŧ.",
    ".ŋŋŋŋ~~^^ŊŊŊŧ.",
    "..ŋŋŋ~~~^ŊŊŊ..",
    "..ŋŋŋ#@@#ŊŊŊ..",
    "..ŋŋŋ~~~^ŊŊŊ..",
    "..ŋŋŋŋ~~ŊŊŊŊ..",
    "...ŋŋŋ~^ŊŊŊ...",
]
TORSO_ESPALDA = [              # de espaldas: el abrigo por detrás y la melena cayendo sobre él (columna 6: el eje)
    "....ŋŋŋŋ....",
    "...ŋŋŋŋŋŊ...",
    "..ŋ//\\ŋŋŊŊ..",
    ".ŋŋ/\\/ŋŋŊŊŧ.",
    ".ŋŋ//ŋŋŋŊŊŧ.",
    ".ŋŋŋŋŋŋŋŊŊŧ.",
    ".ŋŋŋŋŋŋŊŊŊŧ.",
    "..ŋŋŋŋŋŊŊŊ..",
    "..ŋŋŋ#@#ŊŊ..",
    "..ŋŋŋŋŋŊŊŊ..",
    "..ŋŋŋŋŊŊŊŊ..",
    "..ŋŋŋŋŊŊŊ...",
]
FALDON = [                     # los faldones del abrigo abierto, por encima de los muslos (columna 6 = la cintura)
    "..ŋŋŋ..ŊŊŊ..",
    ".ŋŋŋŋŋ.ŊŊŊŧ.",
    ".ŋŋŋŋ...ŊŊŧ.",
    ".ŋŋŋŋ...ŊŊŧ.",
    "ŋŋŋŋŋ...ŊŊŧŧ",
    "ŋŋŋŋ.....Ŋŧ.",
    "ŋŋŋ......Ŋŧ.",
    "ŋŋ........ŧ.",
]
COLA = [                       # el faldón de atrás del abrigo, que cuelga detrás de las piernas
    "....ŊŊ", "...ŋŊŊ", "...ŋŊŧ", "..ŋŋŊŧ", "..ŋŊŊŧ", ".ŋŋŊŊŧ", ".ŋŋŊŧ.", "ŋŋŊŊŧ.", "ŋŊŊŧ..", "ŋŊŧ...",
]
MUSLO = ["##@@@", "##@@@", "¬#@@@", "##@@@", "##@@@", "##@@@", "##@@@", "##@@@"]
GREBA = [".##@@", ".##@@", ".¬#@.", ".##@.", ".##@.", ".##@.", ".##@.", ".##@.", ".##@@", ".##@@"]
RODILLA = [".##@.", "##@@@", ".#@@."]
BOTA = ["##@@@..", "##@@@@@", "@.@@@@@"]
GUANTE = [".#@", "#@@", ".@@"]
OSCURO = {"ŋ": "Ŋ", "Ŋ": "ŧ", "~": "^", "^": "¬", "#": "@", "¬": "@", "ö": "Ö"}

SECUENCIAS = {
    "reposo": [("idle", 240), ("i2", 200), ("i3", 240), ("i4", 200), ("i5", 240), ("i6", 200)],
    "paso": [("w1", 130), ("w1b", 110), ("w1c", 120), ("w1d", 110), ("w2", 130), ("w2b", 110), ("w2c", 120), ("w2d", 110)],
    "ataque": [("idle", 200), ("ap", 160), ("a0", 120), ("a1", 70), ("a1b", 70), ("a2", 70), ("a2b", 70), ("a3", 110), ("a4", 130)],
    "una oferta": [("idle", 180), ("h1p", 170), ("h1a", 150), ("h1b", 200), ("h1c", 140), ("h1d", 100), ("h1e", 220), ("h1f", 200), ("h1g", 160)],
    "la noche es nuestra": [("idle", 180), ("h2p", 150), ("h2a", 180), ("h2b", 140), ("h2c", 260), ("h2d", 240), ("h2e", 200)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1b", "a2b", "a3", "a4", "h1p", "h1d", "h1e", "h1f", "h1g", "h2p", "h2d", "h2e"]

BRAZO = 8.0
AGARRE = 11          # de la empuñadura de pistola a la delantera
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    # el abrigo: morado casi negro (letras propias, la paleta es compartida con los demás héroes)
    TH.PAL.update({"ŋ": (78, 58, 92), "Ŋ": (52, 36, 62), "ŧ": (30, 20, 36)})
    TH.PAL.update({"ö": (214, 108, 164), "Ö": (150, 64, 110), "ø": (196, 128, 64), "Ø": (132, 80, 38)})
    FUEGO = ((255, 244, 200), (255, 196, 90), (226, 110, 40))
    LATON = (232, 196, 92)
    SOMBRA = ((150, 100, 200), (90, 50, 140), (50, 26, 80))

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
        cizalla(c, MUSLO, 2, cad, rod, pieza, mp)
        cizalla(c, GREBA, 2, (rod[0], rod[1] + 1), pie, pieza, mp)
        rejilla(c, RODILLA, round(rod[0]) - 2, round(rod[1]) - 1, pieza, mp)
        rejilla(c, BOTA, round(pie[0]) - 2, round(pie[1]), pieza, mp)

    def brazo(c, hombro, mano, pieza, oscura, fuera=False):
        cl, cm, cs = ("Ŋ", "ŧ", "ŧ") if oscura else ("ŋ", "Ŋ", "ŧ")
        elige = (lambda x, y: -x) if fuera else (lambda x, y: y)            # el codo hacia abajo (o hacia fuera, en jarras)
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, elige)[0]
        TH.miembro(c, hombro, codo, 4, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 3.5, cm, cs, pieza, cl)

    def tommy(c, p, a, pieza="arma"):
        """la Thompson: culata de madera, cajón de acero, empuñadura de pistola (p), el cargador de tambor redondo, la
        empuñadura delantera de madera (a 11 de p, donde va la otra mano) y el cañón con aletas y compensador. Devuelve la boca"""
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        q = lambda k, t: (p[0] + ux * k + vx * t, p[1] + uy * k + vy * t)
        def pon(k, t, col): c.pon(*q(k, t), col, pieza)
        for k in range(-11, -2):                                           # la culata, que se ensancha hacia atrás
            for t in range(-3, (0 if k < -7 else -1)): pon(k, t, "ø" if t == -3 else ("Ø" if t == -1 or k == -11 else "ø"))
        for k in range(-3, 7):                                             # el cajón, tres filas de acero
            pon(k, -4, "]"); pon(k, -3, ";"); pon(k, -2, "·")
        for t in range(-1, 2): pon(0, t, "Ø"); pon(-1, t, "ø")              # la empuñadura de pistola
        for dk in range(-3, 4):                                            # el tambor: un disco de radio 3 con su aro claro
            for dt in range(-3, 4):
                r = math.hypot(dk, dt)
                if r <= 3.2: pon(4 + dk, 2 + dt, ";" if 2.3 < r else ("]" if (dk, dt) == (0, 0) else "·"))
        for t in (-1, 0, 1): pon(11, t, "ø"); pon(12, t, "Ø")                # la empuñadura delantera
        for k in range(7, 19):                                             # el cañón con aletas
            pon(k, -3, ";" if k % 2 else "·"); pon(k, -2, "·" if k % 2 else ";")
        pon(19, -3, "]"); pon(19, -2, "]"); pon(20, -3, "·"); pon(20, -2, "·")
        return q(21, -2.5)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (255, 120, 220), TH.EQ); c.fuerte = ("brazo", "mano", "arma", "pierna_d"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("arma", "brazo_d", "mano_d", "bolsa"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "lado"); modo = P.get("modo", "dos")
        dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        a = P["ang"]; p = P["p"]
        # el arma: "dos" = las dos manos (atrás en la empuñadura de pistola, delante en la delantera); "lejos" = solo la
        # mano de atrás la sostiene (la de delante hace la habilidad); "cerca" = la lleva la mano de delante (al andar)
        if modo == "dos": md = (p[0] + math.cos(a) * AGARRE, p[1] + math.sin(a) * AGARRE); mt = p
        elif modo == "lejos": md = P["md"]; mt = p
        else: md = p; mt = P["mt"]
        P["md_real"] = md
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0)        # el cabeceo y el retraso del faldón
        hx, hy = round(cue[0]) - 7 + cab[0], round(cue[1]) - 13 + cab[1]
        rejilla(c, MELENA, hx + 1 + P.get("pelo", 0), hy + 11, "melena")
        cizalla(c, COLA, 4, (cad[0] - 2, cad[1] - 1), (cad[0] - 3 - min(1, P["vuelo"]) + fal, cad[1] + 10), "cola")
        pierna(c, (cad[0] - 1, cad[1]), P["rt"], P["pt"], "pierna_t", True)
        brazo(c, ht, mt, "brazo_t", True)
        if modo == "cerca": rejilla(c, GUANTE, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t")
        T, eje = {"lado": (TORSO, 6), "frente": (TORSO_FRENTE, 7), "espalda": (TORSO_ESPALDA, 6)}[giro]
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        pierna(c, (cad[0] + 1, cad[1]), P["rd"], P["pd"], "pierna_d", False)
        cizalla(c, FALDON, 6, (cad[0], cad[1] - 1), (cad[0] - P["vuelo"] // 2 + fal, cad[1] + 6), "faldon")
        rejilla(c, CABEZA, hx, hy, "cabeza")
        if modo != "cerca": rejilla(c, GUANTE, round(p[0]) - 1, round(p[1]) - 1, "mano_t")   # la mano de atrás en la empuñadura
        P["boca"] = tommy(c, p, a)
        if modo != "cerca": rejilla(c, GUANTE, round(p[0]) - 1, round(p[1]) - 1, "mano_t_encima") if modo == "lejos" else None
        brazo(c, hd, md, "brazo_d", False, fuera=P.get("jarras", False))
        rejilla(c, GUANTE, round(md[0]) - 1, round(md[1]) - 1, "mano_d")
        if P.get("bolsa"): c.rejilla(round(md[0]) - 1, round(md[1]) - 4 - P.get("bolsa_alto", 0), [".kk.", "kLLk", "LlLL", "kLLk"], "bolsa")
        cab = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cab); x1 = max(x for x, _ in cab); y0 = min(y for _, y in cab); y1 = max(y for _, y in cab)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        efectos(c, P, f)
        return c.imagen()

    POLVO = TH.POLVO
    def efectos(c, P, f):
        b, a, cad, md = P["boca"], P["ang"], P["cad"], P["md_real"]
        ux, uy = math.cos(a), math.sin(a)
        if f in ("a1", "a2", "a1b", "a2b"):                                  # la ráfaga: fogonazo, trazadoras, casquillo
            grande = f in ("a1", "a2")
            EF.llamas(c, (b[0], b[1]), a, 6 if grande else 4, semilla={"a1": 1, "a1b": 2, "a2": 3, "a2b": 4}[f], cols=FUEGO)
            EF.brillo(c, (b[0] + ux * 2, b[1] + uy * 2), 3 if grande else 2, FUEGO[0], 230)
            off = {"a1": 4, "a1b": 13, "a2": 7, "a2b": 16}[f]
            for k in range(3):
                x0 = b[0] + ux * (off + k * 11); y0 = b[1] + uy * (off + k * 11)
                for j in range(4):
                    if x0 + ux * j < TH.W0 + 18: EF.fx(c, x0 + ux * j, y0 + uy * j, FUEGO[1] if j < 3 else FUEGO[0], 230)
            pk = P["p"]; s_ = {"a1": 0, "a1b": 1, "a2": 2, "a2b": 3}[f]
            vx, vy = -uy, ux; vent = (pk[0] + ux * 2 - vx * 5, pk[1] + uy * 2 - vy * 5)   # la ventana de expulsión, encima del cajón
            EF.fx(c, vent[0] - s_ * 0.6, vent[1] - 1 - s_ % 2, LATON, 255); EF.fx(c, vent[0] - 1 - s_ * 0.6, vent[1] - s_ % 2, LATON, 200)
            if f in ("a2", "a2b"): EF.chispas(c, (min(TH.W0 + 14, b[0] + ux * 26), b[1] + uy * 26), 3, 3, semilla=s_ + 5, cols=FUEGO)
        if f == "a3":
            EF.humo(c, (b[0] + 2, b[1] - 2), 2.4, semilla=6, fuerza=170); EF.humo(c, (b[0] + 4, b[1] - 5), 1.8, semilla=7, fuerza=120)
            for k in range(3): EF.fx(c, P["p"][0] - 2 - k * 2, SU - 1, LATON, 220)            # los casquillos en el suelo
        if f == "a4":
            EF.humo(c, (b[0] + 1, b[1] - 4), 1.8, semilla=8, fuerza=110)
            for k in range(3): EF.fx(c, P["p"][0] - 2 - k * 2, SU - 1, LATON, 200)
        # Una oferta: la bolsa destella antes de soltarla, vuela, cae lejos y brilla el oro
        if f == "h1c": EF.brillo(c, (md[0], md[1] - 3), 3, EF.ORO[0], 230)
        if f == "h1d":
            x, y = md[0] + 9, md[1] - 6
            c.rejilla(round(x) - 1, round(y) - 2, [".kk.", "kLLk", "LlLL", "kLLk"], "bolsa_vuela")
            EF.monedas(c, [(x + 3, y + 3), (x - 2, y + 5)], 1); EF.velocidad(c, (x - 3, y + 2), math.pi - 0.5, 6, 1, col=EF.ORO[1])
        if f in ("h1e", "h1f", "h1g"):
            r = {"h1e": 6, "h1f": 11, "h1g": 14}[f]; al = {"h1e": 240, "h1f": 170, "h1g": 90}[f]
            TH.aro(c, 60, SU, r, 2.5, cols=EF.ORO, alfa=al)
            TH.motas(c, (60, SU - 5), {"h1e": 6, "h1f": 10, "h1g": 5}[f], 8, cols=EF.ORO, semilla=4, sube={"h1e": 3, "h1f": 7, "h1g": 11}[f])
            if f == "h1e": EF.monedas(c, [(57, SU - 2), (62, SU - 3), (60, SU - 1)], 2)
        if f == "h1a": EF.monedas(c, [(md[0] + 1, md[1] - 9)], 3)
        # La noche es nuestra: el chasquido; la sombra nace de los pies y se expande rápido; sube en jirones y se disipa
        ROSA = ((255, 220, 245), (240, 140, 210), (180, 80, 150))
        pies = (cad[0], SU - 1)
        if f == "h2a":
            EF.brillo(c, (md[0] + 1, md[1] - 2), 2.5, ROSA[0], 240); EF.chispas(c, (md[0] + 1, md[1] - 2), 4, 3, semilla=3, cols=ROSA)
            EF.humo(c, pies, 1.6, semilla=2, cols=SOMBRA, fuerza=150)
        if f in ("h2b", "h2c"):
            r = 7 if f == "h2b" else 15; n = 8 if f == "h2b" else 12
            for k in range(n):
                a_ = math.pi * (k / (n - 1))
                EF.humo(c, (pies[0] + math.cos(a_) * r, pies[1] - abs(math.sin(a_)) * r * 0.35 - (2 if f == "h2c" else 0)),
                        2.6 if f == "h2b" else 3.2, semilla=k + 3, cols=SOMBRA, fuerza=200 if f == "h2b" else 170)
            if f == "h2c": TH.motas(c, (pies[0], SU - 12), 10, 16, cols=ROSA, semilla=7, sube=6)
        if f == "h2d":
            for k in range(7): EF.humo(c, (pies[0] - 14 + k * 4.5, SU - 6 - (k % 3) * 5), 2.2, semilla=k + 20, cols=SOMBRA, fuerza=120)
            TH.motas(c, (pies[0], SU - 18), 8, 18, cols=ROSA, semilla=8, sube=12)
        if f == "h2e":
            for k in range(3): EF.humo(c, (pies[0] - 8 + k * 8, SU - 14 - k * 3), 1.6, semilla=k + 30, cols=SOMBRA, fuerza=70)

    def pose(cue, cad, rt, pt, rd, pd, p, ang, **k):
        P = dict(cue=cue, cad=cad, rt=rt, pt=pt, rd=rd, pd=pd, p=p, ang=ang, vuelo=1)
        P.update(k); return P
    V = ((22, 47), (19, 57), (32, 47), (35, 57))                     # base firme, con aplomo
    B = ((21, 47), (17, 57), (33, 47), (37, 57))                     # bien plantada para la ráfaga
    POSES = {
        # en reposo: la Thompson lista y baja; respira (hombros y sombrero suben 1 px), el faldón respira detrás y el arma
        # llega un fotograma tarde respecto al pecho
        "idle": pose((27, 22), (27, 36), *V, (27, 34), 0.3),
        "i2": pose((27, 21), (27, 36), *V, (27, 34), 0.3, vuelo=1),
        "i3": pose((27, 21), (27, 36), *V, (27, 34), 0.28, vuelo=2, fal=-1, pelo=-1),
        "i4": pose((27, 22), (27, 36), *V, (27, 34), 0.29, vuelo=2, fal=-1, pelo=-1),
        "i5": pose((27, 22), (27, 36), *V, (27, 34), 0.31, vuelo=1, cab=(0, 1)),
        "i6": pose((27, 22), (27, 36), *V, (27, 34), 0.3, vuelo=1),
        # el paso con aplomo, los cuatro tiempos por pie: contacto (zancada larga), bajada (la cadera baja y el faldón cae),
        # paso (la pierna de apoyo recta, la cabeza arriba) y subida (empuja con la punta); la cadera se contonea
        "w1": pose((29, 22), (27, 36), (20, 47), (16, 57), (35, 46), (39, 57), (35, 37), 0.75, modo="cerca", mt=(26, 37), vuelo=2),
        "w1b": pose((29, 24), (27, 38), (21, 48), (17, 57), (34, 48), (38, 57), (35, 39), 0.8, modo="cerca", mt=(25, 39), vuelo=2, fal=1),
        "w1c": pose((28, 21), (28, 35), (26, 46), (25, 53), (30, 46), (30, 57), (35, 36), 0.72, modo="cerca", mt=(23, 36), vuelo=3, fal=-1, pelo=-1),
        "w1d": pose((28, 21), (28, 35), (31, 45), (34, 54), (27, 47), (23, 57), (35, 36), 0.74, modo="cerca", mt=(22, 36), vuelo=3, fal=-2, pelo=-1),
        "w2": pose((29, 22), (29, 36), (33, 46), (37, 57), (22, 47), (18, 57), (35, 37), 0.7, modo="cerca", mt=(22, 37), vuelo=2),
        "w2b": pose((29, 24), (29, 38), (32, 48), (36, 57), (23, 48), (19, 57), (35, 39), 0.75, modo="cerca", mt=(23, 39), vuelo=2, fal=1),
        "w2c": pose((28, 21), (28, 35), (30, 46), (30, 57), (27, 46), (26, 53), (35, 36), 0.78, modo="cerca", mt=(25, 36), vuelo=3, fal=-1, pelo=-1),
        "w2d": pose((28, 21), (28, 35), (27, 47), (23, 57), (31, 45), (34, 54), (35, 36), 0.76, modo="cerca", mt=(26, 36), vuelo=3, fal=-2, pelo=-1),
        # la ráfaga: anticipación (sube el arma echándose atrás), se mete en ella, cada disparo patea el arma, el hombro y el
        # sombrero hacia atrás y arriba, y una recuperación corta y elástica
        "ap": pose((26, 22), (27, 36), *B, (28, 33), 0.15, vuelo=1, cab=(-1, 0), fal=1),
        "a0": pose((27, 22), (26, 36), *B, (28, 33), 0.0, vuelo=1),
        "a1": pose((26, 22), (26, 36), *B, (28, 33), -0.12, vuelo=2, pelo=-1, cab=(-1, -1), fal=1),
        "a1b": pose((27, 22), (26, 36), *B, (28, 33), -0.02, vuelo=2, fal=1),
        "a2": pose((26, 22), (26, 36), *B, (28, 33), -0.14, vuelo=3, pelo=-1, cab=(-1, -1), fal=2),
        "a2b": pose((27, 22), (26, 36), *B, (28, 33), -0.03, vuelo=2, fal=1),
        "a3": pose((27, 22), (26, 36), *B, (28, 33), 0.05, vuelo=1),
        "a4": pose((27, 22), (27, 36), *V, (27, 34), 0.25, vuelo=1, fal=-1),
        # Una oferta: la Thompson en una mano; abre el abrigo y saca la bolsa (de frente, mirando abajo), la lanza al aire
        # mirándola, la recoge flexionando las rodillas y la sopesa, se agacha y gira para lanzarla (la bolsa destella), la
        # tira estirándose (de espaldas, el faldón se queda atrás), señala mientras la bolsa cae (las rodillas acusan el golpe),
        # el brazo y el abrigo siguen y se asientan, y vuelve a empuñar el arma
        "h1p": pose((27, 22), (27, 36), *V, (34, 35), 0.35, modo="lejos", md=(26, 34), giro="frente", cab=(0, 1)),
        "h1a": pose((27, 21), (27, 36), *V, (31, 35), 0.35, modo="lejos", md=(38, 30), bolsa=True, bolsa_alto=6, cab=(1, -1)),
        "h1b": pose((27, 23), (27, 37), *V, (31, 36), 0.35, modo="lejos", md=(37, 32), bolsa=True, fal=1),
        "h1c": pose((26, 24), (26, 38), (20, 48), (16, 57), (32, 48), (36, 57), (33, 36), 0.4, modo="lejos", md=(20, 39), bolsa=True, giro="frente", vuelo=2, fal=1),
        "h1d": pose((28, 22), (28, 36), (21, 47), (17, 57), (35, 46), (38, 57), (30, 35), 0.3, modo="lejos", md=(44, 27), giro="espalda", vuelo=3, cab=(1, 0), fal=-2),
        "h1e": pose((28, 23), (28, 37), (21, 48), (17, 57), (34, 47), (37, 57), (31, 36), 0.3, modo="lejos", md=(44, 27), vuelo=3, fal=-1),
        "h1f": pose((28, 22), (28, 36), (21, 47), (17, 57), (34, 46), (37, 57), (31, 35), 0.3, modo="lejos", md=(39, 31), vuelo=2, fal=1),
        "h1g": pose((27, 22), (27, 36), *V, (27, 34), 0.3, vuelo=1),
        # La noche es nuestra: alza la mano; baja el centro de gravedad y chasquea los dedos (destello rosa); se yergue de
        # golpe barriendo con el brazo y la sombra nace de sus pies (el faldón se abre con la onda); de frente, con los
        # brazos abiertos, la sombra se expande; queda en jarras mientras la sombra sube en jirones; vuelve a empuñar
        "h2p": pose((27, 22), (27, 36), *V, (31, 35), 0.35, modo="lejos", md=(39, 29)),
        "h2a": pose((27, 24), (27, 38), (21, 48), (17, 57), (33, 48), (36, 57), (31, 37), 0.4, modo="lejos", md=(39, 26), cab=(0, 1), fal=1),
        "h2b": pose((28, 21), (28, 36), (21, 47), (17, 57), (34, 46), (38, 57), (31, 35), 0.35, modo="lejos", md=(44, 32), vuelo=3, fal=-2, pelo=-1),
        "h2c": pose((27, 21), (27, 36), (20, 47), (16, 57), (34, 47), (38, 57), (38, 34), 0.25, modo="lejos", md=(14, 28), giro="frente", vuelo=4, fal=-3, pelo=-1, cab=(0, -1)),
        "h2d": pose((27, 22), (27, 36), *V, (37, 35), 0.3, modo="lejos", md=(22, 35), giro="frente", jarras=True, vuelo=2, fal=-1),
        "h2e": pose((27, 22), (27, 36), *V, (27, 34), 0.3, vuelo=1, fal=1),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "ottavio"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
