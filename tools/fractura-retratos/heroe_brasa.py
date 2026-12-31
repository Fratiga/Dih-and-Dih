"""Ilvaren Brasalba en el tablero, dibujado a mano (27-dic-2026), con las reglas de la memoria feedback_heroes_tablero_animacion.

Del retrato: elfo pálido de orejas largas, la melena que es fuego, el ojo ámbar con la runa violeta al lado, el abrigo oscuro
de cuello alto y la llama en la palma. Mago de fuego a distancia (alcance 3), sin arma: el ataque es una bola de fuego que
recoge, lanza con el giro del tronco y estalla lejos. Habilidades: Pira (alza la mano y cae una columna de fuego sobre un
cuadro lejano, como en el juego) y Muro de fuego (barre el suelo y se levanta una línea de llamas). La melena arde en cada
fotograma y se inclina con la inercia.

Se llama desde tablero_heroes.brasa(): fotos(TH) recibe el módulo tablero_heroes."""
import math, random

CARA = [                       # a 3/4 hacia la derecha: los dos ojos (el de cerca con la runa violeta al lado, el de lejos
    "....áééá....",              # junto al borde), las dos cejas, la nariz hacia delante y una sonrisa ladeada (la comisura
    "..áéééééá...",              # de delante subida); el fuego enmarca la cara
    ".áéáééééáé..",
    "íáéááééáéáé.",
    "íáéŕŕŕŕŕŕŕé.",
    "íáŕŗŗŕŕŕŗŗé.",
    "íáśoŕŕŕŕoŕŕé",
    "íáŕŕŕŕŕŗŕŕŔ.",
    ".íŔŕŕŕŕŕŕŗŔ.",
    "..íŔŗŗŗŗŔ...",
    "...íŔŔŔŔ....",
]
CARA_RISA = [                  # la sonrisa abierta, con los dientes, al lanzar y al estallar
    "....áééá....",
    "..áéééééá...",
    ".áéáééééáé..",
    "íáéááééáéáé.",
    "íáéŕŕŕŕŕŕŕé.",
    "íáŕŗŗŕŕŕŗŗé.",
    "íáśoŕŕŕŕoŕŕé",
    "íáŕŕŕŕŕŗŕŕŔ.",
    ".íŔŗŕŕŕŕŕŗŔ.",
    "..íŗƒƒƒƒŗ...",
    "...íŔŗŗŔ....",
]
CARA_PERFIL = [                # de perfil (tronco de lado): un ojo y la runa delante, la nariz en el borde, sonrisa ladeada
    "....áééá....",
    "..áéééééá...",
    ".áéáééééáé..",
    "íáéááééáéŕ..",
    "íáéááŕŕŕŕŕ..",
    "íááéáŕŕŕŗŕŕ.",
    "íááéŕŕŕŕśoŕŕ",
    "íááŕŕŕŕŕŕŕŗ.",
    ".íáŕŕŕŕŕŕŗŔ.",
    "..íáŔŕŕŗŗŔ..",
    "...íŔŔŔŔ....",
]
CARA_PERFIL_RISA = [
    "....áééá....",
    "..áéééééá...",
    ".áéáééééáé..",
    "íáéááééáéŕ..",
    "íáéááŕŕŕŕŕ..",
    "íááéáŕŕŕŗŕŕ.",
    "íááéŕŕŕŕśoŕŕ",
    "íááŕŕŕŕŕŕŕŗ.",
    ".íáŕŕŕŕŕŗŗŔ.",
    "..íáŔŕŗƒƒŗ..",
    "...íŔŔŗŗ....",
]
CARA_ESPALDA = [               # la cabeza girada con el tronco de espaldas: casi toda melena y el borde de la mejilla
    "....áééá....",
    "..áéééééá...",
    ".áéáééééáé..",
    "íáéááééáéá..",
    "íáéáéééáéá..",
    "íááéáééáéŕ..",
    "íááéááéáŕŕ..",
    "íááéáéáéŕŔ..",
    ".íáéáéáŕŕŔ..",
    "..íáéáéŔŔ...",
    "...íáéáí....",
]
OREJA = ["Ŕ...", "ŕŕ..", ".ŕŕ.", "..ŕŕ"]          # la oreja larga de elfo, que asoma entre el fuego hacia atrás y arriba
TORSO = [                      # columna 6: el eje. El abrigo oscuro de cuello alto, abotonado
    "...ŖŖŖŖř....",
    "...ŖŖŖŖřř...",
    "..ŖŖŖŖŖřřř..",
    ".ŖŖŖŖŖŖřřřŘ.",
    ".ŖŖŖŖŖŖřřřŘ.",
    ".ŖŖŖŖŖ(řřřŘ.",
    ".ŖŖŖŖŖŖřřřŘ.",
    "..ŖŖŖŖ(řřŘ..",
    "..ŖŖŖŖŖřřŘ..",
    "..ŖŖŖŖŖřřŘ..",
    "..ŖŖŖŖřřřŘ..",
    "..ŖŖŖŖřřŘŘ..",
]
TORSO_FRENTE = [               # el pecho hacia nosotros (columna 7)
    "....ŖŖŖŖřř....",
    "....ŖŖŖŖřř....",
    "..ŖŖŖŖŖŖřřřř..",
    ".ŖŖŖŖŖŖ(řřřřŘ.",
    ".ŖŖŖŖŖŖŖřřřřŘ.",
    ".ŖŖŖŖŖŖ(řřřřŘ.",
    ".ŖŖŖŖŖŖŖřřřřŘ.",
    "..ŖŖŖŖŖ(řřřŘ..",
    "..ŖŖŖŖŖŖřřřŘ..",
    "..ŖŖŖŖŖŖřřřŘ..",
    "..ŖŖŖŖŖřřřŘŘ..",
    "...ŖŖŖŖřřŘŘ...",
]
TORSO_ESPALDA = [              # de espaldas (columna 6): el abrigo y la melena de fuego que cae sobre él
    "...ŖŖŖŖř....",
    "...ŖŖŖŖřř...",
    "..ŖŖŖŖŖřřř..",
    ".ŖŖŖŖŖŖřřřŘ.",
    ".ŖŖŖŖŖřřřřŘ.",
    ".ŖŖŖŖŖřřřřŘ.",
    ".ŖŖŖŖŖřřřřŘ.",
    "..ŖŖŖŖřřřŘ..",
    "..ŖŖŖŖŖřřŘ..",
    "..ŖŖŖŖřřřŘ..",
    "..ŖŖŖŖřřŘŘ..",
    "..ŖŖŖřřŘŘ...",
]
FALDON = [                     # los faldones largos del abrigo, hasta la rodilla (columna 6)
    "..ŖŖŖŖřřř..", ".ŖŖŖŖŖřřřŘ.", ".ŖŖŖŖ.řřřŘ.", "ŖŖŖŖ...řřŘ.", "ŖŖŖ....řřŘŘ", "ŖŖŖ.....řŘ.", "ŖŖ......řŘ.",
]
COLA = ["....řŘ", "...ŖřŘ", "...ŖřŘ", "..ŖŖřŘ", "..ŖřřŘ", ".ŖŖřřŘ", ".ŖŖřŘ.", "ŖŖřřŘ.", "ŖřřŘ..", "ŖřŘ..."]
MUSLO = ["##@@@", "##@@@", "¬#@@@", "##@@@", "##@@@", "##@@@", "##@@@", "##@@@"]
GREBA = [".##@@", ".##@@", ".¬#@.", ".##@.", ".##@.", ".##@.", ".##@.", ".##@.", ".##@@", ".##@@"]
RODILLA = [".##@.", "##@@@", ".#@@."]
BOTA = ["ŘŘřřř..", "ŘŘŘřřřř", "ŘŘŘŘŘŘŘ"]
MANO = [".ŕŕ", "ŕŕŔ", ".ŔŔ"]
OSCURO = {"Ŗ": "ř", "ř": "Ř", "#": "@", "¬": "@", "ŕ": "Ŕ", "Ŕ": "ŗ"}

