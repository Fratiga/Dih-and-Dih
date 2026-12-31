"""Maese Croacio Verruguilla en el tablero, dibujado a mano (28-dic-2026), con las reglas de la memoria
feedback_heroes_tablero_animacion (3/4 de cuerpo entero, la cabeza gira con el tronco, codos medidos, intermedios entre
poses, efectos por fases y personalidad).

Del retrato: hombre sapo pequeño y rechoncho, de piel verde con verrugas, la máscara de médico de la peste con su pico, las
gafas de latón de lentes verdes sobre la frente, la levita morada oscura con botones dorados, el maletín de ampollas y el
matraz de líquido verde que burbujea. Alquimista a distancia (alcance 2): lanza un frasco que estalla en ácido. Habilidades:
Triaca (descorcha el frasco y rocía una lluvia sanadora en círculo, como en el juego) y Miasma (estampa una ampolla oscura
contra el suelo y sale una nube venenosa). Anda contoneándose como un sapo; en reposo examina su matraz.

Se llama desde tablero_heroes.humores(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

CARA = [                       # a 3/4 hacia la derecha: las gafas sobre la frente y el pico de la máscara hacia abajo y delante
    "..ťŬŬť..ŬŬť...",
    ".ťŬŮůŬťŬŮůŬť..",
    "ťţŬůůŬŭŭůůŬţť.",
    "ťţţŬŬţţţŬŬţţť.",
    "ťţţţǎǎǎţţţţţť.",
    "ťţţǎǎǎǎǎǎţţţť.",
    ".ťţţǎǎǎǎǎǎǎţť.",
    ".ťţţţǍǎǎǎǎǎǒ..",
    "..ťţţţǍǍǎǎǒ...",
    "...ťťţţţǍǒ....",
]
CARA_PERFIL = [                # de perfil (tronco de lado): el pico largo hacia delante, una lente
    "....ťŬŬŬť.....",
    "...ťŬŮůůŬť....",
    "..ťţŬůůůŬŭť...",
    ".ťţţţŬŬŬţţť...",
    ".ťţţţţţţǎǎǎ...",
    "ťţţţţţǎǎǎǎǎǎ..",
    "ťţţţţţǍǎǎǎǎǎǎ.",
    ".ťţţţţǍǍǎǎǎǎǒ.",
    "..ťţţţţǍǍǒǒ...",
    "...ťťťţţť.....",
]
CARA_ESPALDA = [               # de espaldas: la nuca verde con las verrugas y la correa de las gafas
    "...ťŭŭŭŭť.....",
    "..ťţŭŭŭŭţť....",
    ".ťţţţţţţţţť...",
    "ťţţŤţţţŤţţţť..",
    "ťţţţţţţţţţţť..",
    "ťţŤţţţţŤţţţǎ..",
    ".ťţţţţţţţţǍǎ..",
    ".ťţţţŤţţţţǍ...",
    "..ťţţţţţţť....",
    "...ťťťťťť.....",
]
TORSO = [
    "...ŰŰŰŰŰűű....",
    "..ŰŰŰŰŰŰűűű...",
    ".ŰŰŰŰŰŰŰűűűű..",
    ".ŰŰŰŰŰŰ(űűűŲŲ.",
    ".ŰŰŰŰŰŰŰűűűŲŲ.",
    ".ŰŰŰŰŰŰ(űűűŲŲ.",
    ".ŰŰŰŰŰŰŰűűűŲŲ.",
    ".ŰŰŰŰŰŰ(űűŲŲ..",
    ".ŰŰŰŰŰŰŰűűŲŲ..",
    "..ŰŰŰŰŰűűŲŲ...",
]
TORSO_FRENTE = [
    "....ŰŰŰŰŰűűű....",
    "...ŰŰŰŰŰŰűűűű...",
    ".ŰŰŰŰŰŰŰŰűűűűű..",
    ".ŰŰŰŰŰŰŰ(űűűűŲŲ.",
    ".ŰŰŰŰŰŰŰŰűűűűŲŲ.",
    ".ŰŰŰŰŰŰŰ(űűűűŲŲ.",
    ".ŰŰŰŰŰŰŰŰűűűűŲŲ.",
    ".ŰŰŰŰŰŰŰ(űűűŲŲ..",
    ".ŰŰŰŰŰŰŰŰűűűŲŲ..",
    "..ŰŰŰŰŰŰűűŲŲŲ...",
]
TORSO_ESPALDA = [
    "...ŰŰŰŰŰűű....",
    "..ŰŰŰŰŰŰűűű...",
    ".ŰŰŰŰŰŰűűűűű..",
    ".ŰŰŰŰŰŰűűűűŲŲ.",
    ".ŰŰŰŰŰűűűűűŲŲ.",
    ".ŰŰŰŰŰűűűűűŲŲ.",
    ".ŰŰŰŰŰűűűűűŲŲ.",
    ".ŰŰŰŰŰűűűűŲŲ..",
    ".ŰŰŰŰŰűűűŲŲŲ..",
    "..ŰŰŰŰűűŲŲŲ...",
]
FALDON = ["..ŰŰŰűűű..", ".ŰŰŰŰűűűŲ.", ".ŰŰŰ..űűŲ.", "ŰŰŰ....űŲ."]
MUSLO = ["ţţŢŢ", "ţţŢŢ", "ţţŢŢ", "ţŢŢť", "ţŢŢť"]                       # las ancas verdes, cortas
GREBA = [".ţŢŢ", ".ţŢť", ".ţŢť", ".ţŢť", ".ţŢť", ".ţŢť"]
RODILLA = [".ţŢ.", "ţţŢŢ", ".ŢŢ."]
PIE = ["ţţŢŢ...", "ţţţŢŢŢ.", "ťťťťťťť"]                                # el pie palmeado de sapo
MANO = ["ţ.ţ", "ţţŢ", ".ŢŢ"]                                          # la mano de tres dedos
MALETIN = [".ŭŭŭ.", "ŭŬŬŬŭ", "ŭŬ(Ŭŭ", "ŭŬŬŬŭ", "ŭŭŭŭŭ"]                # el maletín de ampollas, a la cadera
OSCURO = {"Ű": "ű", "ű": "Ų", "ţ": "Ţ", "Ţ": "ť"}

SECUENCIAS = {
    # en reposo examina el matraz: lo alza, lo mira (las burbujas suben), lo inclina y lo vuelve a mirar
    "reposo": [("idle", 240), ("i2", 200), ("i3", 240), ("i4", 200), ("i5", 240), ("i6", 200)],
    # contoneándose como un sapo: el cuerpo se mece a los lados y baja en cada apoyo
    "paso": [("w1", 140), ("w1b", 120), ("w1c", 130), ("w2", 140), ("w2b", 120), ("w2c", 130)],
    "ataque": [("idle", 180), ("ap", 150), ("a0", 180), ("a1a", 70), ("a1", 90), ("a1b", 90), ("a2", 160), ("a3", 150), ("a4", 140)],
    "triaca": [("idle", 180), ("h1p", 160), ("h1q", 120), ("h1a", 200), ("h1b", 160), ("h1c", 280), ("h1d", 260), ("h1e", 160)],
    "miasma": [("idle", 180), ("h2p", 160), ("h2a", 180), ("h2q", 80), ("h2b", 120), ("h2c", 260), ("h2d", 280), ("h2e", 220)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "w1b", "w1c", "w2b", "w2c", "ap", "a1a", "a1b", "a3", "a4",
         "h1p", "h1q", "h1d", "h1e", "h2p", "h2q", "h2d", "h2e"]

BRAZO = 7.0
GIRO_BASE = "frente"
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "ţ": (112, 172, 82), "Ţ": (76, 126, 54), "ť": (46, 82, 34), "Ť": (152, 196, 106),      # la piel de sapo
        "ǎ": (232, 216, 178), "Ǎ": (190, 170, 132), "ǒ": (140, 118, 88),                       # el pico de la máscara
        "Ŭ": (198, 142, 62), "ŭ": (140, 96, 42), "Ů": (130, 236, 130), "ů": (60, 150, 72),     # las gafas de latón
        "Ű": (82, 72, 88), "ű": (58, 50, 64), "Ų": (36, 30, 42),                               # la levita morada
        "ų": (196, 244, 196), "Ŵ": (96, 214, 96), "ŵ": (104, 72, 46), "Ŷ": (150, 90, 190),     # cristal, verde, corcho, morado
    })
    VERDE = ((214, 255, 190), (120, 226, 110), (54, 150, 70))
    ACIDO = ((226, 255, 160), (150, 230, 60), (80, 150, 30))
    MIASMA = ((180, 150, 210), (120, 90, 160), (70, 54, 96))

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
        rejilla(c, PIE, round(pie[0]) - 2, round(pie[1]), pieza, mp)

    def brazo(c, hombro, mano, pieza, oscura):
        cl, cm, cs = ("ű", "Ų", "Ų") if oscura else ("Ű", "ű", "Ų")
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, lambda x, y: y)[0]
        TH.miembro(c, hombro, codo, 4, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 3.5, cm, cs, pieza, cl)

    def matraz(c, m, pieza="matraz", liquido="Ŵ", inclina=0, corcho=True):
        """el matraz en la mano: cuello con corcho, panza redonda de cristal con el líquido y su brillo"""
        x, y = round(m[0]) + inclina, round(m[1]) - 4
        filas = [".ŵ." if corcho else ".ų.", ".ų.", "ųŴų", "ŴŴŴ", ".Ŵ."]
        for j, f in enumerate(filas):
            for i, ch in enumerate(f):
                if ch == ".": continue
                c.pon(x - 1 + i + (inclina * (4 - j)) // 4, y + j, liquido if ch == "Ŵ" else ch, pieza)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (130, 236, 130), TH.EQ); c.fuerte = ("brazo", "mano", "pierna_d", "matraz"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "mano_d", "matraz"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "frente"); fase = P.get("fase", 0)
        dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0)
        hx, hy = round(cue[0]) - 7 + cab[0], round(cue[1]) - 10 + cab[1]
        if giro == "frente":                              # a 3/4: la pierna cercana (delante) a la izquierda
            (rt, pt), (rd, pd) = sorted([(P["rt"], P["pt"]), (P["rd"], P["pd"])], key=lambda q: -q[1][0])
            cad_t, cad_d = (cad[0] + 2, cad[1]), (cad[0] - 2, cad[1])
        else:
            rt, pt, rd, pd = P["rt"], P["pt"], P["rd"], P["pd"]; cad_t, cad_d = (cad[0] - 1, cad[1]), (cad[0] + 1, cad[1])
        pierna(c, cad_t, rt, pt, "pierna_t", True)
        brazo(c, ht, mt, "brazo_t", True); rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t", OSCURO)
        if P.get("frasco_t"): matraz(c, mt, "matraz_t", P["frasco_t"], P.get("inclina", 0), P.get("corcho", True))
        T, eje = {"lado": (TORSO, 7), "frente": (TORSO_FRENTE, 8), "espalda": (TORSO_ESPALDA, 7)}[giro]
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        rejilla(c, MALETIN, round(cad[0]) + (3 if giro == "frente" else -7), round(cad[1]) - 3, "maletin")
        pierna(c, cad_d, rd, pd, "pierna_d", False)
        cizalla(c, FALDON, 5, (cad[0], cad[1] - 1), (cad[0] + fal, cad[1] + 3), "faldon")
        cara = {"frente": CARA, "lado": CARA_PERFIL, "espalda": CARA_ESPALDA}[giro]       # la cabeza gira con el tronco
        rejilla(c, cara, hx, hy, "cabeza")
        brazo(c, hd, md, "brazo_d", False); rejilla(c, MANO, round(md[0]) - 1, round(md[1]) - 1, "mano_d")
        if P.get("frasco", "Ŵ"): matraz(c, md, "matraz", P.get("frasco", "Ŵ"), P.get("inclina", 0), P.get("corcho", True))
        cabp = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cabp); x1 = max(x for x, _ in cabp); y0 = min(y for _, y in cabp); y1 = max(y for _, y in cabp)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        efectos(c, P, f)
        return c.imagen()

    def frasco_vuela(c, x, y, giro_, liquido):
        """el frasco en el aire, girando, con gotas que se escapan"""
        filas = [[".ŵ.", ".ų.", "ųŴų", "ŴŴŴ"], ["ŵų..", ".ųŴ.", ".ŴŴŴ", "..Ŵ."]][giro_ % 2]
        for j, fl in enumerate(filas):
            for i, ch in enumerate(fl):
                if ch != ".": c.pon(x - 1 + i, y - 2 + j, liquido if ch == "Ŵ" else ch, "frasco_vuela")

    def burbujas(c, x, y, n, fase, cols, alto=8):
        for k in range(n):
            yy = y - ((fase * 3 + k * 5) % alto); xx = x + math.sin(k * 1.7 + fase) * 1.5
            EF.fx(c, xx, yy, cols[k % 2], 220); EF.fx(c, xx + 1, yy, cols[2], 120)

    def nube(c, cx, cy, r, n, semilla, cols, fuerza=200):
        rnd = random.Random(semilla)
        for k in range(n):
            a_ = rnd.random() * math.tau; d = rnd.random() * r
            EF.humo(c, (cx + math.cos(a_) * d, cy + math.sin(a_) * d * 0.5), 2.4 + rnd.random() * 1.6, semilla=semilla + k, cols=cols, fuerza=fuerza)

    def efectos(c, P, f):
        md, mt, cad, fase = P["md"], P["mt"], P["cad"], P.get("fase", 0)
        if f in ("idle", "i2", "i3", "i4", "i5", "i6", "w1", "w1b", "w1c", "w2", "w2b", "w2c"):
            burbujas(c, md[0], md[1] - 6, 3, fase, VERDE, 6)                # el matraz siempre burbujea
        # el ataque: saca el frasco del maletín, lo agita (burbujea fuerte), lo lanza en arco y revienta en ácido
        if f == "a0": burbujas(c, md[0], md[1] - 6, 5, fase, ACIDO, 9)
        if f == "ap": EF.brillo(c, (md[0], md[1] - 3), 2, ACIDO[0], 160)
        if f == "a1a": frasco_vuela(c, md[0] + 4, md[1] - 6, 0, "Ŵ")
        if f == "a1":
            frasco_vuela(c, 50, 18, 1, "Ŵ")
            for k in range(4): EF.fx(c, 46 - k * 2, 21 + k, ACIDO[1], 200 - k * 35)
        if f == "a1b":
            frasco_vuela(c, 60, 34, 0, "Ŵ")
            for k in range(4): EF.fx(c, 57 - k * 2, 30 - k, ACIDO[1], 200 - k * 35)
        if f == "a2":
            X, Y = 62, SU - 2
            EF.impacto(c, X, Y - 2, 6, cols=ACIDO); nube(c, X, Y - 4, 7, 6, 3, ACIDO)
            for k in range(8):                                             # las salpicaduras
                a_ = -math.pi + k * math.pi / 7; EF.fx(c, X + math.cos(a_) * 9, Y - 3 + math.sin(a_) * 6, ACIDO[k % 2], 230)
            for k in range(3): EF.fx(c, X - 4 + k * 4, Y - 8 - k % 2, (220, 250, 255), 230)    # cristales
        if f == "a3":
            nube(c, 62, SU - 5, 9, 7, 11, ACIDO, 150); burbujas(c, 62, SU - 2, 5, fase, ACIDO, 10)
            for k in range(5): EF.fx(c, 56 + k * 3, SU - 1, ACIDO[2], 200)    # el charco de ácido
        if f == "a4":
            for k in range(4): EF.fx(c, 57 + k * 3, SU - 1, ACIDO[2], 150)
        # Triaca: descorcha (el corcho salta), alza el frasco, lo agita, rocía la lluvia sanadora en círculo y los suyos
        # se curan (cruces verdes que suben)
        if f == "h1q":
            EF.fx(c, mt[0] + 1, mt[1] - 4, (104, 72, 46), 255); EF.fx(c, mt[0] + 2, mt[1] - 5, (150, 110, 70), 220)   # el corcho que salta
            EF.brillo(c, (md[0], md[1] - 6), 2.5, VERDE[0], 200)
        if f == "h1a": burbujas(c, mt[0], mt[1] - 6, 6, fase, VERDE, 10); EF.brillo(c, (mt[0], mt[1] - 5), 3, VERDE[0], 210)
        if f == "h1b":
            burbujas(c, mt[0], mt[1] - 6, 8, fase, VERDE, 12)
            for k in range(6): EF.fx(c, mt[0] + math.cos(k + fase) * 5, mt[1] - 7 + math.sin(k + fase) * 3, VERDE[0], 220)
        if f in ("h1c", "h1d"):
            fuerte = f == "h1c"
            for k in range(14 if fuerte else 9):                           # la lluvia sanadora cae en círculo
                a_ = k / (14 if fuerte else 9) * math.tau; r = 16 if fuerte else 22
                x = cad[0] + 2 + math.cos(a_) * r; y = SU - 10 + math.sin(a_) * 4 - (6 if fuerte else 0)
                EF.fx(c, x, y, VERDE[0], 230); EF.fx(c, x, y + 1, VERDE[1], 180); EF.fx(c, x, y + 3, VERDE[1], 120)
            TH.aro(c, cad[0] + 2, SU, 18 if fuerte else 24, 4.5, cols=VERDE, alfa=220 if fuerte else 150)
            for (dx, dy) in ((-14, -6), (14, -5), (-11, -13), (12, -12)):    # las cruces de curación
                x, y = cad[0] + 2 + dx, SU - 8 + dy - (0 if fuerte else 6)
                for (ex, ey) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, x + ex, y + ey, VERDE[0] if (ex, ey) == (0, 0) else VERDE[1], 230)
            if fuerte: EF.llamas(c, (mt[0] + 2, mt[1] - 6), -1.0, 6, semilla=4, cols=VERDE)
            else: TH.motas(c, (cad[0] + 2, SU - 6), 16, 20, cols=VERDE, semilla=6, sube=6)
        if f == "h1e": TH.motas(c, (cad[0] + 2, SU - 18), 6, 20, cols=VERDE, semilla=7, sube=12)
        # Miasma: saca la ampolla oscura, la alza, la estampa contra el suelo y la nube venenosa crece y se queda; él se
        # aparta la nube del pico con la mano
        X, Y = 46, SU - 2
        if f == "h2a": burbujas(c, mt[0], mt[1] - 6, 4, fase, MIASMA, 8)
        if f == "h2q":
            frasco_vuela(c, mt[0] + 4, mt[1] + 4, 1, "Ŷ")
        if f == "h2b":
            EF.impacto(c, X, Y, 5, cols=MIASMA); nube(c, X, Y - 3, 6, 6, 21, MIASMA)
            for k in range(6): a_ = -math.pi + k * math.pi / 5; EF.fx(c, X + math.cos(a_) * 7, Y - 2 + math.sin(a_) * 4, MIASMA[k % 2], 230)
        if f == "h2c": nube(c, X + 4, Y - 6, 14, 12, 31, MIASMA, 210); nube(c, X + 6, Y - 2, 10, 6, 41, ((200, 230, 150), (140, 180, 90), (80, 110, 50)), 150)
        if f == "h2d":
            nube(c, X + 6, Y - 8, 20, 16, 51, MIASMA, 190); TH.aro(c, X + 6, SU, 22, 5, cols=MIASMA, alfa=140)
            for k in range(4): burbujas(c, X - 6 + k * 8, Y - 4, 2, fase + k, MIASMA, 10)
        if f == "h2e":
            nube(c, X + 8, Y - 10, 20, 10, 61, MIASMA, 120)
            EF.velocidad(c, (md[0] + 3, md[1] - 2), 0.3, 5, 2, col=MIASMA[0])          # la mano aparta la nube del pico

    def pose(cue, cad, rt, pt, rd, pd, mt, md, **k):
        b = lambda q, d=3: (q[0], q[1] + d)                       # sapo pequeño: todo el cuerpo 3 px más abajo y las ancas cortas
        rod = lambda r, p: (r[0], min(r[1] + 2, p[1] - 4))
        P = dict(cue=b(cue), cad=b(cad), rt=rod(rt, pt), pt=pt, rd=rod(rd, pd), pd=pd, mt=b(mt), md=b(md), vuelo=1)
        P.update(k); return P
    V = ((22, 50), (23, 57), (32, 50), (31, 57))                     # a 3/4: ancas cortas y arqueadas (las rodillas hacia fuera)
    B = ((21, 50), (21, 57), (33, 50), (34, 57))
    POSES = {
        # en reposo examina el matraz alzado junto a las gafas (de 3/4, a un lado de la cara): lo mira, lo inclina, las
        # burbujas suben; la otra mano en la panza
        "idle": pose((27, 30), (27, 41), *V, (35, 42), (36, 29), fase=0),
        "i2": pose((27, 29), (27, 41), *V, (35, 42), (36, 28), fase=1, cab=(0, -1)),
        "i3": pose((27, 29), (27, 41), *V, (35, 41), (37, 28), fase=2, inclina=1, cab=(1, -1)),
        "i4": pose((27, 30), (27, 41), *V, (35, 41), (37, 29), fase=3, inclina=1, fal=-1),
        "i5": pose((27, 30), (27, 41), *V, (35, 42), (36, 29), fase=0, inclina=-1, cab=(0, 1)),
        "i6": pose((27, 30), (27, 41), *V, (35, 42), (36, 29), fase=1),
        # el paso contoneándose: el cuerpo se mece a los lados y baja en cada apoyo
        "w1": pose((28, 30), (27, 41), (23, 50), (21, 57), (32, 50), (32, 57), (35, 42), (37, 31), fase=0, fal=1),
        "w1b": pose((26, 31), (26, 42), (22, 51), (21, 57), (31, 51), (31, 57), (34, 43), (35, 32), fase=1, fal=1, cab=(-1, 0)),
        "w1c": pose((28, 29), (28, 40), (25, 49), (26, 54), (31, 49), (30, 57), (36, 41), (37, 30), fase=2, fal=-1),
        "w2": pose((28, 30), (29, 41), (31, 50), (34, 57), (23, 50), (23, 57), (36, 42), (38, 31), fase=3, fal=-1),
        "w2b": pose((30, 31), (30, 42), (32, 51), (34, 57), (24, 51), (24, 57), (37, 43), (39, 32), fase=0, fal=-1, cab=(1, 0)),
        "w2c": pose((28, 29), (28, 40), (30, 49), (29, 57), (25, 49), (25, 54), (36, 41), (37, 30), fase=1, fal=1),
        # el ataque: saca un frasco del maletín, lo agita echándose atrás (de frente), lo lanza por arriba (de lado y de
        # espaldas, el brazo tendido) y el frasco vuela en arco y revienta en ácido; se frota las manos
        "ap": pose((27, 30), (27, 41), *B, (37, 42), (30, 41), giro="frente", fase=1),
        "a0": pose((26, 31), (27, 42), *B, (36, 42), (16, 31), giro="frente", fase=2, cab=(-1, 0), fal=1),
        "a1a": pose((28, 30), (28, 41), *B, (24, 41), (40, 24), giro="lado", frasco="", fase=3),
        "a1": pose((29, 30), (28, 41), (21, 50), (19, 57), (34, 50), (36, 57), (22, 41), (42, 26), giro="espalda", frasco="", fase=0, fal=-1),
        "a1b": pose((29, 30), (28, 41), (21, 50), (19, 57), (34, 50), (36, 57), (22, 41), (41, 30), giro="espalda", frasco="", fase=1, fal=-1),
        "a2": pose((28, 30), (28, 41), *B, (23, 41), (39, 36), giro="lado", frasco="", fase=2),
        "a3": pose((27, 30), (27, 41), *V, (35, 41), (32, 39), frasco="", fase=3, fal=1),
        "a4": pose((27, 30), (27, 41), *V, (35, 42), (36, 30), fase=0),
        # Triaca: descorcha con las dos manos (el corcho salta), lo alza a lo alto con la mano de fuera (el brazo tendido,
        # a un lado de la cara), lo agita, rocía la lluvia sanadora en círculo agachándose y los suyos se curan
        "h1p": pose((27, 30), (27, 41), *V, (37, 27), (34, 31), fase=1, cab=(0, 1)),
        "h1q": pose((27, 30), (27, 41), *V, (38, 26), (34, 31), corcho=False, fase=2, cab=(0, -1)),
        "h1a": pose((27, 29), (27, 41), *V, (38, 20), (30, 40), frasco="", frasco_t="Ŵ", corcho=False, fase=3, cab=(1, -1)),
        "h1b": pose((27, 29), (27, 41), *V, (39, 21), (30, 40), frasco="", frasco_t="Ŵ", corcho=False, inclina=1, fase=0),
        "h1c": pose((27, 32), (27, 43), (22, 51), (23, 57), (32, 51), (31, 57), (40, 27), (30, 42), frasco="", frasco_t="Ŵ", corcho=False, inclina=2, fase=1, fal=1),
        "h1d": pose((27, 31), (27, 42), *V, (38, 28), (30, 41), frasco="", frasco_t="Ŵ", corcho=False, inclina=1, fase=2),
        "h1e": pose((27, 30), (27, 41), *V, (35, 42), (36, 29), fase=3),
        # Miasma: saca la ampolla oscura, la alza con la mano de fuera, la estampa contra el suelo agachándose (de lado),
        # la nube crece y se queda; él se la aparta del pico agitando la mano
        "h2p": pose((27, 30), (27, 41), *V, (37, 42), (30, 41), frasco="Ŷ", fase=1),
        "h2a": pose((27, 29), (27, 41), *V, (38, 21), (30, 40), frasco="", frasco_t="Ŷ", fase=2, cab=(0, -1)),
        "h2q": pose((28, 31), (28, 42), *B, (36, 39), (39, 34), giro="lado", frasco="", fase=3),
        "h2b": pose((28, 33), (28, 44), (21, 51), (21, 57), (33, 51), (34, 57), (38, 43), (40, 40), giro="lado", frasco="", fase=0, fal=1),
        "h2c": pose((27, 31), (27, 42), *V, (35, 42), (34, 36), frasco="", fase=1),
        "h2d": pose((27, 30), (27, 41), *V, (35, 42), (36, 33), frasco="", fase=2, cab=(-1, 0)),
        "h2e": pose((27, 30), (27, 41), *V, (35, 42), (36, 32), frasco="", fase=3),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "humores"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
