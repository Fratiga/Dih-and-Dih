"""El Primer Engranaje en el tablero, dibujado pieza a pieza (31-dic-2026) con la lista de correcciones de la memoria
feedback_heroes_tablero_animacion. Es un gigante (2×2): va en el lienzo grande de tablero_heroes (LienzoGigante) y el
juego lo escala. Revisar con revisar_heroe.py engranaje.

Del retrato: un autómata de placas de colores casi de frente. La cabeza de marco gris oscuro con la cara blanca, el visor
azul, la rejilla de la boca, la cresta roja y los dos cuernos amarillos en V; las alas rojas con el filo blanco detrás de
los hombros; la hombrera roja (cerca) y la verde (lejos) con su tornillo gris; el peto negro con la V blanca y el gran
engranaje de bronce; la cintura gris con estrías. El arma, decidida por el usuario el 31-dic: una cyber-espada, hoja de
acero oscuro con el filo de energía cian y las juntas de los segmentos, en la mano verde (la que alza en el retrato); se
alza por el lado derecho de la cabeza, nunca por detrás.

Habilidades (datos de la Fractura): Reparar (repara 6 a sus máquinas a 2 casillas) y Línea de montaje (monta un autómata a
su lado: usa la espada como soplete).

Se llama desde tablero_heroes.engranaje(): fotos(TH) recibe el módulo tablero_heroes."""
import math

CABEZA = [                     # 16 de ancho, casi de frente: marco, cresta roja, visor, cara blanca con la rejilla
    ".....kdRRrdk....",
    "....kDdRRrddk...",
    "...kDddRRrdddk..",
    "..kDdddRRrddddk.",
    ".kDdVVVVVVVVVdk.",
    ".kDdVvvvvvvvVdk.",
    ".kDdVvvvvvvvVdk.",
    ".kDdVVVVVVVVVdk.",
    ".kdwwwwwwwwWWdk.",
    ".kdwwwwwwWwWWdk.",
    ".kdwggggwgggWdk.",
    ".kdwwwwwwWwWWdk.",
    ".kdwggggwgggWdk.",
    "..kdwwwwwWWWdk..",
    "...kddddddddk...",
    "....kkkkkkkk....",
]

