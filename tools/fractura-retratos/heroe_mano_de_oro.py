"""Mano de Oro en el tablero, dibujado a mano (27-dic-2026), con las reglas de la memoria feedback_heroes_tablero_animacion.

Del retrato: pelo negro revuelto, sonrisa torcida, ojos dorados, la bufanda oscura enrollada, la capa negra y el guantelete
de oro macizo. El usuario eligió que pelee con sable y guantelete: el guantelete va en el brazo de delante (el que da a la
cámara, como en el retrato reflejado) y el sable en la otra mano. Mercenario chulo: en reposo, el puño de oro en la cadera
y el sable bajo por delante. El ataque es un combo: tajo de sable (el pecho gira hacia nosotros) y remate con el puño de
oro (el tronco da la espalda), del que saltan monedas. Habilidades: Todo tiene un precio (lanza una moneda, la recoge, la
enseña y cierra el trato señalando) y Paga doble (alza el puño de oro y llueve oro).

Se llama desde tablero_heroes.mano_de_oro(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

CABEZA = [                     # el pelo revuelto de puntas, la cara morena con el ojo dorado y la sonrisa torcida
    "...//././/...",
    "..////////./.",
    ".///\\\\//////..",
    "/////\\\\////./.",
    ".///00/0000/.",
    "..//0000o00..",
    "..//00000ª9..",
    "..//0~~~009..",
    "...//0~009...",
    "....00009....",
]
BUFANDA = [                    # la bufanda enrollada al cuello (columna 5: el cuello)
    "..ĝĝĝĝĝĝ..",
    ".ĝĝĝĜĜĜĜğ.",
    "ĝĝĜĜĜĜĜğğ.",
    ".ĜĜğğğğğ..",
]
PUNTA_BUFANDA = ["ĝĜ.", "ĜĜğ", ".Ĝğ", ".ğğ", "..ğ"]
TORSO = [                      # columna 6: el eje. Jubón de cuero pardo, cinto con hebilla
    "....ĥĥĥĥ....",
    "...ĥĥĥĥĥĤ...",
    "..ĥĥĥĥĥĥĤĤ..",
    ".ĥĥĥĥĥĥĥĤĤħ.",
    ".ĥĥĥĥĥĥĤĤĤħ.",
    ".ĥĥĥĥĥĥĤĤĤħ.",
    ".ĥĥĥĥĥĤĤĤĤħ.",
    "..ĥĥĥĥĤĤĤħ..",
    "..@@@(@@@@..",
    "..ĥĥĥĥĤĤĤ...",
    "..ĥĥĥĤĤĤħ...",
    "..ĥĥĥĤĤħħ...",
]
TORSO_FRENTE = [               # el pecho hacia nosotros (columna 7)
    ".....ĥĥĥĥ.....",
    "....ĥĥĥĥĥĤ....",
    "..ĥĥĥĥĥĥĥĤĤĤ..",
    ".ĥĥĥĥĥĥĥĥĤĤĤħ.",
    ".ĥĥĥĥĥĥĥĤĤĤĤħ.",
    ".ĥĥĥĥĥĥĥĤĤĤĤħ.",
    ".ĥĥĥĥĥĥĤĤĤĤĤħ.",
    "..ĥĥĥĥĥĤĤĤĤħ..",
    "..@@@@(@@@@@..",
    "..ĥĥĥĥĥĤĤĤĤ...",
    "..ĥĥĥĥĤĤĤĤħ...",
    "...ĥĥĥĤĤĤħ....",
]
TORSO_ESPALDA = [              # de espaldas: la capa negra le cubre la espalda (columna 6)
    "....ĵĵĵĵ....",
    "...ĵĵĵĵĵĴ...",
    "..ĵĵĵĵĵĵĴĴ..",
    ".ĵĵĵĵĵĵĵĴĴķ.",
    ".ĵĵĵĵĵĵĴĴĴķ.",
    ".ĵĵĵĵĵĵĴĴĴķ.",
    ".ĵĵĵĵĵĴĴĴĴķ.",
    "..ĵĵĵĵĴĴĴķ..",
    "..@@@@@@@@..",
    "..ĵĵĵĵĴĴĴ...",
    "..ĵĵĵĴĴĴķ...",
    "..ĵĵĵĴĴķķ...",
]
CAPA = [                       # la capa negra que cuelga detrás, hasta la corva (columna 6: donde cuelga)
    "....ĵĵĴ", "...ĵĵĴĴ", "...ĵĵĴķ", "..ĵĵĴĴķ", "..ĵĵĴĴķ", ".ĵĵĴĵĴķ", ".ĵĵĴĵĴķ", ".ĵĴĴĵĴķ",
    "ĵĵĴĵĴķ.", "ĵĴĴĵĴķ.", "ĵĴĵĴķķ.", "Ĵ.ĴĴ.ķ.",
]
FALDON = [                     # los faldones del jubón, por encima de los muslos (columna 6)
    "..ĥĥĥĥĤĤ..", ".ĥĥĥĥĤĤĤħ.", ".ĥĥĥ..ĤĤħ.", "ĥĥĥ....Ĥħ.",
]
MUSLO = ["##@@@", "##@@@", "¬#@@@", "##@@@", "##@@@", "##@@@", "##@@@", "##@@@"]
GREBA = [".##@@", ".##@@", ".¬#@.", ".##@.", ".ŀŀĿ.", ".ŀŀĿ.", ".ŀŀĿ.", ".ŀŀĿ.", ".ŀŀĿĿ", ".ŀŀĿĿ"]
RODILLA = [".##@.", "##@@@", ".#@@."]
BOTA = ["ŀŀĿĿĿ..", "ŀŀŀĿĿĿĿ", "ĿĿĿĿĿĿĿ"]
PUNO_ORO = [".ĽĺĻ.", "ĽĺĺĻļ", "ĺĺĻĻļ", "ĻĻĻļļ", ".ļļļ."]
MANO_ORO_ABIERTA = ["ĺ.ĺ.ĺ", "ĺĺĺĺĺ", "ĽĺĺĻļ", "ĺĺĻĻļ", ".ļļļ."]
GUANTE = [".Ĥħ", "Ĥħħ", ".ħħ"]
OSCURO = {"ĥ": "Ĥ", "Ĥ": "ħ", "#": "@", "¬": "@", "ŀ": "Ŀ", "ĵ": "Ĵ", "Ĵ": "ķ"}

SECUENCIAS = {
    # en reposo, fanfarrón: apoyado en el sable clavado, lanza una moneda al aire y la recoge una y otra vez
    "reposo": [("idle", 220), ("i2", 120), ("i3", 160), ("i4", 200), ("i5", 160), ("i6", 120), ("i7", 220)],
    "paso": [("w1", 130), ("w1b", 110), ("w1c", 120), ("w1d", 110), ("w2", 130), ("w2b", 110), ("w2c", 120), ("w2d", 110)],
    "ataque": [("idle", 160), ("ap", 140), ("a0", 160), ("a1a", 60), ("a1", 80), ("a1b", 70), ("a1c", 60), ("a2", 160), ("a3", 120),
               ("a4", 130), ("a5", 150)],
    "todo tiene un precio": [("idle", 160), ("h1p", 150), ("h1a", 110), ("h1b", 200), ("h1c", 130), ("h1c2", 200), ("h1d", 240),
                             ("h1e", 240), ("h1e2", 150), ("h1f", 150)],
    "paga doble": [("idle", 160), ("h2p", 150), ("h2p2", 110), ("h2a", 190), ("h2b", 140), ("h2b2", 110), ("h2c", 280), ("h2c2", 160),
                   ("h2d", 240), ("h2e", 150)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a1c", "a3", "a4", "a5", "h1p", "h1c2", "h1d", "h1e", "h1e2", "h1f", "h2p", "h2p2", "h2b2", "h2c2", "h2d", "h2e"]

BRAZO = 8.0
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "ĝ": (70, 84, 72), "Ĝ": (46, 56, 48), "ğ": (30, 36, 32),            # la bufanda
        "ĥ": (112, 76, 50), "Ĥ": (80, 54, 36), "ħ": (52, 34, 24),            # el jubón de cuero
        "ĵ": (46, 42, 50), "Ĵ": (30, 28, 34), "ķ": (16, 14, 20),             # la capa negra
        "ĺ": (250, 212, 96), "Ļ": (214, 158, 52), "ļ": (148, 98, 30), "Ľ": (255, 242, 176),   # el oro
        "ŀ": (64, 46, 36), "Ŀ": (42, 30, 24),                                # las botas
    })
    ORO = ((255, 244, 184), (244, 204, 96), (196, 144, 52))
    ESTELA = ((236, 244, 250), (186, 208, 226))

    def rejilla(c, filas, x, y, pieza, mapa=None, onda=0.0):
        n = len(filas)
        for j, fila in enumerate(filas):
            dx = round(onda * j / max(1, n - 1)) if onda else 0
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x + i + dx, y + j, (mapa or {}).get(ch, ch), pieza)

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

    def brazo_oro(c, hombro, mano, fuera=False):
        """el brazo de delante: la manga de cuero hasta el codo y el guantelete de oro con sus láminas hasta la mano"""
        elige = (lambda x, y: -x) if fuera else (lambda x, y: y)
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, elige)[0]
        TH.miembro(c, hombro, codo, 4, "Ĥ", "ħ", "brazo_d", "ĥ")
        TH.miembro(c, codo, mano, 4.5, "Ļ", "ļ", "brazo_d", "ĺ")
        for k in (0.3, 0.55, 0.8):                                         # las láminas del guantelete
            x = codo[0] + (mano[0] - codo[0]) * k; y = codo[1] + (mano[1] - codo[1]) * k
            dx, dy = mano[0] - codo[0], mano[1] - codo[1]; L = math.hypot(dx, dy) or 1
            for t in (-1.5, -0.5, 0.5, 1.5): c.pon(x - dy / L * t, y + dx / L * t, "ļ", "brazo_d")
        c.pon(codo[0], codo[1] - 1, "Ľ", "brazo_d")                         # la cubierta del codo

    def brazo_atras(c, hombro, mano):
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, lambda x, y: y)[0]
        TH.miembro(c, hombro, codo, 4, "Ĥ", "ħ", "brazo_t", "Ĥ"); TH.miembro(c, codo, mano, 3.5, "Ĥ", "ħ", "brazo_t", "Ĥ")

    def sable(c, m, a, L=19, pieza="arma"):
        """el sable: hoja curva de acero (se curva hacia el filo), la guarda de latón con el arco que protege los nudillos"""
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in range(3, L):
            cur = (k / L) ** 2 * 2.2
            x, y = m[0] + ux * k + vx * cur, m[1] + uy * k + vy * cur
            c.pon(x, y, "[" if k < L - 1 else "]", pieza); c.pon(x - vx, y - vy, ";" if k < L - 2 else "]", pieza)
        for t in range(-2, 3): c.pon(m[0] + ux * 2 + vx * t, m[1] + uy * 2 + vy * t, "(", pieza)
        for k in range(-1, 3): c.pon(m[0] + ux * k + vx * 2, m[1] + uy * k + vy * 2, "¿", pieza)    # el arco de los nudillos
        c.pon(m[0] - ux * 2, m[1] - uy * 2, "(", pieza)
        cur = 2.2
        return (m[0] + ux * L + vx * cur, m[1] + uy * L + vy * cur)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (255, 200, 80), TH.EQ); c.fuerte = ("brazo", "mano", "arma", "pierna_d"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("arma", "brazo_d", "mano_d", "brazo_t_delante", "mano_t_delante"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "lado")
        dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0)
        hx, hy = round(cue[0]) - 6 + cab[0], round(cue[1]) - 10 + cab[1]
        cizalla(c, CAPA, 6, (cue[0] - 2, cue[1] + 2), (cue[0] - 4 - P["vuelo"] + fal, cad[1] + 9), "capa")
        estela_barrida(c, f)
        delante_t = P.get("sable_delante", False)          # el sable por delante del cuerpo (al tajar de frente)
        pierna(c, (cad[0] - 1, cad[1]), P["rt"], P["pt"], "pierna_t", True)
        encima_s = P.get("sable_encima", False)           # el brazo por detrás pero la mano y el sable por delante (apoyado)
        if not delante_t:
            brazo_atras(c, ht, mt)
            if not encima_s:
                rejilla(c, GUANTE, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t")
                P["punta"] = sable(c, mt, P["sa"], P.get("largo", 19))
        T, eje = {"lado": (TORSO, 6), "frente": (TORSO_FRENTE, 7), "espalda": (TORSO_ESPALDA, 6)}[giro]
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        pierna(c, (cad[0] + 1, cad[1]), P["rd"], P["pd"], "pierna_d", False)
        cizalla(c, FALDON, 5, (cad[0], cad[1] - 1), (cad[0] + fal, cad[1] + 4), "faldon")
        rejilla(c, CABEZA, hx, hy, "cabeza")
        rejilla(c, PUNTA_BUFANDA, round(cue[0]) - 7 + P.get("onda", 0), round(cue[1]) + 1, "bufanda", onda=P.get("onda", 0))
        rejilla(c, BUFANDA, round(cue[0]) - 5, round(cue[1]) + max(0, cab[1]), "bufanda")   # bajo la barbilla, sin pisarla
        if delante_t:
            brazo_atras(c, ht, mt); rejilla(c, GUANTE, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t_delante")
            P["punta"] = sable(c, mt, P["sa"], P.get("largo", 19))
        if encima_s and not delante_t:
            P["punta"] = sable(c, mt, P["sa"], P.get("largo", 19)); rejilla(c, GUANTE, round(mt[0]) - 1, round(mt[1]) - 2, "mano_t_apoyada")
        brazo_oro(c, hd, md, fuera=P.get("jarras", False))
        rejilla(c, MANO_ORO_ABIERTA if P.get("abierta") else PUNO_ORO, round(md[0]) - 2, round(md[1]) - 2, "mano_d")
        cabp = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cabp); x1 = max(x for x, _ in cabp); y0 = min(y for _, y in cabp); y1 = max(y for _, y in cabp)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        efectos(c, P, f)
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:                                   # la estela, solo por detrás de la figura
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue                                        # la estela maciza: sin transparencias ni ruido
            if al > hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    # la estela del tajo de sable: el área que barre la hoja desde el fotograma anterior (la mano de atrás lleva el sable)
    BARRIDO = {"a1a": ("a0", 150), "a1": ("a1a", 190)}
    PUNO_RASTRO = {"a1c": ("a1b", 170), "a2": ("a1c", 200)}            # el puño de oro deja un rastro dorado al salir
    def estela_barrida(c, f):
        if f in PUNO_RASTRO:
            ant, alfa = PUNO_RASTRO[f]; h0, h1 = POSES[ant]["md"], POSES[f]["md"]
            n = int(math.dist(h0, h1) * 2) + 4
            for i in range(n):
                t = i / n; x = h0[0] + (h1[0] - h0[0]) * t; y = h0[1] + (h1[1] - h0[1]) * t
                for d in (-1, 0, 1): c.tras.append((round(x), round(y + d), ORO[1] if d == 0 else ORO[2], int(alfa * (0.15 + 0.85 * t))))
        if f not in BARRIDO: return
        ant, alfa = BARRIDO[f]; A, B = POSES[ant], POSES[f]
        a0, a1 = A["sa"], B["sa"]
        while a1 - a0 > math.pi: a0 += 2 * math.pi
        while a0 - a1 > math.pi: a1 += 2 * math.pi
        h0, h1, L = A["mt"], B["mt"], B.get("largo", 19)
        n = int(abs(a1 - a0) * L * 1.6 + math.dist(h0, h1) * 2) + 12
        for i in range(n):
            t = i / n; a = a0 + (a1 - a0) * t; h = (h0[0] + (h1[0] - h0[0]) * t, h0[1] + (h1[1] - h0[1]) * t)
            for k in range(int(L * 0.55), L):
                c.tras.append((round(h[0] + math.cos(a) * k), round(h[1] + math.sin(a) * k), ESTELA[0] if k > L * 0.78 else ESTELA[1], int(alfa * (0.1 + 0.9 * t))))

    def efectos(c, P, f):
        md, mt, cad = P["md"], P["mt"], P["cad"]
        if "moneda" in P:                                                 # la moneda del reposo, girando en el aire
            dx, dy, cara = P["moneda"]; EF.monedas(c, [(md[0] + dx, md[1] + dy)], cara)
        if f == "a2":                                                    # el puñetazo de oro: estallido dorado y monedas
            EF.impacto(c, md[0] + 3, md[1], 6, cols=ORO); EF.monedas(c, [(md[0] + 6, md[1] - 4), (md[0] + 8, md[1] + 2), (md[0] + 4, md[1] + 5)], 1)
            EF.velocidad(c, (md[0] - 3, md[1]), math.pi, 6, 2, col=ORO[1])
        if f == "a3":
            EF.monedas(c, [(md[0] + 9, md[1] + 3), (md[0] + 11, md[1] + 8), (md[0] + 6, md[1] + 10)], 2)
            TH.motas(c, (md[0] + 6, md[1]), 5, 5, cols=ORO, semilla=3, sube=2)
        if f == "a4":
            EF.monedas(c, [(md[0] + 10, SU - 2), (md[0] + 6, SU - 1)], 3)
        # Todo tiene un precio: la moneda sube girando, cae, la recoge, la enseña y cierra el trato señalando
        if f == "h1a": EF.monedas(c, [(md[0] + 1, md[1] - 10)], 1)
        if f == "h1b": EF.monedas(c, [(md[0] + 1, md[1] - 16)], 2); EF.fx(c, md[0] + 1, md[1] - 12, ORO[0], 140)
        if f == "h1c": EF.monedas(c, [(md[0], md[1] - 3)], 3)
        if f == "h1d":
            EF.brillo(c, (md[0] + 1, md[1]), 3, ORO[0], 240)
            for k in range(4): EF.fx(c, md[0] + 4 + k * 3, md[1] + k * 4, ORO[1], 220 - k * 30)       # el oro va hacia allí
            TH.aro(c, 58, SU, 7, 2, cols=ORO, alfa=200)
        if f == "h1e":
            TH.aro(c, 58, SU, 12, 2.8, cols=ORO, alfa=220); TH.motas(c, (58, SU - 5), 9, 8, cols=ORO, semilla=5, sube=7)
            EF.monedas(c, [(55, SU - 2), (61, SU - 1)], 2)
        if f == "h1f": TH.aro(c, 58, SU, 15, 3, cols=ORO, alfa=110)
        # Paga doble: el puño de oro en alto se abre y llueve oro sobre los suyos
        if f == "h2p": EF.brillo(c, (md[0], md[1]), 2.5, ORO[1], 190)
        if f == "h2a": EF.brillo(c, (md[0], md[1] - 1), 4, ORO[0], 240)
        if f == "h2b":
            for k in range(6):
                a_ = -math.pi / 2 + (k - 2.5) * 0.35
                EF.monedas(c, [(md[0] + math.cos(a_) * (5 + k % 2 * 3), md[1] - 3 + math.sin(a_) * (5 + k % 2 * 3))], k)
        if f in ("h2c", "h2d"):
            rnd = random.Random(7 if f == "h2c" else 8)
            n = 14 if f == "h2c" else 8
            for k in range(n):
                x = cad[0] - 22 + rnd.randint(0, 46); y = (SU - 40 + rnd.randint(0, 34)) if f == "h2c" else SU - 1 - rnd.randint(0, 3)
                EF.monedas(c, [(x, y)], k)
            TH.aro(c, cad[0] + 2, SU, 24 if f == "h2c" else 28, 5, cols=ORO, alfa=220 if f == "h2c" else 120)
            if f == "h2d": TH.motas(c, (cad[0] + 2, SU - 6), 10, 22, cols=ORO, semilla=9, sube=10)
        if f == "h2e": TH.motas(c, (cad[0] + 2, SU - 12), 6, 22, cols=ORO, semilla=10, sube=14)

    def pose(cue, cad, rt, pt, rd, pd, mt, md, sa, **k):
        P = dict(cue=cue, cad=cad, rt=rt, pt=pt, rd=rd, pd=pd, mt=mt, md=md, sa=sa, vuelo=1)
        P.update(k); return P
    V = ((22, 47), (19, 57), (32, 47), (35, 57))
    B = ((21, 47), (16, 57), (34, 47), (38, 57))
    POSES = {
        # en reposo, fanfarrón: echado atrás, el mentón alto, el sable suelto en la mano de atrás con la punta hacia el suelo
        # por detrás de él (el sable va siempre por detrás del cuerpo: está en el brazo de atrás); con el guantelete lanza una
        # moneda al aire, la sigue con la mirada y la recoge (la bufanda y la capa ondean)
        "idle": pose((26, 22), (27, 36), *V, (24, 38), (36, 32), 2.2, largo=18, moneda=(0, -3, 0)),
        "i2": pose((26, 22), (27, 36), *V, (24, 38), (37, 30), 2.2, largo=18, abierta=True, moneda=(0, -8, 1), cab=(0, -1), onda=-1),
        "i3": pose((26, 21), (27, 36), *V, (24, 38), (37, 31), 2.2, largo=18, abierta=True, moneda=(0, -14, 2), cab=(1, -2), vuelo=2, onda=-1),
        "i4": pose((26, 21), (27, 36), *V, (24, 38), (37, 31), 2.2, largo=18, abierta=True, moneda=(0, -16, 3), cab=(1, -2), vuelo=2, fal=-1),
        "i5": pose((26, 21), (27, 36), *V, (24, 38), (37, 31), 2.2, largo=18, abierta=True, moneda=(0, -10, 0), cab=(0, -1), vuelo=2, fal=-1),
        "i6": pose((26, 22), (27, 36), *V, (24, 38), (36, 33), 2.2, largo=18, moneda=(0, -3, 1), onda=1),
        "i7": pose((26, 22), (27, 36), *V, (24, 38), (36, 32), 2.2, largo=18, moneda=(0, -3, 2), onda=1, fal=1),
        # el paso: confiado, los cuatro tiempos por pie; el sable y el puño de oro se mecen al revés que las piernas
        "w1": pose((29, 22), (27, 36), (20, 47), (16, 57), (35, 46), (39, 57), (31, 37), (36, 36), 0.95, vuelo=2, onda=-1),
        "w1b": pose((29, 24), (27, 38), (21, 48), (17, 57), (34, 48), (38, 57), (31, 39), (36, 38), 1.0, vuelo=2, fal=1, onda=-1),
        "w1c": pose((28, 21), (28, 35), (26, 46), (25, 53), (30, 46), (30, 57), (33, 36), (34, 35), 0.9, vuelo=3, fal=-1, onda=-2),
        "w1d": pose((28, 21), (28, 35), (31, 45), (34, 54), (27, 47), (23, 57), (35, 36), (32, 35), 0.85, vuelo=3, fal=-2, onda=-2),
        "w2": pose((29, 22), (29, 36), (33, 46), (37, 57), (22, 47), (18, 57), (36, 37), (31, 36), 0.85, vuelo=2, onda=-1),
        "w2b": pose((29, 24), (29, 38), (32, 48), (36, 57), (23, 48), (19, 57), (36, 39), (31, 38), 0.9, vuelo=2, fal=1, onda=-1),
        "w2c": pose((28, 21), (28, 35), (30, 46), (30, 57), (27, 46), (26, 53), (34, 36), (33, 35), 0.92, vuelo=3, fal=-1, onda=-2),
        "w2d": pose((28, 21), (28, 35), (27, 47), (23, 57), (31, 45), (34, 54), (32, 36), (35, 35), 0.95, vuelo=3, fal=-2, onda=-2),
        # el combo: lleva el sable atrás (el tronco de espaldas, el puño de oro en guardia), tajo de frente que barre por
        # delante, y remate con el puño de oro tendido del todo (de espaldas); las monedas saltan y vuelve a la chulería
        "ap": pose((27, 22), (27, 36), *B, (22, 36), (39, 31), 2.4, giro="espalda", vuelo=1, cab=(-1, 0)),
        "a0": pose((26, 23), (27, 37), *B, (19, 34), (39, 30), 2.9, giro="espalda", vuelo=1, fal=1),
        "a1a": pose((28, 22), (28, 36), *B, (38, 34), (18, 31), 0.9, giro="frente", vuelo=3, onda=-1),
        "a1": pose((29, 22), (28, 36), (21, 47), (15, 57), (36, 46), (40, 57), (46, 31), (16, 33), 0.1, giro="frente", vuelo=4, onda=-2, fal=-1),
        "a1b": pose((29, 22), (28, 36), (21, 47), (16, 57), (36, 46), (40, 57), (40, 33), (29, 35), 0.6, vuelo=4, onda=-2, fal=-1),
        "a1c": pose((30, 22), (29, 37), (21, 48), (15, 57), (37, 46), (41, 57), (24, 35), (44, 28), 0.85, giro="espalda", vuelo=5, onda=-2, fal=-2),
        "a2": pose((31, 23), (29, 37), (21, 48), (14, 57), (38, 46), (42, 57), (22, 35), (51, 27), 0.9, giro="espalda", vuelo=6, onda=-3, fal=-2, cab=(1, 0)),
        "a3": pose((31, 23), (29, 37), (21, 48), (14, 57), (38, 46), (42, 57), (22, 36), (50, 28), 0.95, giro="espalda", vuelo=5, onda=-2, fal=-1),
        "a4": pose((29, 22), (28, 36), (21, 47), (17, 57), (35, 47), (38, 57), (30, 37), (39, 33), 0.9, vuelo=3, onda=0, fal=1),
        "a5": pose((28, 22), (27, 36), *V, (32, 37), (33, 38), 0.9, vuelo=2, onda=1),
        # Todo tiene un precio: la moneda en la mano de oro, la lanza al aire, la mira subir, la recoge (las rodillas
        # acusan), la enseña reluciente y señala al frente (el oro va hacia la criatura), y vuelve a ponerse en jarras
        "h1p": pose((27, 22), (27, 36), *V, (33, 37), (37, 31), 0.9, vuelo=1),
        "h1a": pose((27, 21), (27, 36), *V, (33, 37), (39, 28), 0.9, abierta=True, cab=(1, -1), vuelo=2),
        "h1b": pose((27, 21), (27, 36), *V, (33, 37), (38, 29), 0.9, abierta=True, cab=(0, -2), vuelo=2),
        "h1c": pose((27, 23), (27, 37), (22, 48), (19, 57), (32, 48), (35, 57), (33, 38), (37, 32), 0.9, vuelo=1, fal=1),
        "h1c2": pose((27, 22), (27, 36), *V, (33, 37), (38, 30), 0.9, abierta=True, vuelo=1, cab=(0, 0)),
        "h1d": pose((28, 22), (28, 36), (21, 47), (17, 57), (34, 46), (37, 57), (32, 37), (45, 27), 0.9, abierta=True, vuelo=3, onda=-1, cab=(1, 0)),
        "h1e": pose((28, 22), (28, 36), (21, 47), (17, 57), (34, 46), (37, 57), (32, 37), (45, 28), 0.9, vuelo=2, onda=0),
        "h1e2": pose((28, 22), (27, 36), (22, 47), (18, 57), (33, 47), (36, 57), (33, 37), (39, 33), 0.9, vuelo=1, fal=1),
        "h1f": pose((27, 22), (27, 36), *V, (33, 37), (33, 38), 0.9, vuelo=1, fal=1),
        # Paga doble: baja el centro de gravedad con el puño de oro al pecho, lo alza del todo (brilla), lo abre y saltan las
        # monedas, de frente con el sable abierto al lado llueve oro sobre los suyos, se ríe en jarras y vuelve
        "h2p": pose((27, 24), (27, 38), (22, 48), (18, 57), (32, 48), (36, 57), (33, 38), (36, 34), 0.9, vuelo=1, cab=(0, 1)),
        "h2p2": pose((27, 22), (27, 37), *V, (33, 37), (40, 22), 0.9, vuelo=1, cab=(0, 0)),
        "h2a": pose((27, 21), (27, 36), *V, (33, 37), (39, 13), 0.9, vuelo=2, cab=(0, -1), onda=-1),
        "h2b": pose((27, 20), (27, 36), *V, (33, 37), (39, 12), 0.9, abierta=True, vuelo=3, onda=-2, cab=(0, -1)),
        "h2b2": pose((27, 21), (27, 36), (21, 47), (17, 57), (33, 47), (37, 57), (36, 34), (44, 26), 0.5, abierta=True, vuelo=3, cab=(0, -1)),
        "h2c": pose((27, 21), (27, 36), (20, 47), (16, 57), (34, 47), (38, 57), (41, 33), (14, 28), 0.3, giro="frente", abierta=True, vuelo=3, fal=-1),
        "h2c2": pose((27, 22), (27, 36), (21, 47), (17, 57), (33, 47), (37, 57), (37, 35), (20, 34), 0.6, giro="frente", vuelo=2, fal=1),
        "h2d": pose((27, 22), (27, 36), *V, (33, 37), (33, 38), 0.9, cab=(-1, -1), vuelo=2),
        "h2e": pose((27, 22), (27, 36), *V, (33, 37), (33, 38), 0.9, vuelo=1, fal=1),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "mano_de_oro"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
