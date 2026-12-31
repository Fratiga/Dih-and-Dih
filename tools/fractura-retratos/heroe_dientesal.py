"""La Capitana Dientesal en el tablero, dibujada a mano (28-dic-2026), con la lista de correcciones de la memoria
feedback_heroes_tablero_animacion (3/4 de cuerpo entero, la cabeza gira con el tronco, brazos casi rectos al disparar,
el brazo que cuelga dobla el codo hacia atrás, muñeca natural, un solo movimiento con intermedios, efectos por fases,
rasgo estrella a mano y personalidad en el reposo). Revisar con revisar_heroe.py dientesal.

Del retrato: cabeza de pulpo verde azulada bajo un tricornio negro con percebes, un ojo rojo y el otro pálido, la barba de
tentáculos que le cae sobre el pecho (el rasgo estrella: tentáculo a tentáculo, siempre vivos), la casaca oscura larga
con los botones y alamares de oro y percebes en el hombro. Pistola de chispa en la mano derecha (ataca a 2 casillas) y
alfanje en la izquierda. Andanada de barriles: alza el alfanje, señala y le caen barriles que revientan en un cuadro de
3x3. Limonada de a bordo: un tentáculo descorcha la botella, echa un trago y rocía a los suyos, que se curan.

Se llama desde tablero_heroes.dientesal(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

CARA = [                       # a 3/4 hacia la derecha, bajo el ala del tricornio: el ojo pálido y el rojo hundidos
    "..ăăăăăăăăă..",
    ".āĂăăăăăăăĂā.",
    "āĀāāāāāāāāāĂă",
    "ĀāāĂĂāāāĂĂāĂă",
    "ĀāĂĆĆāāĂąąĂĂă",
    "āāāĂĂāāāĂĂāĂă",
    ".āĀāāāāāāāāĂ.",
    "..āāāāāāāĂĂ..",
    "...ĂāĂāĂāĂ...",
]
CARA_PERFIL = [                # de lado: el manto del pulpo se va atrás, el ojo rojo delante
    "..āāāāāāā....",
    ".āĀĀĀāāāāā...",
    "āĀĀāāāāāāĂă..",
    "āĀāāāāāāāĂĂă.",
    "āāāāāāāąĂāĂăă",
    "āāāāāāĂăāāĂă.",
    ".āāāāāāāāĂă..",
    "..āāāĂāĂāă...",
    "...ĂăĂăăă....",
]
CARA_ESPALDA = [               # de espaldas: el manto liso
    "...āāāāāāā...",
    "..āĀĀāāāāāā..",
    ".āĀāāāāāāāĂă.",
    ".āāāāāāāāĂĂă.",
    "āāāāāāāāāĂĂăă",
    "āāāāāāāāĂĂăă.",
    ".āāāāāāāĂĂă..",
    "..āāāāāĂĂă...",
    "...ĂĂĂĂăă....",
]
SOMBRERO = [                   # el tricornio negro con percebes; el pico delantero a la derecha
    "......ććććć......",
    "....ććććććććć....",
    "...ććĉććććććĉć...",
    "..ćććććććććććććć.",
    "ĈććććććććććććććĈĈ",
    ".ĈĈććĉĊćććććĈĈ.ĈĈ",
    "...ĈĈĈĈĈĈĈĈĈĈ....",
]
TORSO = [                      # de lado (columna 6): la casaca abierta, el chaleco oscuro con los alamares de oro
    "..ċċċċċċ....",
    ".ċċČČĐĐČ....",
    "ċċČČČĐĎĐČ...",
    "ċČČČČĐĐĐČ...",
    "ċČČČČĐĎĐČ...",
    "ċČČČČĐĐĐČ...",
    ".ċČČČĐĎĐČ...",
    ".ċČČČĐĐĐČ...",
    ".ċČČČĐĐČč...",
    ".ďďďďďĎďď...",
    ".ċČČČĐĐČč...",
    "..ċČČČČčč...",
]
TORSO_FRENTE = [               # el pecho hacia nosotros (columna 7)
    "...ċċċċċċċ....",
    "..ċċČĐĐĐČċċ...",
    ".ċċČĐĎĐĎĐČċċ..",
    "ċċČČĐĐĐĐĐČČċ..",
    "ċċČČĐĎĐĎĐČČċ..",
    "ċČČČĐĐĐĐĐČČč..",
    ".ċČČĐĎĐĎĐČČč..",
    ".ċČČĐĐĐĐĐČčč..",
    ".ċČČĐĐĐĐĐČčč..",
    ".ĎďďďďĎďďďďĎ..",
    ".ċČČĐĐĐĐĐČčč..",
    "..ċČČĐĐĐČčč...",
]
TORSO_ESPALDA = [              # de espaldas (columna 6)
    "..ċċċċċċ....",
    ".ċċċċċċċċ...",
    "ċċċČċċċČċċ..",
    "ċċČČċċČČċč..",
    "ċċČċċċċČċč..",
    "ċČČċċċċČČč..",
    ".ċČċċċċČč...",
    ".ċČċċċċČč...",
    ".ċČČċċČČč...",
    ".ďďďďďďďď...",
    ".ċČČċċČČč...",
    "..ċČċċČč....",
]
FALDON = [                     # los faldones largos de la casaca, abiertos por delante (columna 6)
    "ċċČČč.ċČČč..",
    "ċċČČč.ċČČčč.",
    "ċċČČčč.ċČČčč",
    "ċċČČčč.ċČČčč",
    "ċČČčč..ċČČčč",
    "ċČČčč...ċČčč",
    "ċČČčč...ċČČč",
    "ċČčč....ċČčč",
    "Ďďďď....ĎďďĎ",
]
PERCEBES = [".ĉĊ.", "ĉĊĉĊ", ".Ċĉ."]                                  # los percebes del hombro
MUSLO = ["đđđđ", "đđđđ", "đđđđ", "đđđĒ"]
GREBA = ["ĒĒĒĒ", "ĒĒĒĒ", "ĒĒĒĒ", "ĒĒĒĒ", "ĒĒĒĒ"]
PIE = ["ĒĒĒĒĒ.", "ĒĒĒĒĒĒ"]
MANO = ["āĀ.", "āāĂ", ".Ă."]
OSCURO = {"ċ": "Č", "Č": "č", "đ": "Ē", "Ā": "ā", "ā": "Ă", "Ď": "ď"}

SECUENCIAS = {
    # en reposo, chula: la pistola alzada junto a la cara, el alfanje colgando; los tentáculos no paran, se toca el ala
    # del tricornio con el cañón (saludo), guiña el ojo rojo y un tentáculo se enrosca en el cañón
    "reposo": [("idle", 260), ("i2", 220), ("i3", 200), ("i4", 240), ("i5", 160), ("i6", 240), ("i7", 220), ("i8", 240)],
    # el paso: tranquila, con el brazo de la pistola suelto; los faldones y los tentáculos con retraso
    "paso": [("w1", 130), ("w1b", 110), ("w1c", 120), ("w1d", 110), ("w2", 130), ("w2b", 110), ("w2c", 120), ("w2d", 110)],
    # el disparo: baja la pistola de lado, apunta con el brazo tendido (el ojo rojo se enciende), chispa en la cazoleta,
    # ¡pum! (fogonazo, retroceso arriba, el sombrero atrás), la bala da en el blanco, un tentáculo sopla el humo del cañón
    # y hace girar la pistola de vuelta arriba
    "ataque": [("idle", 160), ("ap", 140), ("a0", 220), ("a1a", 90), ("a1", 70), ("a1b", 120), ("a2", 240), ("a3", 130), ("a3b", 120), ("a4", 160)],
    # Andanada de barriles: alza el alfanje gritando, señala el blanco, los barriles vuelan por encima, caen y revientan en
    # un cuadro de 3x3; se ríe entre el humo y baja el alfanje
    "andanada": [("idle", 160), ("h1p", 160), ("h1a", 200), ("h1b", 160), ("h1c", 140), ("h1d", 200), ("h1e", 240), ("h1f", 160)],
    # Limonada de a bordo: saca la botella, un tentáculo la descorcha, trago, rocía a los suyos en un arco amarillo, se curan
    # y suelta un eructo de burbuja
    "limonada": [("idle", 160), ("h2p", 160), ("h2a", 160), ("h2b", 260), ("h2c", 200), ("h2d", 260), ("h2e", 220)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "i8", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a3", "a3b", "a4",
         "h1p", "h1d", "h1e", "h1f", "h2p", "h2d", "h2e"]

BRAZO = 7.5
GIRO_BASE = "frente"
HOMBROS = {"lado": (2, 1), "espalda": (4, -3), "frente": (-2, 5)}
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "Ā": (124, 200, 190), "ā": (74, 150, 144), "Ă": (42, 98, 98), "ă": (22, 58, 62),         # la piel de pulpo
        "Ą": (176, 218, 204), "ą": (240, 58, 48), "Ć": (204, 222, 212),                           # ventosas y ojos
        "ć": (54, 44, 40), "Ĉ": (32, 26, 24), "ĉ": (198, 192, 174), "Ċ": (140, 134, 120),         # tricornio y percebes
        "ċ": (88, 72, 62), "Č": (62, 50, 44), "č": (38, 30, 28),                                  # la casaca
        "Ď": (220, 174, 74), "ď": (150, 112, 50), "Đ": (40, 44, 50),                              # el oro y el chaleco
        "đ": (74, 64, 76), "Ē": (46, 36, 32),                                                     # calzas y botas
        "ē": (122, 78, 46), "Ĕ": (176, 178, 186), "ĕ": (104, 106, 116),                          # madera y metal
        "Ė": (88, 168, 92), "ė": (180, 236, 160), "Ę": (244, 222, 90),                            # la botella y la limonada
    })
    FUEGO = ((255, 250, 220), (255, 200, 80), (220, 100, 40))
    HUMO = ((222, 218, 210), (170, 166, 160), (118, 114, 110))
    LIMA = ((255, 252, 200), (244, 222, 90), (150, 200, 70))
    MAR = ((210, 255, 250), (110, 210, 200), (40, 130, 130))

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
        cizalla(c, MUSLO, 2, cad, rod, pieza, mp)
        cizalla(c, GREBA, 2, (rod[0], rod[1] + 1), pie, pieza, mp)

    def brazo(c, hombro, mano, pieza, oscura, atras=False):
        cl, cm, cs = ("Č", "č", "č") if oscura else ("ċ", "Č", "č")
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, (lambda x, y: -x) if atras else (lambda x, y: y))[0]
        TH.miembro(c, hombro, codo, 4, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 3.6, cm, cs, pieza, cl)
        u = (mano[0] - codo[0], mano[1] - codo[1]); n = math.hypot(*u) or 1           # el puño de la manga, de oro
        c.pon(mano[0] - u[0] / n * 2, mano[1] - u[1] / n * 2, "ď" if oscura else "Ď", pieza)

    def curva(r, q, p, t):
        return ((1 - t) ** 2 * r[0] + 2 * (1 - t) * t * q[0] + t * t * p[0], (1 - t) ** 2 * r[1] + 2 * (1 - t) * t * q[1] + t * t * p[1])

    def tentaculos(c, hx, hy, fase, lag, abre=0.0, giro="frente", uno=None):
        """la barba de tentáculos, uno a uno y con grosor: salen de bajo la cara, gruesos arriba y finos en la punta
        enroscada, cada uno con su onda y su tono (para que se separen), luz a la izquierda, sombra a la derecha y
        ventosas; se quedan atrás con el movimiento. abre > 0 los abre en abanico (grito, risa). uno = (índice, punto)
        estira uno hacia un punto (descorchar, beber, soplar el humo)"""
        n = 7 if giro != "espalda" else 0
        orden = [0, 6, 1, 5, 2, 4, 3]                                  # los de los lados primero, los del centro encima
        for i in orden[:n]:
            x0 = hx + 2.5 + i * 1.35 + (2 if giro == "lado" else 0); y0 = hy + 7
            sep = (i - (n - 1) / 2) * (0.6 + abre * 1.8)
            ola = math.sin(fase * 1.4 + i * 1.9)
            largo = 11 + (i * 5) % 4 + (3 if 2 <= i <= 4 else 0) - abre * 4
            p = (x0 + sep + lag * 0.8 + ola * 1.3, y0 + largo + math.cos(fase + i) * 0.8)
            q = (x0 + sep * 0.4 + lag * 0.3 - ola * 0.9, y0 + largo * 0.5)
            if uno and uno[0] == i: p = uno[1]; q = ((x0 + p[0]) / 2 + 2, (y0 + p[1]) / 2 + 3)
            pts = [curva((x0, y0), q, p, t / 16) for t in range(17)]
            gira = 1 if i % 2 else -1                                  # el rizo de la punta
            if not (uno and uno[0] == i):
                for k in range(1, 5): pts.append((p[0] + gira * math.sin(k * 1.1) * 1.6, p[1] - (1 - math.cos(k * 1.1)) * 1.4))
            base, luz, som = ("ā", "Ā", "Ă") if i % 2 else ("Ă", "ā", "ă")
            for k, (x, y) in enumerate(pts):
                t = k / len(pts); rad = 1.4 * (1 - t) + 0.5
                R = int(rad) + 1
                for dy in range(-R, R + 1):
                    for dx in range(-R, R + 1):
                        if dx * dx + dy * dy > rad * rad: continue
                        col = luz if dx < -rad * 0.3 else (som if dx > rad * 0.3 else base)
                        c.pon(x + dx, y + dy, col, "melena_tentaculo")
                if k % 3 == 1 and k < 13: c.pon(x + rad * 0.6, y + 0.4, "Ą", "melena_tentaculo")     # las ventosas

    def pistola(c, m, a, pieza="pistola"):
        """la pistola de chispa agarrada por la culata: m es la mano; el cañón sale por encima del puño hacia delante y la
        culata curva baja por dentro de la mano; la llave de latón y el guardamonte delante del puño"""
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        B = (m[0] - vx * 2 + ux * 0.6, m[1] - vy * 2 + uy * 0.6)      # la cola del cañón, justo encima del puño
        for t in range(0, 5):                                          # la culata, que el puño tapa en medio
            x, y = B[0] + vx * t - ux * t * 0.45, B[1] + vy * t - uy * t * 0.45
            c.pon(x, y, "ē", pieza); c.pon(x - ux * 0.9, y - uy * 0.9, "ē", pieza)
        for k in range(-1, 10):
            c.pon(B[0] + ux * k, B[1] + uy * k, "Ĕ" if k > 1 else "ē", pieza); c.pon(B[0] + ux * k + vx * 0.8, B[1] + uy * k + vy * 0.8, "ĕ", pieza)
        c.pon(B[0] + ux * 1.5 + vx * 1.6, B[1] + uy * 1.5 + vy * 1.6, "Ď", pieza)    # el guardamonte
        c.pon(B[0] + ux * 0.5 - vx * 0.9, B[1] + uy * 0.5 - vy * 0.9, "Ď", pieza)    # la llave
        return (B[0] + ux * 10, B[1] + uy * 10), (B[0] + ux * 0.5 - vx * 1.6, B[1] + uy * 0.5 - vy * 1.6)

    def alfanje(c, m, a, pieza="alfanje"):
        """el alfanje: el puño, la cazoleta de latón y la hoja curva y ancha"""
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in (-2, -1): c.pon(m[0] + ux * k, m[1] + uy * k, "ē", pieza)
        for t in (-1, 0, 1): c.pon(m[0] + ux + vx * t * 1.2, m[1] + uy + vy * t * 1.2, "Ď", pieza)
        for k in range(2, 13):
            cur = 1.8 * (k / 12) ** 2
            x, y = m[0] + ux * k + vx * cur, m[1] + uy * k + vy * cur
            c.pon(x, y, "Ĕ", pieza); c.pon(x + vx, y + vy, "ĕ" if k < 12 else "Ĕ", pieza)
        return (m[0] + ux * 12, m[1] + uy * 12)

    def botella(c, m, a, corcho=True, pieza="botella"):
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in range(-3, 4):
            w = 1.3 if k < 2 else 0.5
            for t in (-w, 0, w): c.pon(m[0] + ux * k + vx * t, m[1] + uy * k + vy * t, "ė" if t < 0 and k < 1 else "Ė", pieza)
        if corcho: c.pon(m[0] + ux * 4, m[1] + uy * 4, "ē", pieza)
        return (m[0] + ux * 4.5, m[1] + uy * 4.5)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (240, 58, 48), TH.EQ); c.fuerte = ("brazo", "mano", "pistola"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "mano_d", "pistola"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "frente"); fase = P.get("fase", 0)
        dd, dt = HOMBROS[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0); lag = P.get("lag", 0); som = P.get("som", (0, 0))
        hx, hy = round(cue[0]) - 6 + cab[0], round(cue[1]) - 10 + cab[1]
        if giro == "frente":                              # a 3/4: la pierna cercana (delante) a la izquierda
            (rt, pt), (rd, pd) = sorted([(P["rt"], P["pt"]), (P["rd"], P["pd"])], key=lambda q: -q[1][0])
            cad_t, cad_d = (cad[0] + 2, cad[1]), (cad[0] - 2, cad[1])
        else:
            rt, pt, rd, pd = P["rt"], P["pt"], P["rd"], P["pd"]; cad_t, cad_d = (cad[0] - 1, cad[1]), (cad[0] + 1, cad[1])
        pierna(c, cad_t, rt, pt, "pierna_t", True)
        brazo(c, ht, mt, "brazo_t", True, P.get("colgando_t", False))
        if P.get("lejana") == "alfanje": c.punta_alf = alfanje(c, mt, P.get("aa", 1.9))
        if P.get("lejana") == "botella": c.boca_bot = botella(c, mt, P.get("ab", -1.2), P.get("corcho", True))
        rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t", OSCURO)
        pierna(c, cad_d, rd, pd, "pierna_d", False)
        T, eje = {"lado": (TORSO, 6), "frente": (TORSO_FRENTE, 7), "espalda": (TORSO_ESPALDA, 6)}[giro]
        cizalla(c, FALDON, 6, (cad[0], cad[1] - 1), (cad[0] + fal, cad[1] + 9), "faldon")
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        rejilla(c, PERCEBES, round(hd[0]) - 3, round(hd[1]) - 2, "torso_percebes")
        cara = {"frente": CARA, "lado": CARA_PERFIL, "espalda": CARA_ESPALDA}[giro]       # la cabeza gira con el tronco
        if P.get("guino") and giro != "espalda": cara = [fila.replace("ą", "Ă") for fila in cara]
        rejilla(c, cara, hx, hy, "cabeza")
        rejilla(c, SOMBRERO if giro != "espalda" else [fila[::-1] for fila in SOMBRERO], hx - 2 + som[0], hy - 5 + som[1], "cabeza_sombrero")
        tentaculos(c, hx, hy, fase, lag, P.get("abre", 0.0), giro, P.get("uno"))
        c.boca = (hx + 6, hy + 8); c.ojo = (hx + (8 if giro == "frente" else 7), hy + 4)
        brazo(c, hd, md, "brazo_d", False, P.get("colgando", False))
        if P.get("pistola", True):
            c.canon, c.llave = pistola(c, md, P.get("ka", -1.45))
        rejilla(c, MANO, round(md[0]) - 1, round(md[1]) - 1, "mano_d")                  # el puño cierra sobre la culata
        cabp = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cabp); x1 = max(x for x, _ in cabp); y0 = min(y for _, y in cabp); y1 = max(y for _, y in cabp)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        efectos(c, P, f)
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue                                        # la estela maciza: sin transparencias ni ruido
            if al > hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    def barril(c, x, y, rot):
        """un barril de pólvora en el aire, girando: duelas de madera, dos aros de hierro y la mecha encendida"""
        W, H = (9, 12) if rot % 2 == 0 else (12, 9)
        for j in range(H):
            for i in range(W):
                esq = (i in (0, W - 1)) and (j in (0, H - 1))
                if esq: continue
                largo, ancho = (j, i) if rot % 2 == 0 else (i, j)
                L = H if rot % 2 == 0 else W
                aro = largo in (2, L - 3)
                col = (96, 96, 104) if aro else ((156, 100, 54) if ancho % 2 else (118, 74, 40))
                if ancho in (0, (W if rot % 2 == 0 else H) - 1) and not aro: col = (90, 56, 30)
                EF.fx(c, x - W // 2 + i, y - H // 2 + j, col, 255)
        mx, my = (x, y - H // 2 - 1) if rot % 2 == 0 else (x + W // 2 + 1, y)
        EF.fx(c, mx, my, (255, 230, 140), 255); EF.fx(c, mx + 1, my - 1, (255, 150, 60), 220); EF.fx(c, mx + 1, my - 2, (255, 100, 40), 150)

    def estallido(c, x, y, k):
        EF.impacto(c, x, y - 3, 8, cols=FUEGO); EF.llamas(c, (x, y), -math.pi / 2, 13, semilla=k + 3, cols=FUEGO); EF.brillo(c, (x, y - 4), 7, FUEGO[1], 120)
        rnd = random.Random(k * 7 + 1)
        for _ in range(7):                                             # las duelas que saltan
            a = rnd.uniform(-math.pi, 0); d = rnd.uniform(4, 9)
            EF.fx(c, x + math.cos(a) * d, y - 2 + math.sin(a) * d, (140, 90, 48), 240); EF.fx(c, x + math.cos(a) * (d + 1), y - 2 + math.sin(a) * (d + 1), (110, 70, 38), 200)

    def efectos(c, P, f):
        md, mt, cad, fase = P["md"], P["mt"], P["cad"], P.get("fase", 0)
        if f == "i4": EF.fx(c, c.canon[0], c.canon[1] - 1, (255, 255, 255), 230)   # el brillo del cañón tras el saludo
        # el disparo
        if f == "a0": EF.fx(c, c.ojo[0], c.ojo[1], (255, 120, 100), 110); EF.fx(c, c.ojo[0] + 1, c.ojo[1] - 1, (255, 200, 190), 100)
        if f == "a1a": EF.chispas(c, c.llave, 5, 3, semilla=1, cols=FUEGO); EF.humo(c, (c.llave[0], c.llave[1] - 2), 1.6, semilla=2, cols=HUMO, fuerza=150)
        if f == "a1":
            x, y = c.canon; a = P["ka"]
            EF.llamas(c, (x, y), a, 9, semilla=4, cols=FUEGO); EF.brillo(c, (x + 2, y), 5, FUEGO[1], 160)
            EF.humo(c, (x + 4, y - 2), 3.5, semilla=5, cols=HUMO, fuerza=200); EF.chispas(c, (x + 3, y), 6, 5, semilla=6, cols=FUEGO)
            for k in range(10): EF.fx(c, x + 10 + k * 1.4, y + 2 + k * 0.25, (255, 240, 180), 220 - k * 18)     # la bala y su raya
        if f == "a1b":
            x, y = c.canon
            EF.humo(c, (x + 6, y - 4), 4.2, semilla=7, cols=HUMO, fuerza=170)
            EF.impacto(c, 62, 34, 5, cols=FUEGO)
            for k in range(8): a = -math.pi + k * 0.4; EF.fx(c, 62 + math.cos(a) * 6, 34 + math.sin(a) * 4, (150, 96, 52) if k % 2 else FUEGO[1], 230)
        if f == "a2":
            x, y = c.canon
            for k in range(6): EF.fx(c, x + math.sin(k * 0.9 + fase) * 1.4, y - 1 - k * 1.3, HUMO[k % 2], 200 - k * 25)     # el hilo de humo
            EF.humo(c, (x + 3, y - 9), 2.6, semilla=8, cols=HUMO, fuerza=120)
        # Andanada de barriles
        if f == "h1p": EF.chispas(c, c.punta_alf, 4, 3, semilla=2, cols=((255, 255, 255), (230, 236, 246), (170, 190, 214)))
        if f == "h1a":
            for k in range(3): EF.fx(c, c.boca[0] + 9 + k * 2, c.boca[1] - 3 - k, (255, 255, 255), 200 - k * 50)   # el grito
        if f == "h1b":
            for k, (x, y) in enumerate(((10, 5), (2, 14), (18, -1))): barril(c, x, y, k); EF.humo(c, (x - 4, y + 3), 1.8, semilla=k, cols=HUMO, fuerza=140)
        if f == "h1c":
            for k, (x, y) in enumerate(((50, -4), (40, 3), (61, 1))): barril(c, x, y, k + 1)
        if f == "h1d":
            for k, (x, y) in enumerate(((49, SU - 2), (65, SU - 3), (57, SU - 10))): estallido(c, x, y, k)
            TH.aro(c, 57, SU - 1, 20, 5, cols=FUEGO, alfa=210)
        if f == "h1e":
            for k, (x, y) in enumerate(((52, SU - 6), (62, SU - 8), (57, SU - 16))): EF.humo(c, (x, y), 4.5, semilla=k + 9, cols=HUMO, fuerza=170)
            for k in range(5): EF.llamas(c, (48 + k * 4, SU - 2), -math.pi / 2, 3 + k % 2 * 2, semilla=k + 20, cols=FUEGO)
        if f == "h1f":
            for k in range(3): EF.humo(c, (50 + k * 6, SU - 12 - k * 2), 3.5, semilla=k + 30, cols=HUMO, fuerza=90)
        # Limonada de a bordo
        if f == "h2a":
            x, y = c.boca_bot; EF.fx(c, x + 1, y - 4, (122, 78, 46), 255); EF.fx(c, x + 2, y - 5, (160, 110, 70), 220)   # el corcho salta
            for k in range(3): EF.fx(c, x + k - 1, y - 1 - k, LIMA[1], 200)
        if f == "h2b":
            for k in range(4): EF.fx(c, c.boca[0] + 1 + k * 0.5, c.boca[1] + 1 + k, LIMA[1], 180)
        if f == "h2c":
            x, y = c.boca_bot
            for k in range(22):                                       # el arco de limonada que rocía alrededor
                a = -2.6 + k * 0.2; r = 10 + k * 0.7
                EF.fx(c, cad[0] + math.cos(a) * r, cad[1] + math.sin(a) * r * 0.55, LIMA[k % 3], 240 - k * 4)
            for k in range(4): EF.fx(c, cad[0] - 14 + k * 9, SU - 6 - (k % 2) * 4, (255, 240, 120), 255)          # rodajas de limón
            TH.aro(c, cad[0], SU - 1, 18, 4, cols=LIMA, alfa=160)
        if f == "h2d":
            TH.aro(c, cad[0], SU - 1, 24, 5, cols=LIMA, alfa=200)
            for (dx, dy) in ((-16, -8), (16, -9), (-10, -18), (12, -16)):
                x, y = cad[0] + dx, SU - 6 + dy
                for (ex, ey) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, x + ex, y + ey, LIMA[0] if (ex, ey) == (0, 0) else LIMA[2], 230)
            TH.motas(c, (cad[0], SU - 10), 10, 22, cols=LIMA, semilla=5, sube=8)
        if f == "h2e":                                                 # el eructo: una burbuja que sale y revienta
            x, y = c.boca[0] + 9, c.boca[1] - 2
            for k in range(8): a = k / 8 * math.tau; EF.fx(c, x + 3 + math.cos(a) * 2, y - 3 + math.sin(a) * 2, MAR[0 if k < 3 else 1], 220)

    def pose(cue, cad, rt, pt, rd, pd, mt, md, **k):
        P = dict(cue=cue, cad=cad, rt=rt, pt=pt, rd=rd, pd=pd, mt=mt, md=md, lejana="alfanje")
        P.update(k); return P
    V = ((24, 49), (23, 56), (34, 49), (36, 56))                     # a 3/4, piernas abiertas de marinera
    AL = dict(aa=2.0, colgando_t=True)                                # el alfanje colgando, el codo atrás
    POSES = {
        # reposo: la pistola alzada junto a la cara (el cañón arriba), el alfanje colgando; saluda tocándose el ala con el
        # cañón, guiña el ojo rojo y un tentáculo se enrosca en el cañón
        "idle": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=0, **AL),
        "i2": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=1, lag=-1, fal=1, **AL),
        "i3": pose((29, 28), (29, 40), *V, (32, 49), (40, 28), ka=-1.6, fase=2, som=(0, -1), **AL),
        "i4": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.4, fase=3, lag=1, **AL),
        "i5": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=4, guino=True, cab=(0, 1), **AL),
        "i6": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=5, uno=(6, (39, 24)), **AL),
        "i7": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=0, lag=-1, fal=-1, **AL),
        "i8": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=1, **AL),
        # el paso: tranquila, el brazo de la pistola suelto (codo atrás) y la pistola hacia abajo
        "w1": pose((29, 28), (29, 40), (24, 49), (21, 56), (34, 48), (37, 56), (32, 49), (25, 44), ka=1.5, colgando=True, fase=0, lag=1, fal=1, **AL),
        "w1b": pose((29, 29), (29, 41), (24, 50), (22, 56), (33, 49), (35, 56), (32, 50), (26, 45), ka=1.5, colgando=True, fase=1, lag=2, fal=1, **AL),
        "w1c": pose((29, 27), (29, 39), (28, 47), (29, 53), (31, 48), (30, 56), (32, 48), (27, 43), ka=1.45, colgando=True, fase=2, lag=0, fal=-1, **AL),
        "w1d": pose((29, 27), (30, 39), (32, 47), (34, 53), (28, 48), (27, 56), (33, 48), (29, 43), ka=1.4, colgando=True, fase=3, lag=-1, fal=-1, **AL),
        "w2": pose((29, 28), (29, 40), (34, 48), (37, 56), (24, 49), (21, 56), (32, 49), (30, 44), ka=1.35, colgando=True, fase=4, lag=-1, fal=-1, **AL),
        "w2b": pose((29, 29), (29, 41), (33, 49), (35, 56), (24, 50), (22, 56), (32, 50), (29, 45), ka=1.4, colgando=True, fase=5, lag=-2, fal=-1, **AL),
        "w2c": pose((29, 27), (29, 39), (31, 48), (30, 56), (28, 47), (29, 53), (32, 48), (27, 43), ka=1.45, colgando=True, fase=0, lag=0, fal=1, **AL),
        "w2d": pose((29, 27), (29, 39), (28, 48), (27, 56), (32, 47), (34, 53), (32, 48), (26, 43), ka=1.5, colgando=True, fase=1, lag=1, fal=1, **AL),
        # el disparo, de lado: baja la pistola, apunta con el brazo tendido, chispa, ¡pum! con el retroceso arriba y el
        # sombrero atrás, la bala da; un tentáculo sopla el humo del cañón y la hace girar de vuelta arriba
        "ap": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (31, 49), (42, 30), giro="lado", ka=-0.7, fase=1, **AL),
        "a0": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (31, 49), (46, 30), giro="lado", ka=-0.03, fase=2, lag=1, **AL),
        "a1a": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (31, 49), (46, 30), giro="lado", ka=-0.03, fase=3, **AL),
        "a1": pose((29, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (31, 49), (45, 27), giro="lado", ka=-0.45, fase=4, lag=3,
                   cab=(-1, 0), som=(-1, -1), abre=0.4, fal=1, **AL),
        "a1b": pose((29, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (31, 49), (45, 28), giro="lado", ka=-0.3, fase=5, lag=2, fal=1, **AL),
        "a2": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (31, 49), (41, 28), giro="lado", ka=-1.1, fase=0,
                   uno=(6, (45, 19)), **AL),
        "a3": pose((29, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (31, 49), (41, 29), giro="lado", ka=-1.0, fase=1, lag=-1, **AL),
        "a3b": pose((29, 28), (29, 40), *V, (32, 49), (40, 30), ka=-1.3, fase=2, **AL),
        "a4": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=3, lag=-1, **AL),
        # Andanada de barriles: alza el alfanje gritando (los tentáculos se abren), lo baja señalando el blanco, los
        # barriles cruzan por encima, caen y revientan; ríe y baja el alfanje
        "h1p": pose((29, 27), (29, 40), *V, (37, 18), (28, 44), ka=1.35, colgando=True, lejana="alfanje", aa=-1.35, fase=1, abre=0.5, cab=(0, -1)),
        "h1a": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (44, 27), (36, 43), giro="lado", ka=1.25, colgando=True, lejana="alfanje", aa=-0.2,
                    fase=2, abre=0.9, lag=1),
        "h1b": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (44, 27), (36, 43), giro="lado", ka=1.25, colgando=True, lejana="alfanje", aa=-0.2,
                    fase=3, abre=0.6),
        "h1c": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (44, 27), (36, 43), giro="lado", ka=1.25, colgando=True, lejana="alfanje", aa=-0.2,
                    fase=4, abre=0.4, lag=-1),
        "h1d": pose((29, 27), (29, 40), *V, (37, 19), (28, 44), ka=1.35, colgando=True, lejana="alfanje", aa=-1.3, fase=5, abre=1.0, cab=(0, -1), som=(0, -1)),
        "h1e": pose((29, 28), (29, 40), *V, (37, 20), (28, 44), ka=1.35, colgando=True, lejana="alfanje", aa=-1.2, fase=0, abre=0.8, lag=1),
        "h1f": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=1, **AL),
        # Limonada de a bordo: saca la botella de la casaca, un tentáculo la descorcha, echa un trago bajo los tentáculos,
        # la sacude en un arco que rocía a los suyos, se curan y suelta un eructo de burbuja
        "h2p": pose((29, 28), (29, 40), *V, (37, 42), (39, 31), ka=-1.45, lejana="botella", ab=-1.3, fase=1),
        "h2a": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (41, 30), (37, 43), giro="lado", ka=1.25, colgando=True,
                    lejana="botella", ab=-1.0, fase=2, uno=(6, (44, 25)), corcho=False),
        "h2b": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (42, 25), (37, 43), giro="lado", ka=1.25, colgando=True,
                    lejana="botella", ab=-2.3, fase=3, uno=(5, (39, 22)), corcho=False, abre=0.3),
        "h2c": pose((30, 28), (29, 40), (24, 49), (21, 56), (35, 49), (38, 56), (45, 29), (37, 43), giro="lado", ka=1.25, colgando=True,
                    lejana="botella", ab=-0.3, fase=4, corcho=False, lag=-2, fal=-1),
        "h2d": pose((29, 28), (29, 40), *V, (38, 41), (39, 31), ka=-1.45, lejana="botella", ab=1.2, fase=5, corcho=False, abre=0.6),
        "h2e": pose((29, 28), (29, 40), *V, (32, 49), (39, 31), ka=-1.45, fase=0, cab=(0, 1), **AL),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "dientesal"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