SECUENCIAS = {
    # en reposo: el visor barre de lado a lado, el engranaje del pecho gira, las alas se ajustan, la espada zumba (el
    # filo parpadea), suelta vapor por la espalda y aprieta el puño rojo
    "reposo": [("idle", 220), ("i2", 160), ("i3", 160), ("i4", 200), ("i5", 160), ("i6", 120), ("i7", 160), ("i8", 220)],
    # el paso de máquina: pisadas pesadas con polvo, el tronco sube y baja, el puño y la espada se balancean un poco
    "paso": [("w1", 140), ("w1b", 100), ("w1c", 100), ("w1d", 110), ("w2", 140), ("w2b", 100), ("w2c", 100), ("w2d", 110)],
    # el tajo de la cyber-espada: el filo se enciende, la alza por el lado de la cabeza, la descarga en un solo arco en
    # diagonal (estela cian), el contacto con chispas, aguanta, la recoge con el peso y vuelve a la guardia
    "ataque": [("idle", 160), ("ap", 160), ("a0", 240), ("a1a", 60), ("a1", 60), ("a1b", 90), ("a2", 160), ("a3", 120),
               ("a4", 130), ("a5", 160)],
    # Reparar: clava la espada, el engranaje del pecho gira y brilla, alza la mano roja abierta y el anillo verde nace de
    # los pies con tuercas y chispas que suben; recoge la espada
    "reparar": [("idle", 160), ("h1p", 180), ("h1a", 160), ("h1b", 200), ("h1c", 240), ("h1d", 180), ("h1e", 160)],
    # Línea de montaje: se agacha y apunta la espada al suelo a su lado como un soplete; entre chispas se montan las
    # piernas, el cuerpo y la cabeza del autómata, se le enciende el ojo y él se yergue
    "montaje": [("idle", 160), ("h2p", 180), ("h2a", 200), ("h2b", 200), ("h2c", 200), ("h2d", 260), ("h2e", 180)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "i8", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a3", "a4",
         "a5", "h1p", "h1d", "h1e", "h2p", "h2d", "h2e"]

TRAS_CABEZA = []
DETRAS = []
def fotos(TH, extra=False, solo=None):
    EF = TH.EF
    GW, GH, GS, GDY = TH.GW, TH.GH, TH.GS, TH.GDY
    BLANCO = ((226, 230, 240), (170, 172, 186), (116, 114, 132), (40, 36, 56))
    ROJO = ((240, 110, 96), (204, 46, 44), (150, 36, 42), (40, 20, 30))
    VERDE = ((96, 196, 108), (52, 160, 72), (40, 112, 60), (20, 40, 30))
    MARCO = ((100, 104, 120), (62, 62, 78), (44, 40, 60), (24, 20, 32))
    NEGRO = ((70, 66, 88), (46, 42, 60), (32, 28, 44), (18, 14, 24))
    GRIS = ((160, 164, 178), (122, 120, 130), (86, 86, 98), (36, 34, 44))
    AMARILLO = ((252, 220, 90), (244, 198, 44), (184, 136, 28))
    BRONCE = ((214, 160, 84), (168, 114, 54), (116, 74, 36))
    CIAN = ((236, 252, 255), (120, 230, 255), (40, 150, 220))
    ACERO = ((96, 104, 124), (62, 68, 86), (40, 44, 60))
    VER = EF.VERDE
    COLC = {"k": MARCO[3], "d": MARCO[1], "D": MARCO[0], "w": BLANCO[0], "W": BLANCO[1], "g": BLANCO[2], "v": CIAN[1],
            "V": (30, 42, 84), "r": ROJO[1], "R": ROJO[0]}
    POLVO = TH.POLVO
    LA, LB = 12, 13

    def caja(c, a, b, ancho, cols, pieza):
        TH.viga(c, a, b, ancho, cols, pieza)

    def puno(c, m, cols, pieza, tam=7):
        x, y = int(round(m[0])), int(round(m[1])); r = tam // 2
        TH.placa(c, [(x - r, y - r), (x + r, y - r), (x + r, y + r), (x - r, y + r)], cols, pieza)
        for i in (-1, 1): c.linea((x + i * 1.5, y - r + 1), (x + i * 1.5, y - 1), cols[2], pieza)

    def ala(c, base, tip, ancho, pieza):
        """el ala roja: una hoja alta que se estrecha hacia la punta, con el filo blanco por el medio"""
        dx, dy = tip[0] - base[0], tip[1] - base[1]; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
        pts = [(base[0] + nx * ancho, base[1] + ny * ancho), (tip[0] + nx * 1, tip[1] + ny * 1), tip, (base[0] - nx * ancho, base[1] - ny * ancho)]
        c.poli(pts, ROJO[1], pieza, lambda X, Y: ROJO[0] if ((X - base[0]) * nx + (Y - base[1]) * ny) > ancho * 0.45 else
               (ROJO[2] if ((X - base[0]) * nx + (Y - base[1]) * ny) < -ancho * 0.4 else ROJO[1]))
        for k in range(3, int(L) - 2):                                       # el filo blanco
            t = k / L; w = ancho * (1 - t) * 0.25
            c.pon(base[0] + dx * t + nx * w, base[1] + dy * t + ny * w, BLANCO[0], pieza)
            if k < L * 0.7: c.pon(base[0] + dx * t + nx * (w + 1), base[1] + dy * t + ny * (w + 1), BLANCO[1], pieza)

    def engranaje(c, cx, cy, r, giro, brillo=0):
        """el engranaje de bronce del pecho: dientes que giran con giro y el centro amarillo"""
        for k in range(8):
            a = giro + k * math.pi / 4
            for s in (r - 0.5, r + 0.5, r + 1.5):
                c.pon(cx + math.cos(a) * s, cy + math.sin(a) * s, BRONCE[1] if s < r + 1 else BRONCE[2], "_engranaje")
                c.pon(cx + math.cos(a + 0.14) * s, cy + math.sin(a + 0.14) * s, BRONCE[1], "_engranaje")
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                d = math.hypot(x - cx, y - cy)
                if d <= r: c.pon(x, y, BRONCE[0] if (x - cx) + (y - cy) < -1.5 else (BRONCE[1] if d > 1.6 else AMARILLO[1]), "_engranaje")
        if brillo:
            for y in range(int(cy - 1), int(cy + 2)):
                for x in range(int(cx - 1), int(cx + 2)): c.pon(x, y, VER[0] if brillo == 2 else AMARILLO[0], "_engranaje")

    def espada(c, m, a, ext=1.0, viva=0):
        """la cyber-espada empuñada: el mango atraviesa el puño (se dibuja antes) y su pomo cian asoma por detrás; la guarda
        va justo delante del puño y de ella sale la hoja de acero con el filo de energía y las juntas de los segmentos"""
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for k in range(-6, 5):
            for t in (-0.5, 0.5): c.pon(m[0] + ux * k + vx * t, m[1] + uy * k + vy * t, GRIS[2] if t > 0 else GRIS[1], "espada")
        for t in (-0.5, 0.5): c.pon(m[0] - ux * 7 + vx * t, m[1] - uy * 7 + vy * t, CIAN[1], "espada")          # el pomo
        for t in range(-4, 5):                                                                              # la guarda
            for k in (4, 5): c.pon(m[0] + ux * k + vx * t, m[1] + uy * k + vy * t, GRIS[0] if t < 0 else GRIS[2], "espada")
        c.pon(m[0] + ux * 4.5, m[1] + uy * 4.5, CIAN[1], "espada")
        largo = int(6 + 25 * ext)
        for k in range(6, largo):
            x, y = m[0] + ux * k, m[1] + uy * k; punta = k > largo - 4
            for t in (-1.5, -0.5, 0.5, 1.5):
                if punta and abs(t) > 1.5 - (k - (largo - 4)) * 0.5: continue
                if t > 1: col = CIAN[0] if (viva or k % 2) else CIAN[1]                   # el filo de energía
                elif t > 0: col = CIAN[2] if k % 3 == 0 else ACERO[0]
                else: col = ACERO[1] if t > -1 else ACERO[2]
                if (k - 6) % 6 == 5 and t < 1: col = ACERO[2]                               # las juntas de los segmentos
                c.pon(x + vx * t, y + vy * t, col, "espada")
        return (m[0] + ux * largo, m[1] + uy * largo)

    def puno_rot(c, m, a, cols, pieza):
        """el puño blanco cerrado sobre el mango, girado con la hoja: los nudillos hacia la guarda"""
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for i in range(-6, 7):
            for j in range(-6, 7):
                p, q = i / 2, j / 2                                               # a lo largo del mango y de través
                if abs(p) > 3 or abs(q) > 3: continue
                col = cols[0] if q < -1.5 else (cols[2] if q > 1.5 else cols[1])
                if p > 2.2: col = cols[1] if q < 0 else cols[2]                         # los nudillos
                c.pon(m[0] + ux * p + vx * q, m[1] + uy * p + vy * q, col, pieza)
        for q in (-1, 1): c.pon(m[0] + ux * 2.5 + vx * q, m[1] + uy * 2.5 + vy * q, cols[2], pieza)

    AUTO = [                                   # el autómata de Nernib a la escala del lienzo del gigante (×1/1,7)
        ".....kk.....",
        ".....cb.....",
        "...kkkkkk...",
        "...kaabbck..",
        "...kaebeck..",
        "...kabccck..",
        "...kabbbck..",
        "..kkkkkkkkk.",
        "..kgabbbgck.",
        "..kabcbbcck.",
        "..kabcbbckhk",
        "..kabcbbkghg",
        "..kabbbbckhk",
        "...kbbcck...",
        "...kbckbk...",
        "...kbk.kck..",
        "...kbk.kck..",
        "..kbbk.kcck.",
        "..kkkk.kkkk.",
    ]
    AUTO_COL = {"a": (200, 160, 86), "b": (150, 112, 56), "c": (98, 72, 38), "k": (20, 15, 20), "e": (255, 210, 122),
                "g": (156, 158, 164), "h": (114, 116, 122)}
    def automata(c, x, etapa, ojo=False):
        """el autómata nuevo, montado de abajo arriba: piernas, cuerpo con la pinza, cabeza; el ojo se enciende al final"""
        desde = {1: 13, 2: 7, 3: 0}[etapa]
        x0, y0 = int(x) - 6, GS - len(AUTO) + 1
        for j, fila in enumerate(AUTO):
            if j < desde: continue
            for i, ch in enumerate(fila):
                if ch == ".": continue
                col = AUTO_COL[ch] if (ch != "e" or ojo) else AUTO_COL["c"]
                EF.fx(c, x0 + i, y0 + j, col, 255)

    def pinta(P, f):
        c = TH.LienzoGigante(GW, GH + GDY, CIAN[1], TH.EQ)
        c.fuerte = ("espada", "puno"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza.startswith("brazo") or pieza.startswith("puno") or pieza == "espada": c.trazo.append((int(round(x)), int(round(y + GDY)), pieza))
            _p(x, y, col, pieza)
        c.pon = pon
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0); baja = P.get("baja", 0)
        S = (48 + lean[0], 32 + lean[1] + bob + baja)
        H = (47 + lean[0] * 0.35, 56 + bob + baja)
        c.S, c.H = S, H
        hn, hf = (S[0] - 15, S[1] + 6), (S[0] + 15, S[1] + 5)
        rel = (lambda q: (S[0] + q[0], S[1] + q[1])) if P.get("rel") else (lambda q: q)
        mn = rel(P["mn"]) if "mn" in P else (S[0] - 18, S[1] + 29); mf = rel(P["mf"]) if "mf" in P else (S[0] + 20, S[1] + 28)
        pies = P.get("pies", ((40, 0), (56, 0)))
        alas = P.get("alas", 0.0)
        # las alas rojas detrás de los hombros
        ala(c, (S[0] - 9, S[1] + 3), (S[0] - 21 - alas * 3, S[1] - 22 + alas * 2), 4.5, "ala_n")
        ala(c, (S[0] + 9, S[1] + 2), (S[0] + 19 + alas * 3, S[1] - 21 + alas * 2), 4.0, "ala_f")
        # la pierna de lejos
        def pierna(k, cad, pie, lift, cols, pieza):
            pz = (pie, GS - lift)
            rod, _ = TH._ik(cad, (pz[0], pz[1] - 3), 13, 13, lambda x, y: x)   # la rodilla siempre hacia delante
            caja(c, cad, rod, 10, cols, pieza); caja(c, rod, (pz[0], pz[1] - 3), 9, cols, pieza)
            TH.placa(c, [(rod[0] - 4, rod[1] - 3), (rod[0] + 4, rod[1] - 3), (rod[0] + 5, rod[1] + 2), (rod[0] - 3, rod[1] + 3)], BRONCE + (MARCO[3],), pieza + "_rodilla")
            TH.placa(c, [(pz[0] - 5, pz[1] - 4), (pz[0] + 4, pz[1] - 4), (pz[0] + 7, pz[1]), (pz[0] - 5, pz[1])], cols, pieza + "_pie")
        pierna(1, (H[0] + 6, H[1] + 1), pies[1][0], pies[1][1], MARCO, "pierna_f")
        # el brazo de lejos (verde) con la espada
        cf, mf = TH._ik(hf, mf, LA, LB, P.get("codo_f", lambda x, y: y))
        c.mf, c.cf = mf, cf
        sa = angulo_hoja(P, cf, mf)
        c.sa = sa
        caja(c, hf, cf, 9, VERDE + (VERDE[3],), "brazo_f"); caja(c, cf, mf, 10, VERDE + (VERDE[3],), "brazo_f")
        TH.ovalo_seg(c, cf[0], cf[1], 2.5, 2.5, GRIS[:3], "brazo_f_codo")
        ext = P.get("ext", 1.0)
        if "apunta" in P: ext = max(0.2, (math.dist(mf, P["apunta"]) - 6) / 25)          # el soplete toca la pieza
        c.tip = espada(c, mf, sa, ext, P.get("viva", 0))
        puno_rot(c, mf, sa, BLANCO, "puno_f")
        # la cintura y la pelvis, el peto negro con la V blanca y el engranaje
        TH.placa(c, [(H[0] - 9, H[1] - 8), (H[0] + 9, H[1] - 8), (H[0] + 10, H[1] + 3), (H[0] - 10, H[1] + 3)], GRIS, "cintura")
        for x in range(int(H[0]) - 7, int(H[0]) + 8, 3): c.linea((x, H[1] - 6), (x, H[1] + 1), GRIS[2], "_estria")
        hin = P.get("hincha", 0)
        TH.placa(c, [(S[0] - 13 - hin, S[1] - 1), (S[0] + 13 + hin, S[1] - 1), (S[0] + 11, S[1] + 14), (H[0] + 9, H[1] - 8), (H[0] - 9, H[1] - 8), (S[0] - 11, S[1] + 14)], NEGRO, "torso")
        c.poli([(S[0] - 10, S[1] + 1), (S[0] - 7, S[1] + 1), (S[0], S[1] + 13), (S[0] + 7, S[1] + 1), (S[0] + 10, S[1] + 1), (S[0], S[1] + 18)], BLANCO[0], "_v",
               lambda X, Y: BLANCO[0] if X < S[0] else BLANCO[1])
        engranaje(c, S[0], S[1] + 8, 3.5, P.get("giro", 0.0), P.get("brilla", 0))
        # la pierna de cerca
        pierna(0, (H[0] - 6, H[1] + 2), pies[0][0], pies[0][1], GRIS, "pierna_n")
        # el brazo de cerca (rojo)
        cn, mn = TH._ik(hn, mn, LA, LB, P.get("codo_n", lambda x, y: -x + y * 0.3))
        c.mn, c.cn = mn, cn
        caja(c, hn, cn, 9, ROJO, "brazo_n"); caja(c, cn, mn, 10, ROJO, "brazo_n")
        TH.ovalo_seg(c, cn[0], cn[1], 2.5, 2.5, GRIS[:3], "brazo_n_codo")
        if P.get("palma"):                                                   # la mano abierta
            x, y = int(mn[0]), int(mn[1])
            TH.placa(c, [(x - 3, y - 3), (x + 3, y - 3), (x + 3, y + 2), (x - 3, y + 2)], BLANCO, "puno_n")
            for i in (-2, 0, 2): c.linea((x + i, y - 3), (x + i, y - 6), BLANCO[1], "puno_n")
        else: puno(c, mn, BLANCO, "puno_n")
        # las hombreras con su tornillo
        for (hx, hy, cols, pz, w) in ((hn[0], hn[1] - 3, ROJO, "hombro_n", 7), (hf[0], hf[1] - 3, VERDE + (VERDE[3],), "hombro_f", 6)):
            TH.placa(c, [(hx - w, hy - 5), (hx + w, hy - 5), (hx + w, hy + 5), (hx - w, hy + 5)], cols, pz)
            TH.ovalo_seg(c, hx, hy, 2.6, 2.6, GRIS[:3], pz + "_tornillo")
        # la cabeza: cuernos amarillos en V, el marco, el visor y la rejilla
        cab = P.get("cab", (0, 0)); x0, y0 = int(round(S[0] - 7 + cab[0])), int(round(S[1] - 21 + cab[1]))
        for lado, bx in ((-1, x0 + 5), (1, x0 + 11)):
            for k in range(12):
                t = k / 11; x = bx + lado * (k * 0.6); y = y0 + 2 - k
                for j in (-1, 0, 1, 2) if k < 7 else (-1, 0, 1): c.pon(x + j, y, AMARILLO[0] if j < 0 else (AMARILLO[1] if j == 0 else AMARILLO[2]), "cuernos%d" % lado)
        for j, fila in enumerate(CABEZA):
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x0 + i, y0 + j, COLC[ch], "cabeza")
        ojo = P.get("ojo", 9)                                                # la luz que barre el visor
        c.pon(x0 + ojo, y0 + 5, CIAN[0], "cabeza"); c.pon(x0 + ojo + 1, y0 + 5, CIAN[0], "cabeza"); c.pon(x0 + ojo, y0 + 6, CIAN[0], "cabeza")
        c.cabeza_c = (x0 + 7, y0 + 6)
        cabp = {q for q, v in c.px.items() if v[1].startswith("cabeza") or v[1].startswith("cuernos")}
        junto = {(x + dx, y + dy) for (x, y) in cabp for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
        toca = {(x, y) for (x, y, p) in c.trazo if (x, y) in junto}
        if toca: DETRAS.append((f, len(toca)))
        efectos(c, P, f)
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR + GDY
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue
            if al >= hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    def geom(P):
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0); baja = P.get("baja", 0)
        S = (48 + lean[0], 32 + lean[1] + bob + baja)
        mf = ((S[0] + P["mf"][0], S[1] + P["mf"][1]) if P.get("rel") else P["mf"]) if "mf" in P else (S[0] + 20, S[1] + 28)
        hf = (S[0] + 15, S[1] + 5)
        cf, mf = TH._ik(hf, mf, LA, LB, P.get("codo_f", lambda x, y: y))
        return mf, angulo_hoja(P, cf, mf)

    def angulo_hoja(P, cf, mf):
        """la hoja sale del puño: o sigue al antebrazo con la muñeca mu (grados), o apunta a un sitio"""
        if "apunta" in P: return math.atan2(P["apunta"][1] - mf[1], P["apunta"][0] - mf[0])
        return math.atan2(mf[1] - cf[1], mf[0] - cf[0]) + math.radians(P.get("mu", -40))

    CADENA = ["a0", "a1a", "a1", "a1b"]
    def estela(c, f):
        """lo que barre la hoja desde el fotograma anterior: la mitad de fuera de la hoja arrastrada entre las dos poses,
        maciza, en tres tonos cian (el claro en lo reciente), por detrás de la figura"""
        i = CADENA.index(f)
        (ma, aa), (mb, ab) = geom(POSES[CADENA[i - 1]]), geom(POSES[CADENA[i]])
        ab = aa + (ab - aa + math.pi) % (2 * math.pi) - math.pi
        n = 140
        for s in range(n + 1):
            t = s / n; m = (ma[0] + (mb[0] - ma[0]) * t, ma[1] + (mb[1] - ma[1]) * t); a = aa + (ab - aa) * t
            desde = 0.85 - 0.45 * t
            col = CIAN[2] if t < 0.4 else (CIAN[1] if t < 0.8 else CIAN[0])
            for k in range(6, 31):
                if k / 31 < desde: continue
                x, y = m[0] + math.cos(a) * k, m[1] + math.sin(a) * k
                for (dx, dy) in ((0, 0), (1, 0), (0, 1)): c.tras.append((round(x + dx), round(y + dy), col, 255))

    def efectos(c, P, f):
        if f == "i6":                                                        # el vapor por la espalda
            for k in range(5): EF.fx(c, c.S[0] - 14 - k, c.S[1] - 2 - k * 1.5, (220, 224, 230), 210 - k * 25)
        for nombre, n in (("w1", 1), ("w2", 0)):
            if f == nombre:
                x = P["pies"][n][0]
                for k in range(5): EF.fx(c, x - 5 + k * 2.5, GS - 1 - (k % 2), POLVO[k % 3], 210)
        if f in ("a1a", "a1", "a1b"): estela(c, f)
        if f == "ap": EF.brillo(c, c.mf, 3, CIAN[1], 160)
        if f == "a1b":
            x, y = c.tip; y = min(y, GS - 7); EF.impacto(c, x, y, 7, cols=CIAN); EF.chispas(c, (x, y - 2), 6, 5, semilla=4, cols=CIAN)
            for k in range(6): EF.fx(c, min(x - 7 + k * 3, 104), GS - 1 - (k % 2), POLVO[k % 3], 220)
        if f == "a2":
            x, y = c.tip; EF.humo(c, (x, GS - 4), 4, semilla=3, cols=POLVO, fuerza=170); EF.chispas(c, (x, min(y, GS - 7)), 3, 4, semilla=6, cols=CIAN)
        # Reparar
        if f in ("h1a", "h1b", "h1c", "h1d"):
            EF.brillo(c, (c.S[0], c.S[1] + 8), 4 if f != "h1d" else 3, VER[0], 200)
        if f in ("h1b", "h1c"):
            EF.brillo(c, c.mn, 3, VER[0], 220)
            TH.aro(c, c.H[0], GS, 20 if f == "h1b" else 30, 4.5 if f == "h1b" else 6, cols=VER)
            TH.motas(c, (c.H[0], GS - 10), 10 if f == "h1b" else 16, 24, cols=VER, semilla=4, sube=12)
            for k in range(3 if f == "h1b" else 5):                          # tuercas que suben
                x = c.H[0] - 22 + k * 11; y = GS - 8 - (k % 2) * 6 - (6 if f == "h1c" else 0)
                for (dx, dy) in ((0, 0), (1, 0), (0, 1), (1, 1)): EF.fx(c, x + dx, y + dy, GRIS[0] if (dx + dy) % 2 else VER[1], 230)
        if f == "h1d": TH.motas(c, (c.H[0], GS - 20), 8, 24, cols=VER, semilla=7, sube=14)
        # Línea de montaje
        X = AUTO_X
        if f in ("h2a", "h2b", "h2c"):
            x, y = c.tip; y = min(y, GS - 6); EF.impacto(c, x, y, 4, cols=CIAN); EF.chispas(c, (x, y - 1), 6, 5, semilla={"h2a": 1, "h2b": 2, "h2c": 3}[f], cols=((255, 250, 220), (255, 210, 120), CIAN[1]))
        etapa = {"h2a": 1, "h2b": 2, "h2c": 3, "h2d": 3, "h2e": 3}.get(f, 0)
        if etapa: automata(c, X, etapa, ojo=f in ("h2d", "h2e"))
        if f == "h2d": TH.aro(c, X, GS, 9, 2.5, cols=EF.ORO); EF.brillo(c, (X + 1, GS - 20), 3, CIAN[0], 200)

    AUTO_X = 79
    def pose(**k): return dict(k)
    def paso(fn, ln, ff, lf, **k): return pose(pies=((40 + fn, ln), (56 + ff, lf)), **k)
    FF = lambda x, y: x + y * 0.4
    POSES = {
        # el reposo
        "idle": pose(ojo=9, giro=0.0, rel=True, mf=(20, 28), mu=-40),
        "i2": pose(ojo=7, giro=0.2, bob=-1, hincha=1),
        "i3": pose(ojo=5, giro=0.4, bob=-1, hincha=1, alas=0.4, viva=1),
        "i4": pose(ojo=5, giro=0.6, cab=(-1, 0), alas=0.6),
        "i5": pose(ojo=7, giro=0.8, cab=(0, 0), alas=0.3, viva=1),
        "i6": pose(ojo=9, giro=1.0, bob=1, alas=0.0),
        "i7": pose(ojo=10, giro=1.2, cab=(1, 0), mn=(30, 59), viva=1),
        "i8": pose(ojo=9, giro=1.4, cab=(1, 0)),
        # el paso pesado
        "w1": paso(6, 0, -6, 0, bob=2, lean=(1, 1), mn=(-19, 28), mf=(17, 27), giro=0.0, mu=-50, rel=True),
        "w1b": paso(3, 0, -3, 5, bob=0, lean=(1, 0), mn=(-18, 28), mf=(18, 27), giro=0.2, mu=-46, rel=True),
        "w1c": paso(0, 0, 1, 7, bob=-1, lean=(0, -1), mn=(-17, 28), mf=(19, 27), giro=0.4, mu=-42, rel=True),
        "w1d": paso(-3, 0, 4, 3, bob=0, lean=(-1, 0), mn=(-16, 29), mf=(20, 27), giro=0.6, mu=-38, rel=True),
        "w2": paso(-6, 0, 6, 0, bob=2, lean=(-1, 1), mn=(-15, 29), mf=(22, 27), giro=0.8, mu=-34, rel=True),
        "w2b": paso(-3, 5, 3, 0, bob=0, lean=(-1, 0), mn=(-16, 29), mf=(21, 27), giro=1.0, mu=-38, rel=True),
        "w2c": paso(1, 7, 0, 0, bob=-1, lean=(0, -1), mn=(-17, 28), mf=(20, 27), giro=1.2, mu=-42, rel=True),
        "w2d": paso(4, 3, -3, 0, bob=0, lean=(1, 0), mn=(-18, 28), mf=(18, 27), giro=1.4, mu=-46, rel=True),
        # el tajo de la cyber-espada
        "ap": pose(bob=1, lean=(-1, 0), rel=True, mf=(29, 17), mu=-35, viva=1, ojo=11),
        "a0": pose(bob=-1, lean=(-3, -1), rel=True, mf=(21, -14), mu=12, viva=1, mn=(-20, 19), ojo=11, alas=0.6),
        "a1a": pose(lean=(1, 0), rel=True, mf=(30, -7), mu=-15, viva=1, ojo=12),
        "a1": pose(lean=(2, 1), rel=True, mf=(34, 5), mu=-15, viva=1, mn=(-21, 18), pies=((38, 0), (60, 0))),
        "a1b": pose(bob=1, lean=(4, 3), rel=True, mf=(26, 20), mu=20, viva=1, mn=(-21, 18), pies=((38, 0), (62, 0)), alas=-0.3),
        "a2": pose(bob=1, lean=(4, 3), rel=True, mf=(26, 20), mu=22, mn=(-21, 18), pies=((38, 0), (62, 0)), alas=-0.3),
        "a3": pose(bob=2, lean=(4, 3), rel=True, mf=(25, 21), mu=-5, mn=(-19, 20), pies=((38, 0), (60, 0))),
        "a4": pose(bob=-1, lean=(-1, -1), rel=True, mf=(23, 23), mu=-35, alas=0.4),
        "a5": pose(bob=1),
        # Reparar: clava la espada a su lado, el engranaje gira y brilla, la mano roja abierta en alto
        "h1p": pose(bob=1, rel=True, mf=(21, 23), giro=0.4, brilla=1, apunta=(72, GS)),
        "h1a": pose(rel=True, mf=(21, 23), mn=(-23, -6), palma=True, codo_n=lambda x, y: -x + y, giro=0.9, brilla=2, hincha=1, apunta=(72, GS)),
        "h1b": pose(bob=-1, rel=True, mf=(21, 23), mn=(-24, -9), palma=True, codo_n=lambda x, y: -x + y, giro=1.4, brilla=2, hincha=2, alas=0.6, apunta=(72, GS)),
        "h1c": pose(bob=-1, rel=True, mf=(21, 23), mn=(-24, -9), palma=True, codo_n=lambda x, y: -x + y, giro=1.9, brilla=2, hincha=2, alas=0.6, apunta=(72, GS)),
        "h1d": pose(rel=True, mf=(21, 23), mn=(-22, -2), palma=True, codo_n=lambda x, y: -x + y, giro=2.3, brilla=1, hincha=1, apunta=(72, GS)),
        "h1e": pose(bob=1, giro=2.6),
        # Línea de montaje: agachado, la espada como soplete hacia el autómata
        "h2p": pose(baja=4, lean=(2, 1), rel=True, mf=(24, 17), ext=1.0, pies=((38, 0), (58, 0)), apunta=(79, GS - 2)),
        "h2a": pose(baja=5, lean=(3, 2), rel=True, mf=(24, 17), viva=1, pies=((38, 0), (58, 0)), apunta=(79, GS - 3)),
        "h2b": pose(baja=5, lean=(3, 1), rel=True, mf=(24, 17), viva=1, pies=((38, 0), (58, 0)), apunta=(80, GS - 9)),
        "h2c": pose(baja=5, lean=(3, 0), rel=True, mf=(24, 17), viva=1, pies=((38, 0), (58, 0)), apunta=(79, GS - 15)),
        "h2d": pose(baja=2, lean=(1, 0), rel=True, mf=(23, 21), mu=-30, cab=(1, 1), ojo=11, pies=((38, 0), (58, 0))),
        "h2e": pose(bob=0, cab=(1, 0), ojo=11),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "engranaje"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
