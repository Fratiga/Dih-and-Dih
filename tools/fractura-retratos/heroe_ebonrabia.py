"""Ebonrabia en el tablero, dibujado pieza a pieza (31-dic-2026) con la lista de correcciones de la memoria
feedback_heroes_tablero_animacion. Es un gigante (2×2): va en el lienzo grande de tablero_heroes (LienzoGigante) y el
juego lo escala. Revisar con revisar_heroe.py ebonrabia.

Del retrato y de las referencias del usuario (31-dic): simio enorme y encorvado, de la sangre del Behemoth. La cabeza casi
de frente como en el retrato: frente oscura y pesada, ojos rojos hundidos, hocico malva de babuino con los colmillos que
suben desde la mandíbula y dos pinchos en la barbilla, orejas puntiagudas y la cresta de pelo con las puntas de oro. Los
cuernos larguísimos hacia los lados, oliva con franjas en zigzag, que acaban curvándose hacia arriba. Melena y brazos de
pelo gris oscuro con el borde dentado (desgreñado), el pecho y la barriga malva desnudos, las manos malva apoyadas en los
nudillos; las patas de atrás de felino, de piel oscura, con garras; la cola de león con su mechón.

Habilidades (datos de la Fractura): Rugido (los enemigos a 2 casillas quedan con −2 de ataque y trabados) y Salto del
trueno (salta a 3 casillas y golpea alrededor al caer). Su furia: los brazos echan chispas cuando golpea.

Se llama desde tablero_heroes.ebonrabia(): fotos(TH) recibe el módulo tablero_heroes."""
import math

CARA = [                       # 16 de ancho: frente de pelo, ojos rojos hundidos bajo la ceja, hocico malva largo
    "....FFFFFFFF....",
    "..FFGGGGFFFFFF..",
    ".FGGFFFFFFFFFFF.",
    "fFFffffffffffFFf",
    "ffqRrqpppppqRrqf",
    "fFqqqpppPPppqqFf",
    ".fFqppppPPpppqf.",
    ".fFqpppPPPppqFf.",
    "..fqppPPPPPpqf..",
    "..fqpnPPPPnpqf..",
    "..fqPPPPPPPPqf..",
]
BOCA_CERRADA = [
    "..wqqmmmmmmqqw..",
    "..wWqqPPPPqqWw..",
    "...fqPPPPPPqf...",
    "....fqqqqqqf....",
]
def boca_abierta(n):
    return (["..wqmwmwmwmwqw..", "..WqmmmmmmmmqW.."] + ["...qmmmmmmmmq..."] * max(0, n - 2)
            + ["...qmttttttmq...", "...fqwmwmwmqf...", "....fqqqqqqf...."])