SECUENCIAS = {
    "reposo": [("idle", 230), ("i2", 190), ("i3", 230), ("i4", 190), ("i5", 230), ("i6", 190)],
    "paso": [("w1", 140), ("w1b", 110), ("w1c", 120), ("w1d", 110), ("w2", 140), ("w2b", 110), ("w2c", 120), ("w2d", 110)],
    "ataque": [("idle", 180), ("ap", 140), ("a0", 200), ("a1a", 60), ("a1", 70), ("a1b", 70), ("a2", 150), ("a3", 130), ("a4", 140)],
    "pira": [("idle", 180), ("h1p", 160), ("h1a", 200), ("h1q", 110), ("h1b", 90), ("h1c", 260), ("h1d", 220), ("h1e", 160)],
    "muro de fuego": [("idle", 180), ("h2p", 150), ("h2a", 150), ("h2b", 90), ("h2c", 120), ("h2d", 280), ("h2e", 220), ("h2f", 160)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a3", "a4",
         "h1p", "h1q", "h1d", "h1e", "h2p", "h2d", "h2e", "h2f"]

BRAZO = 8.0
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({"ƒ": (255, 248, 214), "ǐ": (122, 40, 20)})      # el fuego más blanco y el rojo más hondo de la melena
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "ŕ": (228, 216, 208), "Ŕ": (186, 170, 164), "ŗ": (140, 124, 122),     # la piel pálida de elfo
        "Ŗ": (72, 60, 58), "ř": (50, 42, 42), "Ř": (30, 24, 26),              # el abrigo oscuro
        "ś": (156, 72, 226),                                                  # la runa violeta
        "é": (255, 204, 96), "á": (240, 136, 52), "í": (184, 72, 30),         # el fuego (melena)
    })
    FUEGO = ((255, 240, 190), (255, 180, 70), (214, 86, 30))
    BLANCO = (255, 250, 230)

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

    def brazo(c, hombro, mano, pieza, oscura):
        cl, cm, cs = ("ř", "Ř", "Ř") if oscura else ("Ŗ", "ř", "Ř")
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, lambda x, y: y)[0]
        TH.miembro(c, hombro, codo, 4, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 3.5, cm, cs, pieza, cl)

    def llama(c, x, y, alto, fase, pieza, ancho=3, incl=0, cols=("é", "á", "í")):
        """lenguas de fuego de píxel que suben desde (x, y), cambian con la fase y se inclinan con la inercia"""
        rnd = random.Random(int(x * 31 + y * 17 + fase * 7))
        for i in range(-(ancho // 2), ancho // 2 + 1):
            h = max(1, alto - abs(i) - rnd.randint(0, 2))
            for k in range(h):
                col = cols[0] if k < h * 0.35 and abs(i) <= 1 else (cols[1] if k < h * 0.7 else cols[2])
                lado = round(incl * k / max(1, h - 1) * 1.6)
                c.pon(x + i + lado + (1 if (k + fase) % 4 == 3 and k > 1 else 0), y - k, col, pieza)

    # la melena de fuego, lo que define al personaje: mechones grandes barridos hacia atrás y arriba (como en el retrato),
    # cada uno una curva que nace en la línea del pelo y se afina hasta la punta; el color va del blanco ardiente de la raíz
    # al rojo de las puntas; ondean con la fase y se van atrás o adelante con la inercia. (x, y relativos a la cabeza:
    # raíz, control, punta, grosor en la raíz). Los de la cola caen por la espalda, por detrás del cuerpo
    MECHONES_ARRIBA = [((10, 2), (12, -2), (10, -6), 2.2),          # el flequillo que se levanta delante
                       ((9, 1), (7, -7), (1, -12), 3.6),           # el gran mechón que sube y se va atrás
                       ((7, 0), (3, -6), (-4, -9), 3.4),
                       ((5, 1), (0, -3), (-7, -4), 3.2),
                       ((3, 2), (-2, 1), (-9, 1), 3.0),
                       ((8, 0), (8, -5), (5, -9), 2.2)]
    MECHONES_COLA = [((2, 4), (-3, 8), (-6, 15), 3.2),              # la cola de fuego por la nuca y la espalda
                     ((3, 6), (-1, 11), (-2, 17), 2.6),
                     ((1, 3), (-5, 5), (-10, 9), 2.6)]
    def mechon(c, hx, hy, raiz, ctrl, punta, grosor, fase, incl, k, pieza):
        n = 26
        for i in range(n + 1):
            t = i / n
            x = (1 - t) ** 2 * raiz[0] + 2 * (1 - t) * t * ctrl[0] + t * t * punta[0]
            y = (1 - t) ** 2 * raiz[1] + 2 * (1 - t) * t * ctrl[1] + t * t * punta[1]
            dx = 2 * (1 - t) * (ctrl[0] - raiz[0]) + 2 * t * (punta[0] - ctrl[0]); dy = 2 * (1 - t) * (ctrl[1] - raiz[1]) + 2 * t * (punta[1] - ctrl[1])
            L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
            ola = math.sin(t * 4.2 + fase * 1.6 + k * 1.3) * t * 1.3          # la punta ondea más que la raíz
            x += nx * ola + incl * t * 2.2; y += ny * ola
            w = grosor * (1 - t) + 0.7
            for s_ in range(-int(w), int(w) + 1):
                if abs(s_) > w: continue
                borde = abs(s_) >= w - 0.6
                if t < 0.13 and s_ == 0: col = "ƒ"                          # el blanco solo en el corazón de la raíz
                elif t < 0.22: col = "é" if not borde else "á"
                elif t < 0.5: col = "é" if not borde else "á"
                elif t < 0.78: col = "á" if not borde else "í"
                else: col = "í" if not borde else "ǐ"
                c.pon(hx + x + nx * s_ * 0.9, hy + y + ny * s_ * 0.9, col, pieza)

    def melena(c, hx, hy, fase, incl, cola=False):
        if cola:
            for k, (r, q, p, g) in enumerate(MECHONES_COLA): mechon(c, hx, hy, r, q, p, g, fase, incl, k + 7, "melena_cola")
            return
        for k, (r, q, p, g) in enumerate(MECHONES_ARRIBA): mechon(c, hx, hy, r, q, p, g, fase, incl, k, "melena")
        rnd = random.Random(fase * 13 + 5)                                  # chispas que se desprenden de las puntas
        for k in range(4):
            r, q, p, g = MECHONES_ARRIBA[1 + k % 4]
            EF.fx(c, hx + p[0] - 1 - rnd.randint(0, 3) + incl, hy + p[1] - 1 - rnd.randint(0, 4), FUEGO[k % 2], 200 - k * 30)

    def palma(c, m, fase, grande=0, pieza="llama_mano"):
        """la llama de la palma: se aviva o crece según el momento"""
        llama(c, round(m[0]), round(m[1]) - 2, 4 + grande + fase % 2, fase, pieza, ancho=3 + (grande > 1) * 2)
        EF.brillo(c, (m[0], m[1] - 3 - grande // 2), 2 + grande * 0.6, FUEGO[0], 150 + 20 * grande)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (255, 170, 60), TH.EQ); c.fuerte = ("brazo", "mano", "pierna_d"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "mano_d", "llama_mano"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "lado"); fase = P.get("fase", 0)
        dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0)
        hx, hy = round(cue[0]) - 6 + cab[0], round(cue[1]) - 11 + cab[1]
        cizalla(c, COLA, 4, (cad[0] - 2, cad[1] - 1), (cad[0] - 3 - min(2, P["vuelo"]) + fal, cad[1] + 12), "cola")
        melena(c, hx, hy, fase, P.get("incl", 0), cola=True)
        if giro == "frente":                              # a 3/4: la cercana (delante) a la izquierda, la lejana a la derecha
            (rt, pt), (rd, pd) = sorted([(P["rt"], P["pt"]), (P["rd"], P["pd"])], key=lambda q: -q[1][0])
            cad_t, cad_d = (cad[0] + 2, cad[1]), (cad[0] - 2, cad[1])
        else:
            rt, pt, rd, pd = P["rt"], P["pt"], P["rd"], P["pd"]; cad_t, cad_d = (cad[0] - 1, cad[1]), (cad[0] + 1, cad[1])
        pierna(c, cad_t, rt, pt, "pierna_t", True)
        brazo(c, ht, mt, "brazo_t", True); rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t", OSCURO)
        if P.get("fuego_t"): palma(c, mt, fase + 1, P["fuego_t"], "llama_mano_t")
        T, eje = {"lado": (TORSO, 6), "frente": (TORSO_FRENTE, 7), "espalda": (TORSO_ESPALDA, 6)}[giro]
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        pierna(c, cad_d, rd, pd, "pierna_d", False)
        cizalla(c, FALDON, 5, (cad[0], cad[1] - 1), (cad[0] + fal - P["vuelo"] // 2, cad[1] + 7), "faldon")
        rejilla(c, OREJA, hx - 2, hy + 2, "cabeza_oreja")
        # la cabeza gira con el tronco: a 3/4 de frente, de perfil de lado y casi de espaldas cuando da la espalda
        cara = {"frente": CARA_RISA if P.get("risa") else CARA, "lado": CARA_PERFIL_RISA if P.get("risa") else CARA_PERFIL,
                "espalda": CARA_ESPALDA}[giro]
        rejilla(c, cara, hx, hy, "cabeza")
        melena(c, hx, hy, fase, P.get("incl", 0))
        brazo(c, hd, md, "brazo_d", False); rejilla(c, MANO, round(md[0]) - 1, round(md[1]) - 1, "mano_d")
        if P.get("fuego", 1): palma(c, md, fase, P.get("fuego", 1))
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

    def bola(c, x, y, r, fase, estela=0):
        """la bola de fuego: núcleo blanco, fuego alrededor y la estela que se va apagando detrás"""
        for k in range(estela):
            EF.fx(c, x - 2 - k * 1.5, y + ((k + fase) % 3 - 1) * 0.6, FUEGO[1 if k < estela // 2 else 2], 220 - k * 18)
        EF.brillo(c, (x, y), r + 1.5, FUEGO[1], 200)
        for dy in range(-int(r), int(r) + 1):
            for dx in range(-int(r), int(r) + 1):
                d = math.hypot(dx, dy)
                if d <= r: EF.fx(c, x + dx, y + dy, BLANCO if d < r * 0.4 else (FUEGO[0] if d < r * 0.75 else FUEGO[1]), 255)

    def columna(c, x, y0, y1, ancho, fase):
        """la columna de fuego que cae del cielo: núcleo blanco, amarillo, naranja en el borde y lenguas que asoman"""
        for y in range(y0, y1 + 1):
            vib = round(math.sin(y * 0.7 + fase) * 0.8)
            for dx in range(-ancho, ancho + 1):
                d = abs(dx) / max(1, ancho)
                col = BLANCO if d < 0.25 else (FUEGO[0] if d < 0.55 else (FUEGO[1] if d < 0.85 else FUEGO[2]))
                EF.fx(c, x + dx + vib, y, col, 255 if d < 0.85 else 190)
            if (y + fase) % 5 == 0: EF.fx(c, x + ancho + 2 + vib, y - 1, FUEGO[1], 180); EF.fx(c, x - ancho - 2 + vib, y + 1, FUEGO[2], 170)

    def lengua(c, x, y, alto, ancho, fase, k):
        """una lengua de fuego grande y definida: ancha abajo, afilada arriba, ondulando; núcleo blanco, amarillo, naranja
        y el borde rojo"""
        for j in range(int(alto)):
            t = j / max(1, alto - 1)
            w = ancho * (1 - t ** 1.4) + 0.4
            cx = x + math.sin(t * 3.4 + fase * 1.3 + k) * t * 1.8
            for dx in range(-int(w) - 1, int(w) + 2):
                d = abs(dx) / max(0.6, w)
                if d > 1.05: continue
                col = BLANCO if (d < 0.3 and t < 0.45) else (FUEGO[0] if d < 0.55 else (FUEGO[1] if d < 0.85 else FUEGO[2]))
                EF.fx(c, cx + dx, y - j, col, 255 if d < 0.85 else 200)

    def sello(c, x, y, r, fase, alfa):
        """el sello de fuego en el suelo que marca el área: dos anillos aplanados, cuatro rayos y runas que laten"""
        for rr, al in ((r, alfa), (r * 0.6, int(alfa * 0.8))):
            n = int(rr * 7)
            for i in range(n):
                a_ = i / n * math.tau; EF.fx(c, x + math.cos(a_) * rr, y + math.sin(a_) * rr * 0.32, FUEGO[1] if i % 3 else FUEGO[0], al)
        for k in range(4):
            a_ = k * math.pi / 2 + fase * 0.3
            for t in range(int(r * 0.6), int(r)): EF.fx(c, x + math.cos(a_) * t, y + math.sin(a_) * t * 0.32, FUEGO[2], int(alfa * 0.8))
        for k in range(6):
            a_ = k * math.pi / 3 + fase * 0.5; EF.fx(c, x + math.cos(a_) * r * 0.8, y + math.sin(a_) * r * 0.26 - 1, FUEGO[0], alfa)

    def estallido(c, x, y, r, semilla):
        EF.impacto(c, x, y, r, cols=FUEGO); EF.llamas(c, (x, y + 2), -math.pi / 2, r + 2, semilla=semilla, cols=FUEGO)
        EF.chispas(c, (x, y), 6, r, semilla=semilla, cols=FUEGO)

    def efectos(c, P, f):
        md, mt, cad, fase = P["md"], P["mt"], P["cad"], P.get("fase", 0)
        # la bola de fuego: sale de la palma, cruza y estalla lejos (alcance 3)
        if f == "a1a": bola(c, md[0] + 4, md[1] - 2, 2.2, fase, 4)
        if f == "a1": bola(c, md[0] + 12, md[1] - 1, 2.6, fase, 9)
        if f == "a1b": bola(c, 66, md[1] + 1, 2.6, fase, 12)
        if f == "a2": estallido(c, 70, md[1] + 3, 6, 3)
        if f == "a3": EF.humo(c, (69, md[1] + 1), 3, semilla=4, fuerza=150); EF.humo(c, (md[0] + 2, md[1] - 5), 1.6, semilla=5, fuerza=110)
        # ---- Pira: espiral de brasas a las manos, orbe en lo alto y sello en el suelo lejano, la columna cae, estalla y el
        # área queda ardiendo
        X, Y = 60, SU - 1
        if f == "h1p":
            for k in range(10):                                           # las brasas giran en espiral hacia las manos
                a_ = k * 0.7 + fase * 0.5; r = 9 - k * 0.7
                EF.fx(c, md[0] + 2 + math.cos(a_) * r, md[1] - 3 + math.sin(a_) * r * 0.7, FUEGO[k % 3], 230 - k * 10)
        if f in ("h1a", "h1q"):
            o = (mt[0], mt[1] - 5)                                        # el orbe en lo alto
            bola(c, o[0], o[1], 2.8 if f == "h1a" else 3.4, fase, 0)
            for k in range(8):
                a_ = k * math.pi / 4 + fase * 0.4; EF.fx(c, o[0] + math.cos(a_) * 6, o[1] + math.sin(a_) * 6, FUEGO[1], 170)
            sello(c, X, Y, 10 if f == "h1a" else 13, fase, 170 if f == "h1a" else 230)    # el sello que marca el área
        if f == "h1b":
            sello(c, X, Y, 13, fase, 200)
            columna(c, X, -10, Y, 3, fase)                                # la columna cae
            EF.chispas(c, (X, -6), 6, 5, semilla=fase + 2, cols=FUEGO)
        if f == "h1c":
            columna(c, X, -10, Y, 5, fase)
            EF.impacto(c, X, Y - 3, 8, cols=FUEGO); TH.aro(c, X, SU, 16, 3.5, cols=FUEGO)
            for k in range(7): EF.llamas(c, (X - 15 + k * 5, Y), -math.pi / 2, 7 + (k % 3) * 3, semilla=k + 30, cols=FUEGO)
            EF.chispas(c, (X, Y - 6), 10, 12, semilla=7, cols=FUEGO)
        if f == "h1d":
            TH.aro(c, X, SU, 19, 4, cols=FUEGO, alfa=150)
            for k in range(7): EF.llamas(c, (X - 15 + k * 5, Y), -math.pi / 2, 5 + ((k + fase) % 3) * 2, semilla=k + 40, cols=FUEGO)
            for k in range(3): EF.humo(c, (X - 8 + k * 8, Y - 14 - k * 3), 3.2, semilla=k + 9, fuerza=140)
            TH.motas(c, (X, Y - 10), 10, 14, cols=FUEGO, semilla=5, sube=10)
        if f == "h1e":
            for k in range(5): EF.llamas(c, (X - 10 + k * 5, Y), -math.pi / 2, 2 + k % 2, semilla=k + 50, cols=FUEGO)
            for k in range(3): EF.humo(c, (X - 6 + k * 6, Y - 18 - k * 3), 2.4, semilla=k + 20, fuerza=90)
        # ---- Muro de fuego: la línea de brasas marca el suelo, el fuego corre con un frente brillante, el muro se levanta
        # (más alto lejos), arde con núcleos blancos, brasas y humo, y muere bajo
        if f == "h2p": EF.brillo(c, (md[0], md[1] - 3), 3, FUEGO[0], 200)
        if f == "h2a":
            for k in range(9): EF.fx(c, 38 + k * 4, Y - (k % 2), FUEGO[1], 160 + (k % 2) * 60)
        if f == "h2b":
            for k in range(4): lengua(c, 39 + k * 4.5, Y, 3 + k * 1.5, 1.6, fase, k)
            frente = 38 + 4 * 4; EF.brillo(c, (frente, Y - 2), 3, FUEGO[0], 240); EF.chispas(c, (frente, Y - 2), 5, 4, semilla=fase, cols=FUEGO)
            EF.velocidad(c, (frente - 3, Y - 1), math.pi, 8, 1, col=FUEGO[1])
        if f in ("h2c", "h2d", "h2e"):
            for k in range(8):                                            # el muro: lenguas grandes, más altas cuanto más lejos
                x = 39 + k * 4.5
                alto = {"h2c": 7 + k * 1.2, "h2d": 13 + k * 1.8, "h2e": 5 + k * 0.5}[f]
                alto += ((k + fase) % 3) * (2 if f == "h2d" else 1)
                lengua(c, x, Y, alto, 2.2 if f != "h2e" else 1.6, fase, k)
            if f == "h2d":
                TH.motas(c, (55, Y - 24), 14, 16, cols=FUEGO, semilla=6, sube=10)
                for k in range(3): EF.humo(c, (48 + k * 10, Y - 30 - k * 3), 3.2, semilla=k + 8, fuerza=120)
                EF.chispas(c, (58, Y - 18), 8, 10, semilla=fase + 4, cols=FUEGO)
            if f == "h2e":
                for k in range(3): EF.humo(c, (46 + k * 9, Y - 14 - k * 2), 2.6, semilla=k + 18, fuerza=110)

    def pose(cue, cad, rt, pt, rd, pd, mt, md, **k):
        P = dict(cue=cue, cad=cad, rt=rt, pt=pt, rd=rd, pd=pd, mt=mt, md=md, vuelo=1)
        P.update(k); return P
    V = ((24, 47), (23, 57), (30, 47), (32, 57))                       # a 3/4: los pies cerca, las rodillas bajo la cadera
    B = ((21, 47), (17, 57), (33, 47), (37, 57))
    POSES = {
        # en reposo, altivo y a 3/4 (el pecho hacia nosotros, como la cara): la llama en la palma delante del pecho, como en
        # el retrato, y el otro brazo suelto a su lado; la melena arde y se mueve, la llama de la palma late
        "idle": pose((27, 22), (27, 36), *V, (35, 37), (32, 32), giro="frente", fase=0),
        "i2": pose((27, 21), (27, 36), *V, (35, 37), (32, 31), giro="frente", fase=1, vuelo=2, incl=-1),
        "i3": pose((27, 21), (27, 36), *V, (35, 36), (32, 31), giro="frente", fase=2, vuelo=2, incl=-1, fal=-1),
        "i4": pose((27, 22), (27, 36), *V, (35, 36), (32, 32), giro="frente", fase=3, fal=-1),
        "i5": pose((27, 22), (27, 36), *V, (35, 37), (32, 32), giro="frente", fase=0, incl=1),
        "i6": pose((27, 22), (27, 36), *V, (35, 37), (32, 32), giro="frente", fase=1, incl=0, fal=1),
        # el paso: elegante, los cuatro tiempos por pie, la llama siempre en la palma; la melena se va atrás
        "w1": pose((28, 22), (27, 36), (25, 47), (22, 57), (30, 46), (32, 57), (34, 36), (33, 32), giro="frente", fase=0, vuelo=2, incl=-1),
        "w1b": pose((28, 23), (27, 37), (25, 48), (22, 57), (30, 47), (32, 57), (34, 37), (33, 33), giro="frente", fase=1, vuelo=2, incl=-1, fal=1),
        "w1c": pose((28, 21), (28, 35), (27, 46), (27, 54), (28, 46), (28, 57), (36, 36), (33, 31), giro="frente", fase=2, vuelo=3, incl=-2, fal=-1),
        "w1d": pose((28, 21), (28, 35), (30, 46), (31, 54), (26, 47), (24, 57), (37, 35), (33, 31), giro="frente", fase=3, vuelo=3, incl=-2, fal=-2),
        "w2": pose((28, 22), (28, 36), (30, 46), (33, 57), (25, 47), (23, 57), (37, 36), (33, 32), giro="frente", fase=0, vuelo=2, incl=-1),
        "w2b": pose((28, 23), (28, 37), (30, 47), (33, 57), (25, 48), (23, 57), (37, 37), (33, 33), giro="frente", fase=1, vuelo=2, incl=-1, fal=1),
        "w2c": pose((28, 21), (28, 35), (28, 46), (28, 57), (27, 46), (27, 54), (35, 36), (33, 31), giro="frente", fase=2, vuelo=3, incl=-2, fal=-1),
        "w2d": pose((28, 21), (28, 35), (26, 47), (24, 57), (30, 46), (31, 54), (34, 35), (33, 31), giro="frente", fase=3, vuelo=3, incl=-2, fal=-2),
        # la bola de fuego: recoge la llama atrás junto al hombro (el pecho gira hacia nosotros, la otra mano apunta), la
        # llama crece; la lanza con el giro (de lado y luego de espaldas, el brazo tendido) y la bola cruza y estalla lejos
        "ap": pose((27, 22), (27, 36), *B, (42, 29), (16, 29), giro="frente", fuego=2, fase=1, vuelo=1, cab=(-1, 0)),
        "a0": pose((26, 23), (27, 37), *B, (42, 30), (14, 32), giro="frente", fuego=3, fase=2, vuelo=1, fal=1, incl=1),
        "a1a": pose((28, 22), (28, 36), *B, (26, 34), (40, 28), fuego=0, fase=3, vuelo=3, incl=-1),
        "a1": pose((30, 22), (29, 37), (21, 48), (15, 57), (37, 46), (41, 57), (24, 35), (48, 27), giro="espalda", fuego=0, fase=0, vuelo=5, incl=-2, fal=-2, cab=(1, 0), risa=True),
        "a1b": pose((30, 22), (29, 37), (21, 48), (15, 57), (37, 46), (41, 57), (24, 35), (47, 28), giro="espalda", fuego=0, fase=1, vuelo=5, incl=-2, fal=-1, risa=True),
        "a2": pose((29, 22), (28, 37), (21, 48), (16, 57), (36, 46), (40, 57), (24, 36), (45, 29), giro="espalda", fuego=0, fase=2, vuelo=3, incl=-1, risa=True),
        "a3": pose((28, 22), (28, 36), (22, 47), (18, 57), (34, 47), (37, 57), (23, 36), (40, 31), fuego=1, fase=3, vuelo=2, incl=1, fal=1),
        "a4": pose((27, 22), (27, 36), *V, (35, 37), (32, 32), giro="frente", fuego=1, fase=0, vuelo=1),
        # Pira: junta las manos ante el pecho y la llama crece, alza la mano de fuego a lo alto (los brazos tendidos), la
        # baja de golpe señalando lejos (las rodillas acusan) y la columna de fuego cae sobre el cuadro; el fuego queda
        "h1p": pose((27, 23), (27, 37), (22, 48), (19, 57), (32, 48), (35, 57), (37, 34), (32, 32), giro="frente", fuego=2, fase=1, cab=(0, 1)),
        "h1a": pose((27, 21), (27, 36), *V, (40, 14), (31, 33), giro="frente", fuego=0, fuego_t=3, fase=2, vuelo=2, incl=1, cab=(0, -1)),
        "h1q": pose((27, 21), (27, 36), *V, (42, 15), (31, 33), giro="frente", fuego=0, fuego_t=3, fase=3, vuelo=2, incl=1),
        "h1b": pose((28, 23), (28, 37), (21, 48), (17, 57), (34, 47), (37, 57), (24, 37), (46, 28), giro="espalda", fuego=0, fase=0, vuelo=4, incl=-2, fal=-2),
        "h1c": pose((28, 24), (28, 38), (21, 49), (17, 57), (34, 48), (37, 57), (24, 38), (46, 29), giro="espalda", fuego=0, fase=1, vuelo=3, incl=-1, fal=-1, risa=True),
        "h1d": pose((28, 22), (28, 37), (22, 48), (18, 57), (34, 47), (37, 57), (23, 37), (42, 31), fuego=1, fase=2, vuelo=2, incl=1, fal=1),
        "h1e": pose((27, 22), (27, 36), *V, (35, 37), (32, 32), giro="frente", fuego=1, fase=3, vuelo=1),
        # Muro de fuego: se agacha con la mano de fuego baja y atrás (de frente), barre el suelo hacia delante y la línea
        # de llamas se levanta de cerca a lejos; queda con el brazo tendido hacia el muro, y se yergue
        "h2p": pose((27, 24), (27, 38), (21, 48), (17, 57), (33, 48), (36, 57), (38, 35), (24, 37), giro="frente", fuego=2, fase=1, cab=(0, 1), fal=1),
        "h2a": pose((26, 26), (27, 40), (20, 50), (16, 57), (33, 49), (36, 57), (40, 36), (17, 40), giro="frente", fuego=3, fase=2, fal=1, incl=1),
        "h2b": pose((28, 26), (28, 40), (20, 50), (16, 57), (35, 49), (38, 57), (25, 38), (38, 42), fuego=1, fase=3, vuelo=3, incl=-1),
        "h2c": pose((29, 25), (29, 39), (21, 49), (16, 57), (36, 48), (40, 57), (24, 38), (46, 39), giro="espalda", fuego=0, fase=0, vuelo=4, incl=-2, fal=-2),
        "h2d": pose((29, 24), (29, 38), (21, 48), (16, 57), (36, 47), (40, 57), (24, 37), (46, 35), giro="espalda", fuego=0, fase=1, vuelo=3, incl=-1, fal=-1, risa=True),
        "h2e": pose((28, 22), (28, 37), (22, 48), (18, 57), (34, 47), (37, 57), (23, 37), (41, 31), fuego=1, fase=2, vuelo=2, fal=1),
        "h2f": pose((27, 22), (27, 36), *V, (35, 37), (32, 32), giro="frente", fuego=1, fase=3, vuelo=1),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "brasa"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
