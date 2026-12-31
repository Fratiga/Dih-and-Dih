"""Custodia Aldenvar en el tablero, dibujada a mano (28-dic-2026), con las reglas de la memoria
feedback_heroes_tablero_animacion (3/4 de cuerpo entero, la cabeza gira con el tronco, codos medidos, intermedios entre
poses, efectos por fases y personalidad).

Del retrato: anciana de capucha y manto color crema que le cae sobre los hombros, la cara arrugada con los ojos que brillan
violeta, la túnica violeta hasta el suelo (no se le ven las piernas, solo asoman los zapatos) y el báculo de madera oscura con
la jaula que guarda un cristal de llama violeta. Lucha cuerpo a cuerpo (alcance 1): alza el báculo y lo descarga sobre el
enemigo, y el cristal revienta en fuego violeta. Habilidades: Muro de runas (alza el báculo con las dos manos, golpea el suelo con
él y se levanta un muro de piedra rúnica) y Égida (su aura: planta el báculo y una cúpula de runas cubre a los suyos).
Anciana pero firme: apoyada en el báculo con las dos manos, la cabeza alta.

Se llama desde tablero_heroes.umbral(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

CARA = [                       # a 3/4 hacia la derecha: la capucha gruesa a la izquierda, la cara asoma por la derecha
    "...ЖЖЖЖ......",
    ".ЖЖЖЖЖЖЖЖ....",
    "ЖЖЖЖЖЖЖЖЖЖ...",
    "ЖЖЖЖЗЗЗЗЗЗЖ..",
    "ЖЖЖЗЗзззззЗЖ.",
    "ЖЖЖЗИЙзИЙзИЖ.",
    "ЖЖЖЗзииззиИЖ.",
    "ЖЖжЗзззИзззЖ.",
    "ЖЖжЗИзИИИИЖЖ.",
    "ЖжжЗЗИзззИЖ..",
    ".жжжЗЗИИЗЖ...",
    "..жжжжжж.....",
]
CARA_PERFIL = [                # de perfil (tronco de lado): casi toda capucha, la nariz y el ojo asoman delante
    "...ЖЖЖЖ......",
    ".ЖЖЖЖЖЖЖ.....",
    "ЖЖЖЖЖЖЖЖЖ....",
    "ЖЖЖЖЖЖЖЗЗЖ...",
    "ЖЖЖЖЖЖЗИззЗ..",
    "ЖЖЖЖЖЖЗЙИзз..",
    "ЖЖЖЖЖЖЗзиззИ.",
    "ЖЖЖЖЖЖЗззИЗ..",
    "ЖЖЖЖЖжЗИИзЗ..",
    ".ЖЖЖжжЗЗИЗ...",
    ".ЖжжжжжжЖ....",
    "..жжжжжж.....",
]
CARA_ESPALDA = [               # de espaldas: solo la capucha, con la sombra de los pliegues
    "...ЖЖЖЖ......",
    ".ЖЖЖЖЖЖЖЖ....",
    "ЖЖЖЖЖЖЖЖЖЖ...",
    "ЖЖЖЖЖЖЖЖЖЖЖ..",
    "ЖЖЖЖЖЖЖЖЖЖЖ..",
    "жЖЖЖЖЖЖЖЖЖЖ..",
    "жЖЖЖЖЖЖЖЖЖж..",
    "жжЖЖЖЖЖЖЖЖж..",
    "жжжЖЖЖЖЖЖжж..",
    ".жжжЖЖЖЖжж...",
    ".жжжжжжжж....",
    "..жжжжжж.....",
]
TORSO = [                      # de lado (columna 6): el manto crema sobre los hombros y la túnica violeta con la faja
    "..ЖЖЖЖЖЖ....",
    ".ЖЖжжжжЖЖ...",
    "ЖЖжйККККЖЖ..",
    "ЖжйКККККкЖ..",
    "жйККККККккЖ.",
    "йККККККККкЖ.",
    "йККККККККкк.",
    "йККККККККкк.",
    ".КККККККККк.",
    ".ККККККККкк.",
    ".жЖЖЖЖЖЖЖж..",
    ".КККККККккк.",
]
TORSO_FRENTE = [               # el pecho hacia nosotros (columna 7): la orla crema baja por el centro
    "...ЖЖЖЖЖЖЖ....",
    "..ЖЖжжжжжЖЖ...",
    ".ЖЖйКЖЖЖКйЖЖ..",
    "ЖЖйККЖЖККККЖ..",
    "ЖжйККЖЖКККккЖ.",
    "жйКККЖЖКККккк.",
    ".йКККЖЖКККккк.",
    ".йКККЖЖКККкк..",
    ".йКККЖЖКККкк..",
    ".йКККЖЖКККкк..",
    ".жЖЖЖЖЖЖЖЖЖж..",
    ".ККККЖЖКККкк..",
]
TORSO_ESPALDA = [              # de espaldas (columna 6): el manto le cubre media espalda
    "..ЖЖЖЖЖЖ....",
    ".ЖЖЖЖЖЖЖЖ...",
    "ЖЖЖЖЖЖЖЖЖЖ..",
    "ЖЖЖЖЖЖЖЖжЖ..",
    "жЖЖЖЖЖЖжжК..",
    "КжЖЖЖЖжжККк.",
    "ККжжжжжКККк.",
    "КККККККККкк.",
    ".КККККККККк.",
    ".ККККККККкк.",
    ".жЖЖЖЖЖЖЖж..",
    ".КККККККккк.",
]
CHAL = ["ЖЖЖ", "жЖЖ", "жЖж", "жжЖ", ".жж", ".ж."]                 # la punta del manto que cuelga por la espalda
MANO = ["зз", "зИ"]
ZAPATO = ["лллл.", "ллллл"]
OSCURO = {"К": "к", "й": "К", "Ж": "ж", "ж": "З", "з": "И"}
RUNAS = [[".#.", "###", ".#."], ["#.#", ".#.", "#.#"], ["##.", "#.#", ".##"], ["###", "#..", "###"], ["#..", "###", "..#"]]

SECUENCIAS = {
    # en reposo: apoyada en el báculo con las dos manos, respira, ladea la cabeza y la llama del cristal tiembla
    "reposo": [("idle", 260), ("i2", 220), ("i3", 260), ("i4", 220), ("i5", 260), ("i6", 220)],
    # anda con el báculo de bastón: lo planta delante, pasa el cuerpo, lo alza y lo vuelve a plantar
    "paso": [("w1", 150), ("w1b", 130), ("w1c", 140), ("w2", 150), ("w2b", 130), ("w2c", 140)],
    "ataque": [("idle", 160), ("ap", 150), ("a0", 200), ("a1a", 70), ("a1", 60), ("a1b", 120), ("a2", 200), ("a3", 150), ("a4", 140)],
    "muro": [("idle", 160), ("h1p", 160), ("h1a", 180), ("h1b", 240), ("h1c", 110), ("h1d", 160), ("h1e", 320), ("h1f", 200)],
    "egida": [("idle", 160), ("h2p", 180), ("h2a", 140), ("h2b", 180), ("h2c", 300), ("h2d", 260), ("h2e", 200), ("h2f", 160)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "w1b", "w1c", "w2b", "w2c", "ap", "a1a", "a1b", "a3", "a4",
         "h1p", "h1d", "h1e", "h1f", "h2p", "h2d", "h2e", "h2f"]

BRAZO = 7.5
GIRO_BASE = "frente"
LARGO = 38                     # el báculo entero
SUELO = 58
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "Ж": (226, 214, 190), "ж": (186, 172, 150), "З": (112, 96, 92),                      # capucha y manto crema
        "з": (212, 180, 166), "И": (158, 124, 120), "и": (234, 206, 192), "Й": (226, 190, 255),                      # la cara, arrugas y ojos
        "й": (138, 104, 184), "К": (98, 70, 140), "к": (62, 44, 92),                           # la túnica violeta
        "Л": (104, 78, 98), "л": (60, 44, 58), "М": (240, 214, 255), "м": (170, 112, 232),     # madera, zapatos y cristal
    })
    VIO = ((240, 220, 255), (180, 124, 244), (104, 62, 172))
    PIEDRA = ((150, 136, 170), (108, 96, 128), (70, 60, 88))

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

    def brazo(c, hombro, mano, pieza, oscura, atras=False):
        cl, cm, cs = ("К", "к", "к") if oscura else ("й", "К", "к")          # la manga ancha de la túnica
        # el codo abajo; el brazo que cuelga al andar lo dobla siempre hacia atrás (mira a la derecha), nunca hacia delante
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, (lambda x, y: -x) if atras else (lambda x, y: y))[0]
        TH.miembro(c, hombro, codo, 4, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 4, cm, cs, pieza, cl)

    def falda(c, cad, pies, fal, giro):
        """la túnica hasta el suelo: se abre hacia abajo, se mece con retraso y el bajo se adelanta con el pie que pisa"""
        y0 = round(cad[1]); xs = [p[0] for p in pies]
        for y in range(y0, SUELO + 1):
            t = (y - y0) / (SUELO - y0); cx = cad[0] + fal * t * t; hw = 5.5 + 3.5 * t
            l = cx - hw + min(0, min(xs) - 2 - (cx - hw)) * t * t
            r = cx + hw + max(0, max(xs) + 4 - (cx + hw)) * t * t
            for x in range(round(l), round(r) + 1):
                u = (x - l) / max(1, r - l)
                if y == SUELO: ch = "ж"
                elif giro == "frente" and round(cx) <= x <= round(cx) + 1: ch = "Ж"
                elif u < 0.16: ch = "й"
                elif u > 0.74: ch = "к"
                elif (x - round(cx)) % 4 == 2 and t > 0.3: ch = "к"
                else: ch = "К"
                c.pon(x, y, ch, "falda")

    def baculo(c, P):
        """el báculo: la vara de madera oscura y, arriba, la jaula de madera con el cristal de llama violeta"""
        m = P["mt"]; fase = P.get("fase", 0)
        if P.get("suelo"):                           # apoyado: va de la mano al punto del suelo
            s = P["suelo"]; dx, dy = m[0] - s[0], m[1] - s[1]; d = math.hypot(dx, dy); u = (dx / d, dy / d); aba = d
        else:
            a = P.get("sa", -math.pi / 2); u = (math.cos(a), math.sin(a)); aba = P.get("aba", 14)
        arr = LARGO - aba
        v = (-u[1], u[0])
        for k in range(int(-aba), int(arr) + 1):
            x, y = m[0] + u[0] * k, m[1] + u[1] * k
            c.pon(x, y, "Л", "baculo"); c.pon(x + v[0] * 0.8, y + v[1] * 0.8, "л", "baculo")
        T = (m[0] + u[0] * arr, m[1] + u[1] * arr)
        for s_ in (-1, 1):                           # la jaula: dos garras que abrazan el cristal
            for k in range(5):
                ab = s_ * (2.2 - abs(k - 2) * 0.35)
                c.pon(T[0] + u[0] * k + v[0] * ab, T[1] + u[1] * k + v[1] * ab, "л", "baculo")
        for k in range(1, 4):
            c.pon(T[0] + u[0] * k, T[1] + u[1] * k, "М" if k == 2 else "м", "cristal")
        c.pon(T[0] + u[0] * 2 + v[0], T[1] + u[1] * 2 + v[1], "м", "cristal")
        punta = (T[0] + u[0] * 4, T[1] + u[1] * 4)
        llama = P.get("llama", 1)
        if llama:
            EF.llamas(c, punta, math.atan2(u[1], u[0]) if llama < 3 else -math.pi / 2, 3 + llama + fase % 2, semilla=fase + 3, cols=VIO)
            EF.brillo(c, (T[0] + u[0] * 2, T[1] + u[1] * 2), 1.5 + llama * 0.8, VIO[0], 120 + 25 * llama)
        c.punta = T; c.u = u

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (200, 150, 255), TH.EQ); c.fuerte = ("brazo", "mano", "baculo", "cristal"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "mano_d", "baculo", "cristal"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "frente"); fase = P.get("fase", 0)
        dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0)
        hx, hy = round(cue[0]) - 6 + cab[0], round(cue[1]) - 12 + cab[1]
        cizalla(c, CHAL, 1, (cue[0] - 5, cue[1] + 1), (cue[0] - 6 - P.get("capa", 0), cue[1] + 9), "chal", OSCURO)
        for p in (P["pt"], P["pd"]):
            rejilla(c, ZAPATO, round(p[0]) - 2, round(p[1]), "zapato")
        brazo(c, ht, mt, "brazo_t", True); rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t", OSCURO)
        T, eje = {"lado": (TORSO, 6), "frente": (TORSO_FRENTE, 7), "espalda": (TORSO_ESPALDA, 6)}[giro]
        falda(c, cad, (P["pt"], P["pd"]), fal, giro)
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        cara = {"frente": CARA, "lado": CARA_PERFIL, "espalda": CARA_ESPALDA}[giro]       # la cabeza gira con el tronco
        rejilla(c, cara, hx, hy, "cabeza")
        if giro != "espalda":                                      # los ojos encendidos
            for (x, y), col in list(c.px.items()):
                o = P.get("ojos", 0)
                if col[0] == "Й" and o: EF.fx(c, x + 1, y, VIO[1], 40 + 40 * o); EF.fx(c, x + 1, y - 1, VIO[1], 30 * o)
        mt_en_mano = P.get("baculo", True)
        if mt_en_mano: baculo(c, P)
        rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t2")             # la mano del báculo, por encima de la vara
        brazo(c, hd, md, "brazo_d", False, P.get("colgando", False)); rejilla(c, MANO, round(md[0]) - 1, round(md[1]) - 1, "mano_d")
        cabp = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cabp); x1 = max(x for x, _ in cabp); y0 = min(y for _, y in cabp); y1 = max(y for _, y in cabp)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        efectos(c, P, f)
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:                                   # las estelas, solo por detrás de la figura
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue                                        # la estela maciza: sin transparencias ni ruido
            if al > hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    def runa(c, x, y, k, al=240):
        for j, fl in enumerate(RUNAS[k % len(RUNAS)]):
            for i, ch in enumerate(fl):
                if ch == "#":
                    EF.fx(c, x - 1 + i, y - 1 + j, VIO[0], al)
        for (ex, ey) in ((-2, 0), (2, 0), (0, -2), (0, 2)): EF.fx(c, x + ex, y + ey, VIO[1], al // 3)

    def estela(c, piv, angs, largo, alfa=245):
        """el barrido del cristal: el área que recorre la punta del báculo, por detrás de la figura"""
        a0, a1 = angs; n = int(abs(a1 - a0) * largo) + 2
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n; t = i / n
            for k in range(int(largo) - 1, int(largo) + 5):
                x, y = piv[0] + math.cos(a) * k, piv[1] + math.sin(a) * k
                col = VIO[0] if largo + 1 <= k <= largo + 2 else (VIO[1] if k > largo else VIO[2])
                c.tras.append((round(x), round(y), col, int(alfa * (0.45 + 0.55 * t))))

    def muro(c, x0, alto, fase, brillo=1.0):
        """el muro de piedra rúnica: bloques grises violáceos con las runas encendidas en la cara"""
        ancho = 10; base = SU - 1
        for y in range(base - alto, base + 1):
            for x in range(x0, x0 + ancho):
                fila = (base - y) // 3; junta = (base - y) % 3 == 0 or (x - x0 + (fila % 2) * 2) % 5 == 0
                col = PIEDRA[2] if junta else (PIEDRA[0] if x - x0 < 3 else PIEDRA[1])
                if y == base - alto and (x + fase) % 3 == 0: continue                  # el borde de arriba irregular
                EF.fx(c, x, y, col, 255)
        for k in range(alto // 7):
            runa(c, x0 + 5, base - 4 - k * 7, k + fase, int(230 * brillo))

    def cupula(c, cx, rx, ry, alfa, fase):
        """la Égida: una cúpula de luz violeta con runas que la recorren; el borde más vivo"""
        for i in range(90):
            a = math.pi * i / 89; x = cx + math.cos(a) * rx; y = SU - 1 - math.sin(a) * ry
            EF.fx(c, x, y, VIO[1], alfa); EF.fx(c, x, y + 1, VIO[2], alfa // 2)
        for i in range(40):                                                            # el paralelo de en medio
            a = math.pi * i / 39; EF.fx(c, cx + math.cos(a) * rx * 0.94, SU - 1 - ry * 0.35 - math.sin(a) * 2, VIO[1], alfa // 2)
        for k in range(4):
            a = math.pi * (0.15 + 0.23 * k + fase * 0.05)
            x = cx + math.cos(a) * rx; y = SU - 1 - math.sin(a) * ry
            if y > 30 or abs(x - cx) > 9: runa(c, x, y, k + fase, min(255, alfa + 60))

    def efectos(c, P, f):
        md, mt, cad, fase = P["md"], P["mt"], P["cad"], P.get("fase", 0)
        # el ataque: alza el báculo a lo alto (el cristal se aviva), lo descarga en un solo arco por delante y el cristal
        # revienta en fuego violeta contra el suelo; queda ardiendo y lo recoge
        if f == "a0": EF.chispas(c, c.punta, 5, 4, semilla=2, cols=VIO)
        if f == "a1a": estela(c, mt, (-1.9, -1.55), 24, 150)
        if f == "a1": estela(c, mt, (-1.6, -0.5), 24); EF.velocidad(c, c.punta, 2.0, 6, 2, col=VIO[1])
        if f == "a1b":
            estela(c, mt, (-0.9, 0.7), 24, 170)
            X, Y = c.punta; EF.impacto(c, X + 2, Y + 3, 6, cols=VIO); EF.ondas(c, (X + 2, SU - 4), (4, 7), 0.35, cols=VIO)
            EF.llamas(c, (X, SU - 2), -math.pi / 2, 9, semilla=5, cols=VIO); EF.chispas(c, (X + 2, Y), 8, 8, semilla=3, cols=VIO)
        if f == "a2":
            X = c.punta[0]
            for k in range(3): EF.llamas(c, (X - 3 + k * 4, SU - 2), -math.pi / 2, 6 - abs(k - 1) * 2, semilla=8 + k, cols=VIO)
            EF.humo(c, (X + 2, SU - 10), 4, semilla=4, cols=PIEDRA, fuerza=150)
        if f == "a3":
            X = 58
            for k in range(2): EF.llamas(c, (X - 2 + k * 4, SU - 2), -math.pi / 2, 3, semilla=11 + k, cols=VIO)
            TH.motas(c, (X, SU - 10), 5, 6, cols=VIO, semilla=4, sube=6)
        # Muro de runas: traza dos runas en el aire con la mano libre (avisa), alza el báculo y las runas giran alrededor del
        # cristal (carga), golpea el suelo (onda y un reguero de runas que corre por el suelo), el muro sale de la tierra
        # a trompicones y se queda con las runas encendidas
        if f == "h1a":
            T = c.punta; runa(c, T[0] + 7, T[1] + 3, 0, 200)
        if f == "h1b":
            T = c.punta
            for k in range(3):
                a = fase * 0.9 + k * math.tau / 3; runa(c, T[0] + 2 + math.cos(a) * 7, T[1] + 2 + math.sin(a) * 4, k, 220)
        if f == "h1c":
            EF.impacto(c, 40, SU - 2, 5, cols=VIO); TH.aro(c, 40, SU - 1, 8, 2.5, cols=VIO, alfa=230)
            for k in range(4): runa(c, 44 + k * 4, SU - 3, k, 230 - k * 30)
        if f == "h1d":
            muro(c, 47, 9, fase); EF.humo(c, (52, SU - 3), 4, semilla=6, cols=PIEDRA, fuerza=200)
            for k in range(5): EF.fx(c, 46 + k * 3, SU - 12 - (k * 7) % 5, PIEDRA[k % 3], 230)       # las piedras que saltan
            TH.aro(c, 40, SU - 1, 13, 4, cols=VIO, alfa=130)
        if f == "h1e":
            muro(c, 47, 22, fase); EF.humo(c, (52, SU - 2), 5, semilla=7, cols=PIEDRA, fuerza=140)
            EF.brillo(c, (52, SU - 12), 6, VIO[1], 90)
        if f == "h1f": muro(c, 47, 22, fase + 1, 0.7); TH.motas(c, (52, SU - 14), 6, 8, cols=VIO, semilla=9, sube=8)
        # Égida: planta el báculo inclinando la cabeza (avisa), lo clava (anillo), alza la mano libre y la cúpula de runas
        # sale de los pies y crece hasta cubrirla (y a los de al lado); late y se deshace en motas que suben
        if f == "h2a": TH.aro(c, 38, SU - 1, 5, 1.5, cols=VIO, alfa=230); EF.impacto(c, 38, SU - 2, 3, cols=VIO)
        if f == "h2b": cupula(c, 29, 16, 22, 150, fase); TH.aro(c, 29, SU - 1, 16, 4, cols=VIO, alfa=200); EF.brillo(c, md, 2, VIO[0], 200)
        if f == "h2c": cupula(c, 29, 24, 51, 120, fase); TH.aro(c, 29, SU - 1, 24, 5, cols=VIO, alfa=220); EF.brillo(c, md, 3, VIO[0], 220)
        if f == "h2d": cupula(c, 29, 25, 52, 90, fase); TH.aro(c, 29, SU - 1, 25, 5, cols=VIO, alfa=160); TH.motas(c, (29, SU - 16), 10, 20, cols=VIO, semilla=12, sube=6)
        if f == "h2e": TH.motas(c, (29, SU - 24), 12, 24, cols=VIO, semilla=13, sube=12); TH.aro(c, 29, SU - 1, 26, 5, cols=VIO, alfa=90)

    def pose(cue, cad, pt, pd, mt, md, **k):
        P = dict(cue=cue, cad=cad, pt=pt, pd=pd, mt=mt, md=md)
        P.update(k)
        if "dos" in P:                               # a dos manos: la mano libre agarra la vara, «dos» px más arriba (o abajo)
            if P.get("suelo"):
                s_ = P["suelo"]; d = math.hypot(mt[0] - s_[0], mt[1] - s_[1]); u = ((mt[0] - s_[0]) / d, (mt[1] - s_[1]) / d)
            else:
                a = P.get("sa", -math.pi / 2); u = (math.cos(a), math.sin(a))
            P["md"] = (mt[0] + u[0] * P["dos"], mt[1] + u[1] * P["dos"])
        return P
    PIES = ((25, SUELO), (32, SUELO))
    APOYO = (38, SUELO)
    POSES = {
        # en reposo, apoyada en el báculo con las dos manos: respira, ladea la cabeza y la llama tiembla
        "idle": pose((28, 26), (28, 38), *PIES, (38, 39), (38, 33), suelo=APOYO, fase=0),
        "i2": pose((28, 27), (28, 38), *PIES, (38, 40), (38, 34), suelo=APOYO, fase=1, cab=(0, 1), capa=1),
        "i3": pose((28, 27), (28, 38), *PIES, (38, 40), (38, 34), suelo=APOYO, fase=2, cab=(1, 1), capa=1),
        "i4": pose((28, 26), (28, 38), *PIES, (38, 39), (38, 33), suelo=APOYO, fase=3, cab=(1, 0)),
        "i5": pose((28, 25), (28, 38), *PIES, (38, 38), (38, 32), suelo=APOYO, fase=0, cab=(0, -1), capa=-1, ojos=1),
        "i6": pose((28, 26), (28, 38), *PIES, (38, 39), (38, 33), suelo=APOYO, fase=1),
        # el paso: el báculo de bastón, plantado delante; el suelo corre hacia atrás y la punta con él. El otro brazo cuelga
        # casi recto junto al cuerpo y se mece un poco
        "w1": pose((29, 27), (28, 39), (22, SUELO), (34, SUELO), (40, 37), (25, 44.5), suelo=(43, SUELO), fase=0, fal=1, capa=1, colgando=True),
        "w1b": pose((29, 28), (29, 40), (21, SUELO), (32, SUELO), (40, 39), (26, 45.5), suelo=(41, SUELO), fase=1, fal=1, capa=2, cab=(0, 1), colgando=True),
        "w1c": pose((29, 26), (29, 38), (26, 56), (30, SUELO), (39, 37), (28, 43.5), suelo=(39, SUELO), fase=2, fal=-1, capa=1, colgando=True),
        "w2": pose((29, 27), (29, 39), (33, SUELO), (24, SUELO), (39, 39), (30, 44), sa=-1.4, aba=19, fase=3, fal=-1, colgando=True),
        "w2b": pose((29, 28), (29, 40), (32, SUELO), (22, SUELO), (39, 39), (29, 45.5), sa=-1.25, aba=17, fase=0, fal=-1, capa=1, cab=(0, 1), colgando=True),
        "w2c": pose((29, 26), (29, 38), (30, SUELO), (27, 56), (40, 36), (27, 43.6), sa=-1.4, aba=18, fase=1, fal=1, capa=2, colgando=True),
        # el ataque, a dos manos: agarra el báculo y se agacha (de 3/4), lo alza por delante de la cara echándose atrás (el
        # pecho a la cámara), lo descarga en un arco (de lado y de espaldas, inclinada) y el
        # cristal revienta contra el suelo; lo recoge y vuelve a apoyarse
        "ap": pose((27, 28), (28, 40), *PIES, (37, 40), None, sa=-1.57, aba=16, dos=6, fase=1, capa=1, cab=(0, 1)),
        "a0": pose((28, 25), (28, 38), (24, SUELO), (34, SUELO), (41, 32), None, sa=-1.7, aba=12, dos=5, llama=2, fase=2, capa=-1, ojos=1),
        "a1a": pose((29, 26), (28, 38), (24, SUELO), (35, SUELO), (39, 30), None, giro="lado", sa=-1.57, aba=12, dos=6, llama=2, fase=3, capa=-1),
        "a1": pose((31, 28), (28, 39), (23, SUELO), (36, SUELO), (41, 33), None, giro="espalda", sa=-0.5, aba=12, dos=6, llama=2, fase=0, capa=1, fal=-1),
        "a1b": pose((32, 30), (28, 40), (23, SUELO), (37, SUELO), (40, 33), None, giro="lado", sa=0.7, aba=4, dos=5, llama=0, fase=1, capa=2, fal=-1, ojos=2),
        "a2": pose((32, 30), (28, 40), (23, SUELO), (37, SUELO), (40, 34), None, giro="lado", sa=0.75, aba=4, dos=5, llama=0, fase=2, capa=1, ojos=1),
        "a3": pose((29, 27), (28, 39), (24, SUELO), (34, SUELO), (40, 37), None, sa=-1.3, aba=15, dos=6, fase=3, capa=-1),
        "a4": pose((28, 26), (28, 38), *PIES, (38, 39), (38, 33), suelo=APOYO, fase=0, capa=1),
        # Muro de runas: agarra el báculo con las dos manos, lo alza (de 3/4 y luego de lado) con las runas girando alrededor
        # del cristal, lo clava en el suelo inclinándose y el muro sale; se yergue mirándolo
        "h1p": pose((28, 27), (28, 39), *PIES, (37, 40), None, sa=-1.57, aba=17, dos=6, fase=1, ojos=1, cab=(0, 1)),
        "h1a": pose((29, 25), (28, 38), (24, SUELO), (33, SUELO), (41, 32), None, sa=-1.57, aba=14, dos=5, llama=2, fase=2, ojos=1, capa=-1),
        "h1b": pose((29, 25), (28, 38), (24, SUELO), (33, SUELO), (38, 26), None, giro="lado", sa=-1.57, aba=16, dos=6, llama=3, fase=0, ojos=2, cab=(0, -1), capa=-1),
        "h1c": pose((30, 29), (28, 40), (24, SUELO), (34, SUELO), (39, 38), None, giro="lado", suelo=(40, SUELO), dos=-4, llama=2, fase=1, ojos=2, capa=2, fal=-1),
        "h1d": pose((30, 28), (28, 39), (24, SUELO), (34, SUELO), (39, 37), None, giro="lado", suelo=(40, SUELO), dos=-4, fase=2, ojos=1, capa=1),
        "h1e": pose((28, 26), (28, 38), *PIES, (38, 39), (36, 29), suelo=APOYO, fase=3, ojos=1, capa=-1),
        "h1f": pose((28, 26), (28, 38), *PIES, (38, 39), (38, 33), suelo=APOYO, fase=0),
        # Égida: alza un poco el báculo con las dos manos inclinando la cabeza, lo clava, alza la mano libre abierta y la
        # cúpula crece desde los pies; la mano baja mientras se deshace
        "h2p": pose((28, 27), (28, 38), *PIES, (39, 38), (38, 32), sa=-1.57, aba=19, fase=1, cab=(0, 1)),
        "h2a": pose((28, 26), (28, 38), *PIES, (38, 39), (38, 33), suelo=APOYO, llama=2, fase=2, ojos=1, capa=1),
        "h2b": pose((28, 25), (28, 38), *PIES, (42, 25), (36, 35), sa=-1.57, aba=14, llama=2, fase=3, ojos=2, cab=(0, -1)),
        "h2c": pose((28, 24), (28, 38), *PIES, (40, 22), (37, 34), sa=-1.57, aba=14, llama=3, fase=0, ojos=2, cab=(0, -1), capa=-1),
        "h2d": pose((28, 25), (28, 38), *PIES, (40, 23), (37, 34), sa=-1.57, aba=14, llama=2, fase=1, ojos=1),
        "h2e": pose((28, 26), (28, 38), *PIES, (41, 36), (37, 33), sa=-1.57, aba=17, fase=2),
        "h2f": pose((28, 26), (28, 38), *PIES, (38, 39), (38, 33), suelo=APOYO, fase=3),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "umbral"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