SECUENCIAS = {
    # en reposo: respira hondo (el pecho se hincha y los hombros suben), resopla por la nariz, se le eriza la cresta,
    # golpea el suelo con los nudillos, gira la cabeza buscando a quién aplastar; la cola se mece
    "reposo": [("idle", 240), ("i2", 180), ("i3", 220), ("i4", 140), ("i5", 200), ("i6", 120), ("i7", 110), ("i8", 220)],
    # el paso sobre los nudillos: brazo y pata contraria a la vez, el cuerpo se balancea y cae con peso (polvo bajo el
    # puño que apoya), la cabeza y la cola con retraso
    "paso": [("w1", 150), ("w1b", 100), ("w1c", 100), ("w1d", 110), ("w2", 150), ("w2b", 100), ("w2c", 100), ("w2d", 110)],
    # el doble martillo: se agacha, se yergue con los dos puños juntos delante rugiendo, los descarga en un arco (estela),
    # revienta el suelo (anillo, grietas, chispas de furia en los brazos), aguanta, los arranca y vuelve con rebote
    "ataque": [("idle", 160), ("ap", 160), ("a0", 260), ("a1a", 60), ("a1", 70), ("a1b", 100), ("a2", 160), ("a3", 120),
               ("a4", 130), ("a5", 160)],
    # Rugido: toma aire hinchando el pecho, se alza sobre las patas, se golpea el pecho con un puño y con el otro, y ruge
    # adelantando la cabeza con los brazos abiertos: las ondas salen de la boca y el anillo del área nace de los pies
    "rugido": [("idle", 160), ("h1p", 220), ("h1a", 140), ("h1b", 110), ("h1c", 110), ("h1d", 260), ("h1e", 240), ("h1f", 180)],
    # Salto del trueno: se agacha hasta el suelo (chispas azules en los brazos), salta, arriba con los brazos delante y
    # su sombra en el suelo, cae en picado y revienta el suelo con los dos puños (anillo del trueno, rayos, polvo)
    "salto": [("idle", 160), ("h2p", 220), ("h2a", 100), ("h2b", 160), ("h2c", 80), ("h2d", 120), ("h2e", 240), ("h2f", 180)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "i8", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a3", "a4",
         "a5", "h1p", "h1d", "h1e", "h1f", "h2p", "h2d", "h2e", "h2f"]

TRAS_CABEZA = []
DETRAS = []
def fotos(TH, extra=False, solo=None):
    EF = TH.EF
    GW, GH, GS, GDY = TH.GW, TH.GH, TH.GS, TH.GDY
    PELO = ((122, 120, 126), (84, 84, 96), (56, 52, 70), (38, 34, 48))       # luz, medio, sombra, hondo
    PELO_T = ((90, 88, 100), (64, 62, 76), (44, 40, 56), (30, 27, 38))       # el brazo y la pata de atrás
    PIEL = ((112, 94, 114), (86, 70, 92), (60, 50, 68))                      # patas de atrás y cola, sin pelo
    PIEL_T = ((84, 70, 88), (64, 52, 70), (46, 38, 54))
    MALVA = ((178, 150, 162), (140, 112, 130), (112, 88, 108), (84, 66, 88))
    CUERNO = ((166, 166, 126), (136, 138, 108), (100, 100, 86), (70, 68, 66))
    ORO = ((236, 216, 166), (204, 178, 120), (150, 122, 72))
    GARRA = ((236, 226, 200), (180, 168, 140))
    COLC = {"F": PELO[1], "G": PELO[0], "f": PELO[2], "p": MALVA[0], "P": MALVA[1], "q": MALVA[2], "r": (220, 40, 36),
            "R": (255, 150, 110), "n": (60, 40, 56), "w": (238, 230, 206), "W": (196, 186, 160), "m": (70, 24, 34),
            "t": (186, 104, 116)}
    FURIA = ((255, 246, 210), (255, 200, 90), (220, 120, 40))                 # chispas de la furia
    TRUENO = (EF.BLANCO, (200, 224, 255), (120, 160, 230))
    RUGIDO = ((255, 236, 200), (240, 180, 110), (180, 110, 60))
    POLVO = TH.POLVO
    LA, LB = 24, 24                                                           # brazo y antebrazo

    def peluda(c, a, b, ancho, cols, pieza, lado=1, puas=True, muneca=False):
        """un tramo de brazo con pelo: el volumen de miembro, vetas claras a lo largo, el borde dentado por los dos lados
        (más largo por fuera, lado = +1/-1) y, si muneca, el mechón que cae sobre la mano"""
        TH.miembro(c, a, b, ancho, cols[1], cols[2], pieza, cols[0])
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L; nx, ny = -uy * lado, ux * lado
        r = ancho / 2
        k = 2.0; n = 0
        while k < L - 1:
            x, y = a[0] + ux * k, a[1] + uy * k
            # vetas: trazos cortos de luz por la mitad de fuera y de sombra por la de dentro
            c.linea((x + nx * r * 0.45, y + ny * r * 0.45), (x + nx * r * 0.45 + ux * 2, y + ny * r * 0.45 + uy * 2), cols[0] if n % 2 else cols[1], pieza)
            c.linea((x - nx * r * 0.35, y - ny * r * 0.35), (x - nx * r * 0.35 + ux * 2, y - ny * r * 0.35 + uy * 2), cols[2], pieza)
            if puas:
                L1 = 3.2 if n % 2 else 2.2
                c.linea((x + nx * r, y + ny * r), (x + nx * (r + L1) + ux * 1.8, y + ny * (r + L1) + uy * 1.8), cols[2] if n % 2 else cols[1], pieza)
                c.linea((x - nx * r, y - ny * r), (x - nx * (r + 1.5) + ux * 1.4, y - ny * (r + 1.5) + uy * 1.4), cols[2], pieza)
            k += 2.6; n += 1
        if muneca:                                                           # el mechón de pelo que cae sobre los nudillos
            for t in range(-4, 5):
                x, y = b[0] - ux * 4 + nx * t * r / 4, b[1] - uy * 4 + ny * t * r / 4
                c.linea((x, y), (x + ux * (3 + abs(t) % 2), y + uy * (3 + abs(t) % 2)), cols[2] if t % 2 else cols[1], pieza)

    def brazo_peludo(c, h, e, m, cols, pieza, anchos=(8, 5, 6.5, 4.5)):
        """el brazo entero de una pieza (sin raya entre brazo y antebrazo): ancho en el hombro, estrecho en el codo, el
        antebrazo abultado y la muñeca; luz por el lado de arriba a la izquierda, vetas de pelo y el flequillo dentado que
        cuelga por debajo del antebrazo y del codo"""
        segs = [(h, e, anchos[0], anchos[1]), (e, m, anchos[2], anchos[3])]
        lado1, lado2 = [], []
        for (a, b, w0, w1) in segs:
            dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
            for t in (0.0, 0.5, 1.0):
                w = w0 + (w1 - w0) * t if a is h else (anchos[1] + (w0 - anchos[1]) * min(1, t * 3) if t < 0.5 else w0 + (w1 - w0) * (t - 0.5) * 2)
                x, y = a[0] + dx * t, a[1] + dy * t
                lado1.append((x + nx * w, y + ny * w)); lado2.append((x - nx * w, y - ny * w))
        def tono(X, Y):
            mejor = None
            for (a, b, _, _) in segs:
                dx, dy = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dy * dy or 1
                t = max(0, min(1, ((X - a[0]) * dx + (Y - a[1]) * dy) / L2)); qx, qy = a[0] + dx * t, a[1] + dy * t
                d2 = (X - qx) ** 2 + (Y - qy) ** 2
                if mejor is None or d2 < mejor[0]:
                    L = math.sqrt(L2); nx, ny = -dy / L, dx / L
                    if nx + ny < 0: nx, ny = -nx, -ny                       # la normal hacia abajo a la derecha = sombra
                    mejor = (d2, (X - qx) * nx + (Y - qy) * ny)
            d = mejor[1]
            return cols[2] if d > 2.0 else (cols[0] if d < -2.5 else cols[1])
        c.poli(lado1 + lado2[::-1], cols[1], pieza, tono)
        # vetas de pelo y el flequillo que cuelga
        for (a, b, w0, w1) in segs:
            dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L
            nx, ny = -uy, ux
            if nx + ny < 0: nx, ny = -nx, -ny
            k = 2.0; n = 0
            while k < L - 1:
                t = k / L; w = w0 + (w1 - w0) * t; x, y = a[0] + ux * k, a[1] + uy * k
                if n % 2: c.linea((x - nx * w * 0.45, y - ny * w * 0.45), (x - nx * w * 0.45 + ux * 2.5, y - ny * w * 0.45 + uy * 2.5), cols[0], pieza)
                bx, by = x + nx * w, y + ny * w                              # el borde de sombra: mechones que cuelgan
                Lm = (3.5 if n % 2 else 2.0) * (1.4 if a is e else 1.0)
                c.linea((bx, by), (bx + nx * Lm * 0.6, by + Lm), cols[2] if n % 2 else cols[3], pieza)
                bx, by = x - nx * w, y - ny * w                              # el borde de luz: puntas cortas
                c.linea((bx, by), (bx - nx * 1.6 + ux * 1.2, by - ny * 1.6 + uy * 1.2), cols[1], pieza)
                k += 2.4; n += 1

    def mano(c, m, cols, pieza, garras=True):
        """los nudillos malva apoyados: un bloque redondeado con los dedos marcados y las uñas"""
        x, y = int(round(m[0])), int(round(m[1]))
        for j in range(-4, 3):
            for i in range(-5, 6):
                if (abs(i) == 5 and j in (-4, 2)) or (abs(i) >= 4 and j == -4): continue
                col = cols[0] if (j <= -2 and i < 1) else (cols[1] if j < 1 else cols[2])
                c.pon(x + i, y + j, col, pieza)
        for i in (-3, 0, 3): c.linea((x + i, y - 1), (x + i, y + 2), cols[3], pieza)
        if garras:
            for i in (-4, -1, 2, 5): c.pon(x + i, y + 3, GARRA[1], pieza)

    def pata(c, cad, pie, lift, cols, pieza, alto):
        """la pata de atrás de felino: muslo hacia delante, corvejón hacia atrás, la zarpa con garras"""
        if alto > 0:                                                         # en el aire, recogida bajo el cuerpo
            rod = (cad[0] + 7, cad[1] + 6); cor = (cad[0] - 1, cad[1] + 11); pz = (cad[0] + 5, cad[1] + 14)
        else:
            rod = (cad[0] + 9, cad[1] + 11 - lift * 0.4); cor = (pie[0] - 6, GS - 10 - lift); pz = (pie[0], GS - lift)
        TH.miembro(c, cad, rod, 13, cols[1], cols[2], pieza, cols[0]); TH.miembro(c, rod, cor, 8, cols[1], cols[2], pieza, cols[0])
        TH.miembro(c, cor, pz, 5.5, cols[1], cols[2], pieza, cols[0])
        x, y = pz
        c.poli([(x - 3, y - 2), (x + 4, y - 2), (x + 6, y), (x - 3, y)], cols[1], pieza, lambda X, Y: cols[1] if Y < y - 1 else cols[2])
        for i in (1, 3, 5): c.pon(x + i + 1, y, GARRA[0], pieza)

    def cuerno(c, base, lado, alza):
        """el cuerno larguísimo hacia el lado, curvado arriba al final, con franjas en zigzag"""
        a0 = (math.pi - 0.25 if lado < 0 else 0.25) + alza * lado * -1
        cv = 1.0 * (1 if lado < 0 else -1)
        x, y = base; pts = []
        largo = 30
        for k in range(largo + 1):
            t = k / largo; aa = a0 + cv * t * t; pts.append((x, y, aa)); x += math.cos(aa); y += math.sin(aa)
        for k, (px, py, aa) in enumerate(pts):
            t = k / largo; w = 6.5 * (1 - t * 0.8); nx, ny = -math.sin(aa), math.cos(aa)
            raya = (k % 4) in (0, 1)
            j = -w / 2
            while j <= w / 2:
                zz = (k % 4 == 1 and abs(j) < w / 4)                           # el zigzag de las franjas
                col = CUERNO[0] if j < -w / 4 else (CUERNO[1] if j < w / 4 else CUERNO[2])
                if raya and k % 4 == 0 or zz: col = CUERNO[3] if j > 0 else CUERNO[2]
                c.pon(px + nx * j, py + ny * j, col, "cuernos%d" % lado); j += 0.5
        return pts[-1][:2]

    def pinta(P, f):
        c = TH.LienzoGigante(GW, GH + GDY, (220, 40, 36), TH.EQ)
        c.fuerte = ("mano", "pata"); c.tras = []      # el brazo sin raya fuerte: sale del hombro, no va pegado
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza.startswith("brazo") or pieza.startswith("mano"): c.trazo.append((int(round(x)), int(round(y + GDY)), pieza))
            _p(x, y, col, pieza)
        c.pon = pon
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0); alto = P.get("alto", 0)
        S = (54 + lean[0], 26 + lean[1] + bob - alto)
        H = (32 + lean[0] * 0.35, 50 + bob - alto + max(0, lean[1]) * 0.3)
        c.S = S; c.H = H
        hn, hf = (S[0] - 12, S[1] + 8), (S[0] + 16, S[1] + 9)                # hombro de cerca (izquierda) y de lejos, a los lados de la cabeza
        mn = P.get("mn", (44, GS - 3)); mf = P.get("mf", (76, GS - 3))
        if P.get("rel"): mn = (S[0] + mn[0], S[1] + mn[1]); mf = (S[0] + mf[0], S[1] + mf[1])
        c.mn, c.mf = mn, mf
        pies = P.get("pies", ((32, 0), (44, 0)))
        elige_n = (lambda x, y: -x + y * 0.3) if not P.get("codo_n") else P["codo_n"]
        elige_f = (lambda x, y: -x + y * 0.3) if not P.get("codo_f") else P["codo_f"]
        # la sombra en el suelo cuando salta
        if alto > 0:
            for x in range(int(S[0]) - 20, int(S[0]) + 20):
                c.pon(x, GS, (40, 36, 44), "_sombra")
                if abs(x - S[0]) < 14: c.pon(x, GS - 1, (40, 36, 44), "_sombra")
        # la cola de león, por detrás: sube en arco y cae, con el mechón
        cola = P.get("cola", 0.0)
        x, y = H[0] - 9, H[1] - 3; pts = []
        for k in range(22):
            t = k / 21; aa = -2.2 + cola - 1.4 * t + 2.6 * t * t; pts.append((x, y)); x += math.cos(aa) * 1.1; y += math.sin(aa) * 1.1
        for k in range(len(pts) - 1): TH.miembro(c, pts[k], pts[k + 1], 2.6 - k * 0.04, PIEL[1], PIEL[2], "cola", PIEL[0])
        tx, ty = pts[-1]
        for k in range(9):
            a = -math.pi / 2 + (k - 4) * 0.38 + cola * 0.5; L = 4 + (k % 3)
            c.linea((tx, ty), (tx + math.cos(a + math.pi) * L * 0.4 + math.cos(a) * 0.1, ty + math.sin(a + math.pi) * -L), PELO[2 if k % 2 else 3], "cola_mechon")
        TH.ovalo_seg(c, tx, ty + 1, 3, 4, (PELO[1], PELO[2], PELO[3]), "cola_mechon")
        # el brazo de atrás y la pata de atrás
        cf, mf = TH._ik(hf, mf, LA, LB, elige_f)
        brazo_peludo(c, hf, cf, mf, PELO_T, "brazo_f", anchos=(7, 5, 6.5, 4.5))
        mano(c, (mf[0], mf[1]), (MALVA[1], MALVA[2], MALVA[3], (60, 46, 64)), "mano_f", garras=not P.get("puno_alto"))
        pata(c, (H[0] + 5, H[1]), (pies[1][0], 0), pies[1][1], PIEL_T, "pata_f", alto)
        # el cuerpo: la joroba de pelo con el borde dentado por el lomo, que baja de los hombros a la cadera
        hin = P.get("hincha", 0)
        lomo = []
        for k in range(15):
            t = k / 14
            bx = (H[0] - 9) + ((S[0] - 6) - (H[0] - 9)) * t; by = (H[1] - 2) + ((S[1] - 14) - (H[1] - 2)) * t - math.sin(t * math.pi) * 5
            lomo.append((bx - (2 if k % 2 else 0), by - (2.5 if k % 2 else 0)))
        cuerpo = [(H[0] - 6, H[1] + 6)] + lomo + [(S[0] + 4, S[1] - 12), (S[0] + 14, S[1] - 6), (hf[0] + 5, hf[1] - 7),
                                                 (hf[0] + 9, hf[1] - 1), (hf[0] + 7, hf[1] + 6), (S[0] + 12 + hin, S[1] + 12),
                                                 (H[0] + 16, H[1] - 2), (H[0] + 10, H[1] + 6)]
        c.poli(cuerpo, PELO[1], "torso", lambda X, Y: PELO[0] if Y < S[1] - 8 + (X - S[0]) * 0.25 else (PELO[1] if X < S[0] + 2 else PELO[2]))
        for k in range(5):                                                   # mechones de luz por el lomo
            x0, y0 = lomo[2 + k * 2]; c.linea((x0 + 2, y0 + 3), (x0 + 5, y0 + 6), PELO[0], "_mechon")
        # el pecho y la barriga malva, desnudos, con las placas del abdomen
        c.poli([(S[0] + 1, S[1] + 4), (S[0] + 11 + hin, S[1] + 2), (S[0] + 12 + hin, S[1] + 12), (H[0] + 15, H[1] - 3), (H[0] + 8, H[1] + 4), (S[0] - 2, H[1] - 2)],
               MALVA[1], "pecho", lambda X, Y: MALVA[0] if X < S[0] + 4 and Y < S[1] + 12 else (MALVA[1] if X < S[0] + 8 else MALVA[2]))
        c.linea((S[0] + 2, S[1] + 10), (S[0] + 11 + hin, S[1] + 10), MALVA[3], "_pecho")      # el pliegue bajo el pecho
        for j in range(int(S[1]) + 14, int(H[1]) - 3, 4):                   # las placas del abdomen, en dos columnas
            c.linea((S[0] + 1, j), (S[0] + 4, j), MALVA[2], "_abd"); c.linea((S[0] + 7, j - 1), (S[0] + 10, j - 1), MALVA[2], "_abd")
        # la pata de cerca
        pata(c, (H[0] - 2, H[1] + 2), (pies[0][0], 0), pies[0][1], PIEL, "pata_n", alto)
        # la melena alrededor de la cabeza y sobre los hombros, dentada
        cab = P.get("cab", (0, 0)); hc = (S[0] + 2 + cab[0], S[1] - 9 + cab[1])
        mel = []
        for k in range(19):
            a = math.pi * 0.85 + k * (math.pi * 1.3 / 18); r = (12 if k % 2 else 9) + (1 if 6 <= k <= 12 else 0)
            mel.append((hc[0] + math.cos(a) * r, hc[1] + 2 + math.sin(a) * r * 0.95))
        mel = [(hc[0] - 9, hc[1] + 12)] + mel + [(hc[0] + 10, hc[1] + 12)]
        c.poli(mel, PELO[2], "melena", lambda X, Y: PELO[1] if X < hc[0] - 2 and Y < hc[1] else (PELO[2] if Y < hc[1] + 6 else PELO[3]))
        # el brazo de cerca (por delante del pecho)
        cn, mn = TH._ik(hn, mn, LA, LB, elige_n)
        brazo_peludo(c, hn, cn, mn, PELO, "brazo_n", anchos=(8.5, 5.5, 7, 5))
        mano(c, (mn[0], mn[1]), MALVA, "mano_n", garras=not P.get("puno_alto"))
        hom = [(S[0] - 1, S[1] - 7), (hn[0] - 4, hn[1] - 10), (hn[0] - 10, hn[1] - 5), (hn[0] - 11, hn[1] + 2),
               (hn[0] - 6, hn[1] + 8), (hn[0] + 3, hn[1] + 9), (hn[0] + 9, hn[1] + 4), (S[0] + 2, S[1] + 3)]
        c.poli(hom, PELO[1], "torso", lambda X, Y: PELO[0] if (X - hn[0]) + (Y - hn[1]) * 1.2 < -6 else (PELO[1] if (X - hn[0]) + (Y - hn[1]) < 5 else PELO[2]))
        for k in range(6):                                                   # el pelo erizado por el borde del hombro
            a = math.pi * (0.95 + k * 0.13); x, y = hn[0] - 1 + math.cos(a) * 10, hn[1] - 1 + math.sin(a) * 9
            c.linea((x, y), (x + math.cos(a) * 2.5, y + math.sin(a) * 2.5 + 0.5), PELO[2] if k % 2 else PELO[1], "torso")
        c.linea((hn[0] - 6, hn[1] + 8), (hn[0] + 3, hn[1] + 9), PELO[3], "torso")           # la sombra bajo el deltoides
        c.codos = (cn, cf)
        # el hombro de cerca, una masa de pelo con luz
        # la cabeza: cuernos, orejas, cresta de oro, la cara y la boca
        abre = P.get("abre", 0); alza = P.get("alza_cuernos", 0.0)
        x0, y0 = int(round(hc[0] - 8)), int(round(hc[1] - 7))
        c.puntas = (cuerno(c, (x0 + 1, y0 + 3), -1, alza), cuerno(c, (x0 + 14, y0 + 3), 1, alza))
        for lado, bx in ((-1, x0 + 1), (1, x0 + 14)):                         # las orejas puntiagudas, bajo el cuerno
            for k in range(4):
                for j in range(3 - k // 2):
                    c.pon(bx + lado * (1 + k), y0 + 6 + j - k // 2, MALVA[2] if j else MALVA[1], "cabeza_oreja")
        eriza = P.get("eriza", 0)
        for k in range(7):                                                   # la cresta de pelo con las puntas de oro
            a = -math.pi / 2 + (k - 3) * 0.22; L = 6 + (3 - abs(k - 3)) + eriza
            bx, by = x0 + 5 + k, y0 + 1
            for s in range(L):
                col = ORO[0] if s > L - 3 else (ORO[1] if s > L - 5 else PELO[2])
                c.pon(bx + math.cos(a) * s, by + math.sin(a) * s, col, "cabeza_cresta")
        filas = CARA + (BOCA_CERRADA if abre == 0 else boca_abierta(abre))
        for j, fila in enumerate(filas):
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x0 + i, y0 + j, COLC[ch], "cabeza")
        yb = y0 + len(filas)
        for i, dx in ((5, -1), (10, 1)):                                     # los pinchos de la barbilla
            for s in range(3): c.pon(x0 + i + dx * (s // 2), yb + s, PELO[3] if s else MALVA[3], "cabeza_pincho")
        c.boca = (x0 + 8, y0 + 12 + abre // 2); c.cabeza_c = (x0 + 8, y0 + 7)
        # comprobaciones: el brazo o la mano que toca la cabeza, los cuernos o la cresta, o pasa por detrás
        cabp = {q for q, v in c.px.items() if v[1].startswith("cabeza") or v[1].startswith("cuernos")}
        junto = {(x + dx, y + dy) for (x, y) in cabp for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
        toca = {(x, y) for (x, y, p) in c.trazo if (p.startswith("mano") and (x, y) in junto)
                or (not p.endswith("hombro") and (x, y) in cabp)}
        if toca: DETRAS.append((f, len(toca)))
        efectos(c, P, f)
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:                                       # las estelas, solo por detrás de la figura
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR + GDY
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue
            if al >= hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    def manos_de(P):
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0); alto = P.get("alto", 0)
        S = (54 + lean[0], 26 + lean[1] + bob - alto)
        mn = P.get("mn", (44, GS - 3)); mf = P.get("mf", (76, GS - 3))
        if P.get("rel"): mn = (S[0] + mn[0], S[1] + mn[1]); mf = (S[0] + mf[0], S[1] + mf[1])
        return mn, mf, (S[0] - 12, S[1] + 8), (S[0] + 16, S[1] + 9)

    def estela(c, cadena, f):
        """lo que barren los dos puños desde el fotograma anterior: un arco macizo alrededor de cada hombro, más ancho
        hacia el presente, de tres tonos; por detrás de la figura"""
        i = cadena.index(f)
        A, B = manos_de(POSES[cadena[i - 1]]), manos_de(POSES[cadena[i]])
        for k in (0, 1):
            ha, hb = A[2 + k], B[2 + k]; pa, pb = A[k], B[k]
            ra, aa = math.dist(ha, pa), math.atan2(pa[1] - ha[1], pa[0] - ha[0])
            rb, ab = math.dist(hb, pb), math.atan2(pb[1] - hb[1], pb[0] - hb[0])
            ab = aa + (ab - aa + math.pi) % (2 * math.pi) - math.pi              # el arco corto, nunca por encima de la cabeza
            n = 40
            for s in range(n + 1):
                t = s / n
                h = (ha[0] + (hb[0] - ha[0]) * t, ha[1] + (hb[1] - ha[1]) * t)
                r = ra + (rb - ra) * t; a = aa + (ab - aa) * t
                x, y = h[0] + math.cos(a) * r, h[1] + math.sin(a) * r
                ancho = 1 + int(t * 3.5)
                col = FURIA[2] if t < 0.4 else (FURIA[1] if t < 0.8 else FURIA[0])
                for dy in range(-ancho, ancho + 1):
                    for dx in range(-ancho, ancho + 1):
                        if dx * dx + dy * dy <= ancho * ancho: c.tras.append((round(x + dx), round(y + dy), col, 255))

    def chispas_brazos(c, cols, n=3, semilla=1):
        for k, (a, b) in enumerate(((c.codos[0], c.mn), (c.codos[1], c.mf))):
            for s in range(n):
                t = (s + 0.5) / n; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                EF.chispas(c, (x + (-4 if k == 0 else 4), y), 2, 4, semilla=semilla + k * 7 + s, cols=cols)

    def grietas(c, x, n=4, semilla=1):
        import random
        rnd = random.Random(semilla)
        for k in range(n):
            a = math.pi * (k + 0.5) / n; px, py = x, GS - 1
            for s in range(5 + k % 3):
                px += math.cos(a) * 1.6 + rnd.choice((-0.6, 0, 0.6)); py -= math.sin(a) * 0.25
                EF.fx(c, px if k % 2 else 2 * x - px, py, (40, 34, 30), 230)

    def efectos(c, P, f):
        # el resoplido
        if f == "i4":
            bx, by = c.boca
            for k in range(4): EF.fx(c, bx + 9 + k, by - 1 + (k % 2), (220, 220, 226), 200 - k * 20)
        if f == "i7":
            for k in range(4): EF.fx(c, c.mn[0] - 4 + k * 3, GS - 1, POLVO[k % 3], 200)
        for nombre in ("w1", "w2"):
            if f == nombre:
                x = c.mn[0] if nombre == "w1" else c.mf[0]
                for k in range(5): EF.fx(c, x - 5 + k * 2.5, GS - 1 - (k % 2), POLVO[k % 3], 210)
        # el doble martillo
        if f in ("a1a", "a1"): estela(c, ["a0", "a1a", "a1"], f)
        if f == "a1":
            x = (c.mn[0] + c.mf[0]) / 2
            EF.impacto(c, x, GS - 3, 8, cols=FURIA); TH.aro(c, x, GS, 16, 3.5, cols=POLVO)
            chispas_brazos(c, FURIA, 3, semilla=3); grietas(c, x, 5, semilla=2)
        if f == "a1b":
            x = (c.mn[0] + c.mf[0]) / 2
            TH.aro(c, x, GS, 22, 4.5, cols=POLVO); grietas(c, x, 5, semilla=2)
            for (dx, se) in ((-14, 3), (0, 4), (14, 5)): EF.humo(c, (x + dx, GS - 3), 4, semilla=se, cols=POLVO, fuerza=190)
            chispas_brazos(c, FURIA, 2, semilla=9)
        if f == "a2":
            x = (c.mn[0] + c.mf[0]) / 2
            for (dx, se) in ((-16, 6), (16, 7)): EF.humo(c, (x + dx, GS - 4), 4, semilla=se, cols=POLVO, fuerza=150)
            grietas(c, x, 5, semilla=2)
        if f == "a3":
            x = (c.mn[0] + c.mf[0]) / 2
            for k in range(6): EF.fx(c, x - 8 + k * 3, GS - 4 - (k % 3) * 3, POLVO[k % 3], 220)
        # Rugido
        if f in ("h1b", "h1c"):
            m = c.mn if f == "h1b" else c.mf; EF.impacto(c, m[0] + 2, m[1], 3, cols=RUGIDO)
        if f in ("h1d", "h1e"):
            bx, by = c.boca
            EF.ondas(c, (bx + 14, by), (4, 9, 14) if f == "h1d" else (8, 13, 18), 0.8, cols=RUGIDO)
            TH.aro(c, c.H[0] + 10, GS, 26 if f == "h1d" else 34, 5 if f == "h1d" else 6.5, cols=RUGIDO)
            chispas_brazos(c, FURIA, 2, semilla=11)
        # Salto del trueno
        if f == "h2p": chispas_brazos(c, TRUENO, 2, semilla=13)
        if f == "h2a":
            for (dx, se) in ((-8, 2), (6, 3)): EF.humo(c, (36 + dx, GS - 2), 4, semilla=se, cols=POLVO, fuerza=170)
            EF.velocidad(c, (c.H[0], c.H[1] + 16), math.pi / 2, 10, 3, col=(220, 220, 220))
        if f in ("h2b", "h2c"):
            for k, (a, b) in enumerate(((c.codos[0], c.mn), (c.codos[1], c.mf))):
                EF.rayo_q(c, a, b, semilla=20 + k + (5 if f == "h2c" else 0), ramas=1, salto=2, cols=TRUENO)
        if f == "h2d":
            x = (c.mn[0] + c.mf[0]) / 2
            TH.aro(c, x, GS, 32, 6, cols=TRUENO); TH.aro(c, x, GS, 20, 4.5, cols=POLVO)
            EF.impacto(c, x, GS - 3, 9, cols=TRUENO); grietas(c, x, 6, semilla=4)
            for (dx, se) in ((-24, 2), (-12, 3), (12, 4), (24, 5)): EF.humo(c, (x + dx, GS - 3), 4, semilla=se, cols=POLVO, fuerza=200)
            for k in range(6): EF.rayo_q(c, (x + math.cos(k) * 16, GS - 2), (x + math.cos(k) * 24, GS - 9 - (k % 3) * 3), semilla=k, ramas=0, salto=2, cols=TRUENO)
        if f == "h2e":
            x = (c.mn[0] + c.mf[0]) / 2
            for (dx, se) in ((-20, 6), (20, 7)): EF.humo(c, (x + dx, GS - 4), 5, semilla=se, cols=POLVO, fuerza=150)
            grietas(c, x, 6, semilla=4)
            EF.rayo_q(c, (x - 10, GS - 2), (x - 16, GS - 8), semilla=31, ramas=0, salto=2, cols=TRUENO)

    def pose(**k): return dict(k)
    def paso(mnx, mny, mfx, mfy, pn, pf, **k):
        return pose(mn=(mnx, GS - 3 - mny), mf=(mfx, GS - 3 - mfy), pies=pn and (pn, pf), **k)
    FN = lambda x, y: -x + y * 0.4                                           # el codo hacia fuera y abajo (brazo de cerca)
    FF = lambda x, y: x + y * 0.4                                            # (brazo de lejos)
    FFA = lambda x, y: x * 0.3 + y                                         # (brazo de lejos, el codo bien abajo)
    POSES = {
        # el reposo
        "idle": pose(),
        "i2": pose(hincha=1, bob=-1, lean=(0, -1), cola=0.08),
        "i3": pose(hincha=2, bob=-2, lean=(0, -2), cab=(0, -1), cola=0.15, eriza=1),
        "i4": pose(hincha=0, bob=1, lean=(1, 1), cab=(1, 1), cola=0.1),
        "i5": pose(cab=(2, 0), lean=(1, 0), cola=0.0, eriza=2),
        "i6": pose(cab=(2, 0), mn=(52, GS - 9), cola=-0.08, eriza=1),
        "i7": pose(cab=(1, 1), bob=1, mn=(51, GS - 3), cola=-0.12),
        "i8": pose(cab=(1, 0), cola=-0.05),
        # el paso sobre los nudillos
        "w1": paso(56, 0, 66, 0, (27, 0), (50, 0), bob=2, lean=(1, 1), cab=(0, 1), cola=-0.1),
        "w1b": paso(53, 0, 70, 6, (30, 4), (47, 0), bob=0, lean=(1, -1), cola=-0.05),
        "w1c": paso(50, 0, 75, 8, (34, 5), (44, 0), bob=-1, lean=(0, -1), cab=(0, -1), cola=0.05),
        "w1d": paso(47, 0, 78, 4, (37, 2), (42, 0), bob=0, lean=(-1, 0), cola=0.1),
        "w2": paso(44, 0, 80, 0, (38, 0), (40, 0), bob=2, lean=(-1, 1), cab=(0, 1), cola=0.12),
        "w2b": paso(48, 6, 77, 0, (35, 0), (44, 4), bob=0, lean=(-1, -1), cola=0.06),
        "w2c": paso(52, 8, 74, 0, (32, 0), (48, 5), bob=-1, lean=(0, -1), cab=(0, -1), cola=-0.04),
        "w2d": paso(55, 4, 70, 0, (29, 0), (50, 2), bob=0, lean=(1, 0), cola=-0.1),
        # el doble martillo: los brazos se abren a los lados (por debajo de los cuernos) y caen juntos delante
        "ap": pose(bob=3, lean=(-2, 2), mn=(48, GS - 4), mf=(72, GS - 4), abre=1, cola=0.15),
        "a0": pose(bob=-2, lean=(-3, -7), rel=True, mn=(-32, 0), mf=(36, -2), codo_n=FN, codo_f=FF, abre=4, cab=(-1, 0), cola=0.3,
                   puno_alto=True, alza_cuernos=0.06, eriza=2, hincha=2),
        "a1a": pose(bob=0, lean=(1, -3), rel=True, mn=(-10, 26), mf=(30, 20), codo_n=FN, codo_f=FF, abre=4, cola=0.1, puno_alto=True),
        "a1": pose(bob=3, lean=(5, 3), mn=(64, GS - 3), mf=(80, GS - 3), abre=5, cab=(1, 1), cola=-0.2, eriza=2),
        "a1b": pose(bob=4, lean=(6, 4), mn=(64, GS - 2), mf=(80, GS - 2), abre=3, cab=(1, 1), cola=-0.3),
        "a2": pose(bob=4, lean=(6, 4), mn=(64, GS - 2), mf=(80, GS - 2), abre=1, cab=(1, 1), cola=-0.2),
        "a3": pose(bob=2, lean=(3, 2), mn=(58, GS - 6), mf=(78, GS - 7), cola=0.0),
        "a4": pose(bob=-1, lean=(-1, -1), mn=(46, GS - 4), mf=(74, GS - 4), cola=0.15),
        "a5": pose(bob=1, cola=0.05),
        # Rugido
        "h1p": pose(hincha=2, bob=-1, lean=(-1, -2), cab=(0, -1), cola=0.1, eriza=1),
        "h1a": pose(hincha=2, bob=-2, lean=(-4, -9), rel=True, mn=(-28, 4), mf=(32, 2), codo_n=FN, codo_f=FF, puno_alto=True, cola=0.25),
        "h1b": pose(hincha=2, bob=-2, lean=(-4, -9), rel=True, mn=(2, 14), mf=(26, 12), codo_n=FN, codo_f=FF, puno_alto=True, cola=0.3, abre=1),
        "h1c": pose(hincha=2, bob=-2, lean=(-4, -9), rel=True, mn=(-27, 12), mf=(10, 15), codo_n=FN, codo_f=FFA, puno_alto=True, cola=0.2, abre=1),
        "h1d": pose(bob=0, lean=(3, -3), cab=(3, 0), abre=6, rel=True, mn=(-33, 2), mf=(37, 0), codo_n=FN, codo_f=FF, puno_alto=True,
                    cola=0.4, eriza=3, alza_cuernos=0.06),
        "h1e": pose(bob=0, lean=(3, -3), cab=(3, 0), abre=6, rel=True, mn=(-34, 3), mf=(38, 1), codo_n=FN, codo_f=FF, puno_alto=True,
                    cola=0.3, eriza=3, alza_cuernos=0.06),
        "h1f": pose(bob=1, lean=(1, 1), abre=1, cola=0.1),
        # Salto del trueno
        "h2p": pose(bob=5, lean=(2, 4), mn=(52, GS - 3), mf=(70, GS - 3), cola=0.3, cab=(0, 1)),
        "h2a": pose(alto=10, lean=(2, -4), rel=True, mn=(-24, 24), mf=(4, 30), cola=0.5, abre=2),
        "h2b": pose(alto=16, lean=(4, -2), rel=True, mn=(-30, 0), mf=(36, -2), codo_n=FN, codo_f=FF, puno_alto=True, cola=0.6, abre=4, eriza=3),
        "h2c": pose(alto=8, lean=(5, 2), rel=True, mn=(-4, 26), mf=(28, 22), codo_n=FN, codo_f=FF, puno_alto=True, cola=0.2, abre=5),
        "h2d": pose(bob=5, lean=(5, 4), mn=(58, GS - 2), mf=(80, GS - 2), abre=5, cab=(1, 1), cola=-0.3, eriza=2),
        "h2e": pose(bob=5, lean=(5, 4), mn=(58, GS - 2), mf=(80, GS - 2), abre=2, cab=(1, 1), cola=-0.2),
        "h2f": pose(bob=1, lean=(1, 1), cola=0.0),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "ebonrabia"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
