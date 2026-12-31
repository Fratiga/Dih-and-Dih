"""Rykerd, el Imperdonable, en el tablero: dibujo nuevo pieza a pieza (31-dic-2026, tercera vez), con el diseño de la
maqueta del usuario (retoques-de-una-vez/heroes/rykerd/maqueta_31dic.webp) y su anatomía corregida. Es un gigante (2×2):
va en el lienzo grande de tablero_heroes (LienzoGigante) y el juego lo escala. Revisar con revisar_heroe.py rykerd.

Diseño: agachado sobre las patas de atrás cuando está quieto; cuerpo de corteza parda con vetas, pecho con pectorales;
brazos pardos con las manos lila apoyadas en las rodillas; muslos pardos, espinillas y pies lila con garras; la cola en el
suelo. La cabeza: cara blanca de reptil en punta hacia abajo, ojos amarillos, la cresta de púas que va de pálida a roja.
Las alas: tronco pardo grueso y curvo hasta un nudo en espiral a la altura de la cabeza, del que salen seis dedos largos:
los de arriba se abren hacia fuera y los de abajo caen largos como cortinas. Cada dedo es una pieza propia (se separan con
su contorno) y se mueve con retraso (ondas que bajan por él), para que nada se vea tieso. Para andar va a cuatro patas con
las alas plegadas hacia atrás.

Habilidades: Ira del Imperdonable (6 de daño en una línea de 4 casillas: el chorro de ondas sale de la boca) y Salto (a
cualquier casilla a 5: se impulsa clavando los dedos de las alas en el suelo).

Se llama desde tablero_heroes.rykerd(): fotos(TH) recibe el módulo tablero_heroes."""
import math

SECUENCIAS = {
    # en reposo: respira hinchando el pecho, los hombros suben, la cabeza se ladea y mira fija, las alas se mecen y los
    # dedos ondulan con retraso, aprieta las manos en las rodillas y la cola barre el suelo
    "reposo": [("idle", 200), ("i2", 160), ("i3", 160), ("i4", 180), ("i5", 160), ("i6", 160), ("i7", 180), ("i8", 160)],
    # a cuatro patas, las alas plegadas hacia atrás con los dedos arrastrando, el lomo sube y baja
    "paso": [("w1", 130), ("w1b", 100), ("w1c", 100), ("w1d", 110), ("w2", 130), ("w2b", 100), ("w2c", 100), ("w2d", 110)],
    # el zarpazo con el ala de lejos: la alza abriendo los dedos, ruge, la descarga hacia delante y abajo con los dedos
    # como garras (estela), los clava en el suelo, aguanta, los arranca y la vuelve a alzar
    "ataque": [("idle", 140), ("ap", 160), ("a0", 220), ("a1a", 60), ("a1", 60), ("a1b", 100), ("a2", 160), ("a3", 120),
               ("a4", 130), ("a5", 150)],
    # Ira del Imperdonable: se encoge abriendo las alas, toma aire hinchando el pecho, adelanta la cabeza y suelta el chorro
    "ira": [("idle", 140), ("h1p", 200), ("h1a", 200), ("h1b", 120), ("h1c", 260), ("h1d", 160), ("h1e", 180)],
    # Salto: baja las alas y clava los dedos en el suelo, se impulsa, arriba con las alas abiertas, cae y aterriza
    "salto": [("idle", 140), ("h2p", 200), ("h2a", 100), ("h2b", 180), ("h2c", 90), ("h2d", 140), ("h2e", 160), ("h2f", 160)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "i8", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a3", "a4",
         "a5", "h1p", "h1d", "h1e", "h2p", "h2d", "h2e", "h2f"]

TRAS_CABEZA = []
DETRAS = []
def fotos(TH, extra=False, solo=None):
    EF = TH.EF
    GW, GH, GS, GDY = TH.GW, TH.GH, TH.GS, TH.GDY
    CORTEZA = ((190, 156, 120), (158, 124, 94), (128, 98, 72), (98, 74, 56))
    CORTEZA_T = ((160, 130, 102), (132, 104, 80), (106, 82, 62), (80, 62, 48))
    VETA_C, VETA_O = (206, 174, 138), (104, 78, 58)
    LILA = ((142, 120, 162), (114, 94, 138), (88, 70, 112), (64, 50, 84))
    LILA_T = ((122, 102, 142), (98, 80, 120), (76, 60, 98), (56, 44, 74))
    GARRA = ((52, 40, 48), (28, 22, 28))
    DEDO = ((176, 140, 108), (190, 154, 124), (204, 168, 146), (216, 176, 164))
    CARA = ((248, 246, 242), (230, 226, 224), (206, 200, 204), (170, 162, 172))
    OJO, PUPILA, CEJA = (252, 210, 80), (150, 60, 30), (110, 98, 108)
    BOCA = ((96, 54, 90), (66, 34, 62), (164, 104, 134), (246, 240, 226))
    CRESTA = ((246, 228, 214), (238, 182, 150), (220, 124, 96), (196, 82, 64))
    ONDA = ((255, 250, 236), (240, 222, 186), (212, 186, 148))
    ROSA = ((240, 214, 200), (222, 180, 168), (196, 140, 134))
    POLVO = TH.POLVO

    # ------------------------------------------------------------------------------------------------- las alas
    BASE_DEDOS = [(-80, 22, 0.020), (-56, 26, 0.035), (-34, 30, 0.06), (-12, 36, 0.085), (8, 38, 0.11), (26, 34, 0.14)]

    def geo_ala(lado, raiz, q):
        """los puntos del ala (definida como la de la derecha y reflejada para la izquierda): raíz, codo, nudo y, por cada
        dedo, su cadena de puntos con la onda y la caída"""
        rot = math.radians(q.get("rot", 0)); abre = q.get("abre", 1.0); caida = q.get("caida", 1.0); onda = q.get("onda", 0.0)
        largo = q.get("largo", 1.0)
        def R(p): return (p[0] * math.cos(rot) - p[1] * math.sin(rot), p[0] * math.sin(rot) + p[1] * math.cos(rot))
        def M(p): return (raiz[0] + lado * p[0], raiz[1] + p[1])
        codo = R(q.get("codo", (8, -14))); nudo = R(q.get("nudo", (11, -26)))
        dedos = []
        media = sum(a for a, _, _ in BASE_DEDOS) / len(BASE_DEDOS)
        for i, (a0, L, r) in enumerate(BASE_DEDOS):
            a = math.radians(media + (a0 - media) * abre + q.get("gira_dedos", 0) + q.get("inercia", 0) * (0.6 + i * 0.12)) + rot
            x, y = nudo; pts = [M((x, y))]
            for k in range(int(L * largo)):
                a += (math.pi / 2 - a) * r * caida + math.sin(k * 0.33 + onda + i * 0.9) * 0.035
                x += math.cos(a); y += math.sin(a); pts.append(M((x, y)))
            dedos.append(pts)
        return M((0, 0)), M(codo), M(nudo), dedos

    def pinta_ala(c, lado, raiz, q, oscuro):
        r, co, nu, dedos = geo_ala(lado, raiz, q)
        cols = CORTEZA_T if oscuro else CORTEZA
        nombre = "ala_%s" % ("l" if lado < 0 else "r")
        for i, pts in enumerate(dedos):                             # los dedos, cada uno su pieza
            n = len(pts)
            for k in range(n - 1):
                t = k / n; w = 3.6 * (1 - t) + 1.0
                col = DEDO[min(3, int(t * 4))]
                if oscuro: col = tuple(int(v * 0.9) for v in col)
                TH.miembro(c, pts[k], pts[k + 1], w, col, tuple(int(v * 0.82) for v in col), "%s_d%d" % (nombre, i), tuple(min(255, int(v * 1.06)) for v in col))
            x, y = pts[-1]; c.pon(x, y, GARRA[0], "%s_d%d" % (nombre, i))
        prev = r                                                    # el tronco: una curva lisa que se afina, sin bisagra
        for k in range(1, 13):
            t = k / 12
            p = ((1 - t) ** 2 * r[0] + 2 * (1 - t) * t * co[0] + t * t * nu[0], (1 - t) ** 2 * r[1] + 2 * (1 - t) * t * co[1] + t * t * nu[1])
            TH.miembro(c, prev, p, 10 - t * 3.5, cols[1], cols[2], nombre, cols[0]); prev = p
        for k in range(4):                                          # las vetas del tronco
            t = 0.2 + k * 0.18
            p = ((1 - t) ** 2 * r[0] + 2 * (1 - t) * t * co[0] + t * t * nu[0], (1 - t) ** 2 * r[1] + 2 * (1 - t) * t * co[1] + t * t * nu[1])
            c.pon(p[0] + lado * 1.5, p[1], VETA_O, nombre); c.pon(p[0] - lado * 2, p[1] + 1, VETA_C, nombre)
        TH.ovalo_seg(c, nu[0], nu[1], 4.5, 4.5, cols[:3], nombre + "_nudo")
        for k in range(9):                                          # el nudo en espiral
            a = k * 0.85 * lado; rr = 0.6 + k * 0.38; c.pon(nu[0] + math.cos(a) * rr, nu[1] + math.sin(a) * rr, cols[3], nombre + "_nudo")
        return [p[-1] for p in dedos]

    # ------------------------------------------------------------------------------------------------- la cabeza
    # la cara (crítica del 31-dic: «poco monstruosa»): el hueso claro solo en las placas de la frente y los pómulos; sienes,
    # puente de la nariz y contorno oscuros; una barra de ceja pesada en V; los ojos como ranuras en diagonal hundidas en
    # sombra violácea; la quijada larga con la hendidura en la barbilla y los colmillos asimétricos
    CARA_F = ['....dwWWWwd....', '...dwWWgWWwd...', '..dwWWWgWWWwd..', '.kdWWWdgdWWWdk.', '.kBBBWdgdWBBBk.', 'kdwBBBBgBBBBwdk', 'kdhRRkdgdkhRRdk', 'kdRpRkdgdkRpRdk', 'kdRRRkdgdkRRRdk', 'kdWkkWdgdWkkWdk', '.dWWWwdgdwWWWd.', '.kwWWwdgdwWWwk.', '..kwwgdgdgwwk..', '..kgwgdgdgwgk..', '...kwgdndgwk...', '...kwgggggwk...']
    CARA_BOCA = ['..Tkmmmmmmmk...', '...kwgMgMgwkT..', '....kwgdgwk....', '.....kgdgk.....', '......kkk......']
    CARA_PERFIL = ['...kdwWWwd......', '..kdwWWWWWwd....', '.kdwWWWWWWWWwd..', '.kwWBBBBWWWWWWd.', 'kdwhRRBkdWWWWWWd', 'kdwRpRkdWWWWWWWd', 'kdWWWdgwWWWWWWWn', '.kdWWdgwwwwwwgdk', '.kdgdkmmmmmmmmk.', '..kdgTMTMTMTk...', '...kdgggggdk....', '....kkdddkk.....']
    COLC = {"W": (240, 236, 230), "w": (214, 206, 204), "g": (176, 166, 176), "d": (128, 112, 130), "k": (82, 62, 84),
            "B": (58, 44, 60), "Y": (252, 206, 70), "y": (206, 140, 40), "m": (46, 24, 42), "M": (96, 52, 88),
            "T": (238, 232, 214), "L": (164, 104, 134), "n": (60, 46, 62),
            "R": (232, 36, 34), "p": (110, 10, 14), "h": (255, 150, 130)}           # los ojos rojos y redondos del retrato
    def cresta(c, cx, cy, desde, hasta, n, eriza, radio=6.5):
        for k in range(n):
            a = math.radians(desde + (hasta - desde) * k / max(1, n - 1))
            L = 7 + (4 if k % 2 == 0 else 1) + eriza - abs(k - (n - 1) / 2) * 0.9
            bx, by = cx + math.cos(a) * radio, cy + math.sin(a) * radio * 0.9
            for s_ in range(int(L)):
                t = s_ / L; w = 2.5 * (1 - t) + 0.3
                j = -w
                while j <= w:
                    col = CRESTA[min(3, int(t * 4))]
                    if j > w * 0.4: col = tuple(int(v * 0.86) for v in col)
                    c.pon(bx + math.cos(a) * s_ - math.sin(a) * j, by + math.sin(a) * s_ + math.cos(a) * j, col, "cabeza_cresta%d" % (k % 2)); j += 0.5
    def cabeza(c, hc, q, perfil=False):
        """la cabeza de frente (o de perfil para andar) a mano; la cresta nace por detrás y por encima de las placas"""
        abre = q.get("boca", 0); eriza = q.get("eriza", 0)
        if perfil:
            x0, y0 = round(hc[0]) - 8, round(hc[1]) - 6
            cresta(c, x0 + 4, y0 + 3, 150, 285, 8, eriza, 5)
            for j, fila in enumerate(CARA_PERFIL):
                for i, ch in enumerate(fila):
                    if ch != ".": c.pon(x0 + i, y0 + j, COLC[ch], "cabeza")
            c.boca = (x0 + 15, y0 + 8); c.cabeza_c = (x0 + 6, y0 + 5)
            return
        x0, y0 = round(hc[0]) - 7, round(hc[1]) - 8
        cresta(c, x0 + 7, y0 + 5, -168, -12, 11, eriza)
        filas = list(CARA_F)
        if abre:                                                    # la boca de bestia: colmillos en gancho, garganta y lengua
            filas += [".Tkmmmmmmmmmk..", ".TmTmmTmmmTmT..", "..mmmmmmmmmmm.."] + ["..kmmmmmmmmmk.."] * max(0, abre - 3) + \
                     ["...kMLLLLLMk...", "..TkmTmmTmkT...", "...kwgdgdgwk...", "....kwgdgwk....", ".....kkkkk....."]
        else: filas += CARA_BOCA
        for j, fila in enumerate(filas):
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x0 + i, y0 + j, COLC[ch], "cabeza")
        c.boca = (x0 + 7, y0 + 17 + abre // 2); c.cabeza_c = (x0 + 7, y0 + 7)

    # ------------------------------------------------------------------------------------------------- erguido
    def bipedo(c, P):
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0); alto = P.get("alto", 0); hin = P.get("hincha", 0)
        H = (48 + lean[0] * 0.3, 66 + bob - alto)
        S = (round(48 + lean[0]), round(44 + lean[1] + bob - alto - hin * 0.5))   # en píxel entero: si no, salen rayas
        H = (round(H[0]), round(H[1]))
        c.S, c.H = S, H
        if alto > 0:
            for x in range(int(H[0]) - 18, int(H[0]) + 19):
                c.pon(x, GS, (40, 36, 44), "_sombra")
                if abs(x - H[0]) < 12: c.pon(x, GS - 1, (40, 36, 44), "_sombra")
        onda = P.get("onda", 0.0)
        wl = dict(P.get("ala_l", {})); wr = dict(P.get("ala_r", {}))
        wl.setdefault("onda", onda); wr.setdefault("onda", onda + 1.3)
        c.puntas_l = pinta_ala(c, -1, (S[0] - 13, S[1] + 2), wl, True)
        c.puntas_r = pinta_ala(c, 1, (S[0] + 15, S[1] + 2), wr, False)
        cola = P.get("cola", 0.0)
        x, y = H[0] - 6, H[1] + 3; pts = []
        for k in range(20):
            t = k / 19; aa = math.pi * 0.82 + cola - 0.7 * t * t
            pts.append((x, y)); x += math.cos(aa) * 1.15; y = min(GS - 2, y + math.sin(aa) * 1.15)
        for k in range(len(pts) - 1): TH.miembro(c, pts[k], pts[k + 1], 6.5 - k * 0.27, CORTEZA[1], CORTEZA[2], "cola", CORTEZA[0])
        tx, ty = pts[-1]
        for k in range(4):
            a = math.pi + (k - 1.5) * 0.4 + cola; c.linea((tx, ty), (tx + math.cos(a) * 5, ty + math.sin(a) * 5 - 1), CORTEZA[2] if k % 2 else CORTEZA[1], "cola")
        pies = P.get("pies", ((33, 0), (63, 0)))
        def pierna(lado, cad, pie, lift, lila, cort, pieza):
            modo = P.get("piernas", "agachado")
            if modo == "empuje":                                    # el impulso: la pierna estirada, de puntillas, empujando el suelo
                pz = (cad[0] + lado * 2, min(GS, cad[1] + 23)); rod = (cad[0] + lado * 4, cad[1] + 10); tob = (pz[0] - lado * 1, pz[1] - 6)
            elif modo == "recogidas":                               # arriba: las rodillas al pecho
                rod = (cad[0] + lado * 9, cad[1] - 3); pz = (cad[0] + lado * 6, cad[1] + 7); tob = (pz[0] - lado * 1, pz[1] - 5)
            elif modo == "abajo":                                   # cayendo: las piernas se estiran buscando el suelo
                rod = (cad[0] + lado * 7, cad[1] + 8); pz = (cad[0] + lado * 5, cad[1] + 18); tob = (pz[0] - lado * 1, pz[1] - 6)
            else:
                abre_r = P.get("rodillas", 10)                      # agachado (al aterrizar, las rodillas se abren más)
                pz = (pie, GS - lift); rod = (cad[0] + lado * abre_r, cad[1] + 6 - lift * 0.3); tob = (pz[0] - lado * 1, pz[1] - 7)
            TH.miembro(c, cad, rod, 12, cort[1], cort[2], pieza, cort[0])
            TH.miembro(c, rod, tob, 8, lila[1], lila[2], pieza, lila[0]); TH.miembro(c, tob, pz, 6, lila[1], lila[2], pieza, lila[0])
            x, y = pz
            c.poli([(x - 4, y - 3), (x + 4, y - 3), (x + 5, y), (x - 5, y)], lila[2], pieza)
            for i in (-4, -1, 2, 5): c.pon(x + i, y, GARRA[0], pieza)
        pierna(1, (H[0] + 6, H[1]), pies[1][0], pies[1][1], LILA_T, CORTEZA_T, "pierna_f")
        c.poli([(S[0] - 13 - hin, S[1] + 2), (S[0] - 6, S[1] - 3), (S[0] + 6, S[1] - 3), (S[0] + 13 + hin, S[1] + 2), (S[0] + 12, S[1] + 13),
                (H[0] + 9, H[1] - 3), (H[0] + 7, H[1] + 4), (H[0] - 7, H[1] + 4), (H[0] - 9, H[1] - 3), (S[0] - 12, S[1] + 13)],
               CORTEZA[1], "torso", lambda X, Y: CORTEZA[0] if X < S[0] - 5 + (Y - S[1]) * 0.2 else (CORTEZA[1] if X < S[0] + 7 else CORTEZA[2]))
        for lado, cols in ((-1, CORTEZA), (1, CORTEZA_T)):          # los omóplatos y el trapecio: de aquí nacen las alas
            ox, oy = S[0] + lado * 12, S[1] - 1
            for y in range(-6, 6):
                for x in range(-7, 8):
                    if (x / 7.5) ** 2 + (y / 6) ** 2 <= 1:
                        col = cols[0] if y < -2 and x * lado < 3 else (cols[1] if y < 2 else cols[2])
                        c.pon(ox + x, oy + y, col, "torso")
            c.linea((ox - lado * 4, oy + 5), (ox + lado * 5, oy + 3), cols[3], "torso")
        for lado in (-1, 1):                                        # los pectorales
            px_, py_ = S[0] + lado * 5.5, S[1] + 5
            for y in range(-3, 4):
                for x in range(-6, 7):
                    if (x / 6.2) ** 2 + (y / 3.8) ** 2 <= 1:
                        col = CORTEZA[0] if y < 0 and x * lado < 2 else (CORTEZA[1] if y < 2 else CORTEZA[2])
                        c.pon(px_ + x, py_ + y, col, "torso")
            c.linea((px_ - 5, py_ + 3), (px_ + 5, py_ + 3), CORTEZA[3], "torso")
        for k in range(5):                                          # las vetas del vientre, cortas y curvas
            y = S[1] + 11 + k * 3; w_ = 6 - abs(k - 2)
            c.linea((S[0] - w_, y), (S[0], y + 1), VETA_O, "torso"); c.linea((S[0] + 1, y + 1), (S[0] + w_ + 1, y), VETA_O, "torso")
            c.pon(S[0] - w_ + 1, y - 1, VETA_C, "torso")
        pierna(-1, (H[0] - 6, H[1] + 1), pies[0][0], pies[0][1], LILA, CORTEZA, "pierna_n")
        def brazo(lado, h, m, lila, cort, pieza):
            codo, m = TH._ik(h, m, 10, 10, lambda x, y: lado * x)
            TH.miembro(c, h, codo, 7.5, cort[1], cort[2], pieza, cort[0])
            mu = (codo[0] + (m[0] - codo[0]) * 0.55, codo[1] + (m[1] - codo[1]) * 0.55)
            TH.miembro(c, codo, mu, 6.5, cort[1], cort[2], pieza, cort[0]); TH.miembro(c, mu, m, 6, lila[1], lila[2], pieza, lila[0])
            x, y = m
            TH.ovalo_seg(c, x, y, 3.2, 2.8, lila[:3], pieza)
            for i in (-2, 0, 2):
                for s_ in range(4): c.pon(x + i + (s_ // 2) * (1 if i > 0 else (-1 if i < 0 else 0)), y + 2 + s_, GARRA[0] if s_ < 3 else GARRA[1], pieza)
            return m
        rel = lambda q: (S[0] + q[0], S[1] + q[1])
        c.mf = brazo(1, (S[0] + 11, S[1] + 3), rel(P.get("mf", (11, 21))), LILA_T, CORTEZA_T, "brazo_f")
        c.mn = brazo(-1, (S[0] - 11, S[1] + 4), rel(P.get("mn", (-9, 22))), LILA, CORTEZA, "brazo_n")
        cab = P.get("cab", (0, 0)); hc = (S[0] + 1 + cab[0], S[1] - 9 + cab[1])
        TH.miembro(c, (S[0], S[1] + 1), (hc[0], hc[1] + 6), 9, CORTEZA[1], CORTEZA[2], "cuello", CORTEZA[0])
        cabeza(c, hc, P)

    # ------------------------------------------------------------------------------------------------- a cuatro patas
    def cuadrupedo(c, P):
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0); onda = P.get("onda", 0.0)
        S = (62 + lean[0], 56 + bob); H = (34, 58 + bob)
        c.S, c.H = S, H
        pies = P["pies"]
        # el ala de lejos, plegada por encima del lomo (detrás del cuerpo)
        q = dict(rot=-8 + math.sin(onda) * 4, codo=(6, -12), nudo=(2, -22), abre=0.55, gira_dedos=-40, caida=0.55, onda=onda, largo=0.9)
        pinta_ala(c, -1, (S[0] - 6, S[1] - 9), q, True)
        x, y = H[0] - 6, H[1] - 2; pts = []
        for k in range(18):
            t = k / 17; aa = math.pi + 0.15 + math.sin(onda) * 0.12 - 0.6 * t
            pts.append((x, y)); x += math.cos(aa) * 1.1; y += math.sin(aa) * 1.1
        for k in range(len(pts) - 1): TH.miembro(c, pts[k], pts[k + 1], 6.5 - k * 0.3, CORTEZA[1], CORTEZA[2], "cola", CORTEZA[0])
        def pata(cad, pie, lift, lila, cort, pieza, delantera):
            pz = (pie, GS - lift)
            if delantera:
                codo, _ = TH._ik(cad, (pz[0], pz[1] - 4), 11, 11, lambda x, y: -x)
                TH.miembro(c, cad, codo, 9, cort[1], cort[2], pieza, cort[0]); TH.miembro(c, codo, (pz[0], pz[1] - 4), 7, lila[1], lila[2], pieza, lila[0])
            else:
                rod = (cad[0] + 7, cad[1] + 8 - lift * 0.4); cor = (pz[0] - 4, pz[1] - 8)
                TH.miembro(c, cad, rod, 11, cort[1], cort[2], pieza, cort[0]); TH.miembro(c, rod, cor, 7, lila[1], lila[2], pieza, lila[0])
                TH.miembro(c, cor, (pz[0], pz[1] - 4), 5, lila[1], lila[2], pieza, lila[0])
            x, y = pz
            c.poli([(x - 4, y - 4), (x + 4, y - 4), (x + 5, y), (x - 4, y)], lila[2], pieza)
            for i in (-3, 0, 3): c.pon(x + i + 1, y, GARRA[0], pieza)
        pata((H[0] + 5, H[1] + 3), pies[1][0], pies[1][1], LILA_T, CORTEZA_T, "pata_tl", False)
        pata((S[0] + 4, S[1] + 5), pies[3][0], pies[3][1], LILA_T, CORTEZA_T, "pata_dl", True)
        c.poli([(H[0] - 9, H[1] + 4), (H[0] - 9, H[1] - 6), (H[0] + 8, H[1] - 10), (S[0] - 6, S[1] - 12), (S[0] + 6, S[1] - 10),
                (S[0] + 11, S[1] - 2), (S[0] + 10, S[1] + 8), (S[0] - 4, S[1] + 11), (H[0] + 8, H[1] + 10), (H[0] - 3, H[1] + 9)],
               CORTEZA[1], "torso", lambda X, Y: CORTEZA[0] if Y < S[1] - 5 else (CORTEZA[1] if Y < S[1] + 4 else CORTEZA[2]))
        for k in range(8):
            x0 = H[0] - 6 + k * 5; c.linea((x0, H[1] - 6 + (k % 2) * 2), (x0 + 3, H[1] + 4), VETA_O if k % 2 else VETA_C, "_veta")
        for k in range(8):                                          # las púas del espinazo
            t = k / 7; bx = H[0] + (S[0] - H[0]) * t; by = H[1] - 10 + (S[1] - 12 - H[1] + 10) * t
            L = 3 + k * 0.5
            for s_ in range(int(L)): c.pon(bx - s_ * 0.3, by - s_, CRESTA[min(3, int(s_ / L * 4))], "_puas")
        pata((H[0] - 1, H[1] + 5), pies[0][0], pies[0][1], LILA, CORTEZA, "pata_tc", False)
        pata((S[0] - 2, S[1] + 7), pies[2][0], pies[2][1], LILA, CORTEZA, "pata_dc", True)
        # el ala de cerca, plegada sobre el costado de este lado (por delante del cuerpo), los dedos hacia atrás
        q = dict(rot=2 + math.sin(onda + 1.4) * 3, codo=(8, -5), nudo=(15, -6), abre=0.4, gira_dedos=-82, caida=0.18, onda=onda + 1.4, largo=0.8)
        pinta_ala(c, -1, (S[0] - 6, S[1] - 1), q, False)
        hc = (S[0] + 15, S[1] + 4 - bob * 0.5)
        TH.miembro(c, (S[0] + 4, S[1] - 4), (hc[0] - 2, hc[1] + 2), 10, CORTEZA[1], CORTEZA[2], "cuello", CORTEZA[0])
        cabeza(c, hc, P, perfil=True)

    # ------------------------------------------------------------------------------------------------- un fotograma
    def pinta(P, f):
        c = TH.LienzoGigante(GW, GH + GDY, (252, 210, 80), TH.EQ)
        c.fuerte = ("garra",); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza.startswith("ala"): c.trazo.append((int(round(x)), int(round(y + GDY)), pieza))
            _p(x, y, col, pieza)
        c.pon = pon
        (cuadrupedo if P.get("cuadrupedo") else bipedo)(c, P)
        cabp = {q for q, v in c.px.items() if v[1].startswith("cabeza")}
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
            if al >= hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    def estela(c, f):
        """lo que barren las puntas de los dedos del ala de lejos desde el fotograma anterior: se interpolan el giro y los
        demás valores del ala entre las dos poses, así la estela es un arco y no una raya; maciza, tres tonos, por detrás"""
        cad = ["a0", "a1a", "a1", "a1b"]; i = cad.index(f)
        A, B = POSES[cad[i - 1]], POSES[cad[i]]
        def mezcla(a, b, t):
            if isinstance(a, tuple): return tuple(mezcla(x, y, t) for x, y in zip(a, b))
            return a + (b - a) * t
        qa, qb = dict(A.get("ala_r", {})), dict(B.get("ala_r", {}))
        for k in set(qa) | set(qb):
            if k not in qa: qa[k] = {"rot": 0, "abre": 1.0, "caida": 1.0, "gira_dedos": 0, "inercia": 0, "largo": 1.0, "codo": (8, -14), "nudo": (11, -26)}.get(k, qb[k])
            if k not in qb: qb[k] = {"rot": 0, "abre": 1.0, "caida": 1.0, "gira_dedos": 0, "inercia": 0, "largo": 1.0, "codo": (8, -14), "nudo": (11, -26)}.get(k, qa[k])
        la, lb = A.get("lean", (0, 0)), B.get("lean", (0, 0))
        for s_ in range(25):
            t = s_ / 24
            q = {k: mezcla(qa[k], qb[k], t) for k in qa}; q["onda"] = 2.0
            lean = mezcla(la, lb, t); bob = mezcla(A.get("bob", 0), B.get("bob", 0), t); hin = mezcla(A.get("hincha", 0), B.get("hincha", 0), t)
            S = (48 + lean[0], 44 + lean[1] + bob - hin * 0.5)
            puntas = [d[-1] for d in geo_ala(1, (S[0] + 15, S[1] + 2), q)[3]]
            col = ROSA[2] if t < 0.4 else (ROSA[1] if t < 0.8 else ROSA[0])
            r = 1 + int(t * 2)
            for (x, y) in puntas[2:5]:
                for dy in range(-r, r + 1):
                    for dx in range(-r, r + 1):
                        if dx * dx + dy * dy <= r * r: c.tras.append((round(x + dx), round(y + dy), col, 255))

    def efectos(c, P, f):
        if P.get("cuadrupedo") and f in ("w1", "w2"):
            x = P["pies"][2 if f == "w1" else 3][0]
            for k in range(5): EF.fx(c, x - 4 + k * 2, GS - 1 - (k % 2), POLVO[k % 3], 210)
        if f in ("a1a", "a1", "a1b"): estela(c, f)
        if f == "a1b":
            for (x, y) in c.puntas_r[2:5]: EF.impacto(c, min(x, 104), min(y, GS - 4), 4, cols=ONDA)
            x = sum(p[0] for p in c.puntas_r[2:5]) / 3
            for k in range(8): EF.fx(c, min(x, 104) - 10 + k * 3, GS - 1 - (k % 2), POLVO[k % 3], 220)
        if f == "a2":
            x = sum(p[0] for p in c.puntas_r[2:5]) / 3
            EF.humo(c, (min(x, 100), GS - 4), 4, semilla=3, cols=POLVO, fuerza=170)
        if f == "h1a":
            bx, by = c.boca; EF.brillo(c, (bx, by), 3, ONDA[0], 200)
        if f == "h1b":                                              # el fogonazo en la boca al soltar el chorro
            bx, by = c.boca; EF.impacto(c, bx, by, 6, cols=ONDA); EF.brillo(c, (bx, by), 4, ONDA[0], 230)
        if f in ("h1b", "h1c", "h1d"):
            bx, by = c.boca
            largo = {"h1b": 24, "h1c": 56, "h1d": 56}[f]; grueso = {"h1b": 2, "h1c": 3, "h1d": 1}[f]
            for k in range(largo):                                  # el chorro sale de dentro de la boca abierta
                x = bx + k; y = by + k * 0.14; g = min(grueso, 1 + k // 4)
                for j in range(-g, g + 1):
                    EF.fx(c, x, y + j, ONDA[0] if abs(j) < g else ONDA[1], 240 if f != "h1d" else 170)
            for k in range(10, largo, 10): EF.ondas(c, (bx + k, by + k * 0.14), (3 + grueso,), 1.2, cols=ONDA)
            if f == "h1c":
                for k in range(6): EF.humo(c, (bx + 12 + k * 7, GS - 3), 3, semilla=k, cols=POLVO, fuerza=170)
        if f == "h2p":
            for (x, y) in c.puntas_l[3:] + c.puntas_r[3:]: EF.fx(c, x, GS - 1, POLVO[1], 210)
        if f == "h2a":                                              # el impulso: el polvo revienta bajo los pies, líneas hacia abajo
            for (dx, se) in ((-18, 2), (-7, 3), (7, 4), (18, 5)): EF.humo(c, (48 + dx, GS - 4), 4, semilla=se, cols=POLVO, fuerza=200)
            TH.aro(c, 48, GS, 20, 4, cols=POLVO)
        if f == "h2b":
            for dx in (-10, 0, 10): EF.velocidad(c, (48 + dx, c.H[1] + 18), math.pi / 2, 9, 1, col=(230, 226, 214))
        if f == "h2c":
            for dx in (-12, 12): EF.velocidad(c, (48 + dx, c.S[1] - 16), -math.pi / 2, 8, 1, col=(230, 226, 214))
        if f == "h2d":                                              # el polvo del aterrizaje se abre y se disipa en tres pasos
            TH.aro(c, 48, GS, 22, 4.5, cols=POLVO)
            for (dx, se) in ((-16, 2), (-6, 3), (6, 4), (16, 5)): EF.humo(c, (48 + dx, GS - 3), 4, semilla=se, cols=POLVO, fuerza=210)
        if f == "h2e":
            TH.aro(c, 48, GS, 31, 6, cols=POLVO, alfa=200)
            for (dx, se) in ((-24, 6), (-10, 7), (10, 8), (24, 9)): EF.humo(c, (48 + dx, GS - 4), 4, semilla=se, cols=POLVO, fuerza=170)
        if f == "h2f":
            TH.aro(c, 48, GS, 38, 7, cols=POLVO, alfa=140)
            for (dx, se) in ((-30, 10), (30, 11)): EF.humo(c, (48 + dx, GS - 5), 3, semilla=se, cols=POLVO, fuerza=120)

    def pose(**k): return dict(k)
    def paso(a, la, b, lb, **k):
        return pose(cuadrupedo=True, pies=((24 + a, la), (34 + b, lb), (60 + b, lb), (68 + a, la)), **k)
    T = 2 * math.pi
    def ala(rot=0, **k): d = dict(rot=rot); d.update(k); return d
    ABAJO = dict(rot=46, abre=0.7, caida=0.25, gira_dedos=10, largo=0.7)
    POSES = {
        "idle": pose(onda=0.0, ala_l=ala(0), ala_r=ala(0)),
        "i2": pose(onda=T / 8, hincha=1, ala_l=ala(-2), ala_r=ala(-1), cola=0.05, mn=(-9, 21), mf=(11, 20)),
        "i3": pose(onda=2 * T / 8, hincha=2, bob=-1, cab=(0, -1), ala_l=ala(-4), ala_r=ala(-3), cola=0.1, eriza=1, mn=(-9, 20), mf=(11, 19)),
        "i4": pose(onda=3 * T / 8, hincha=2, bob=-1, cab=(1, -1), gira=1, ala_l=ala(-3), ala_r=ala(-3, nudo=(12, -27), codo=(9, -14)), cola=0.12, eriza=1, mn=(-9, 20), mf=(11, 19)),
        "i5": pose(onda=4 * T / 8, hincha=1, cab=(1, 0), gira=1, ala_l=ala(-1), ala_r=ala(-3), cola=0.06),
        "i6": pose(onda=5 * T / 8, cab=(1, 0), gira=1, ala_l=ala(1), ala_r=ala(-1), cola=-0.04, boca=1),
        "i7": pose(onda=6 * T / 8, bob=1, cab=(0, 1), ala_l=ala(2), ala_r=ala(1), cola=-0.1, mn=(-9, 23), mf=(11, 22)),
        "i8": pose(onda=7 * T / 8, ala_l=ala(1), ala_r=ala(1), cola=-0.05),
        "w1": paso(5, 0, -5, 0, bob=1, onda=0.0), "w1b": paso(2, 0, -2, 5, bob=-1, onda=T / 8), "w1c": paso(-1, 0, 1, 6, bob=-2, onda=2 * T / 8),
        "w1d": paso(-4, 0, 4, 2, bob=-1, onda=3 * T / 8), "w2": paso(-5, 0, 5, 0, bob=1, onda=4 * T / 8), "w2b": paso(-2, 5, 2, 0, bob=-1, onda=5 * T / 8),
        "w2c": paso(1, 6, -1, 0, bob=-2, onda=6 * T / 8), "w2d": paso(4, 2, -4, 0, bob=-1, onda=7 * T / 8),
        "ap": pose(onda=0.6, lean=(-3, 0), bob=1, hincha=1, mn=(-13, 17), ala_l=ala(6), ala_r=ala(-3, nudo=(12, -30), codo=(9, -16), abre=1.2, caida=0.7, inercia=10)),
        "a0": pose(onda=1.2, lean=(-4, -2), hincha=2, boca=3, eriza=2, cab=(-1, 0), mn=(-14, 16), ala_l=ala(8), ala_r=ala(-3, nudo=(12, -34), codo=(9, -18), abre=1.35, caida=0.5, inercia=16)),
        "a1a": pose(onda=1.6, lean=(0, 0), boca=4, ala_l=ala(2), ala_r=ala(12, abre=1.1, caida=0.4, gira_dedos=10, inercia=-26)),
        "a1": pose(onda=2.0, lean=(2, 2), boca=4, eriza=2, ala_l=ala(-1), ala_r=ala(32, abre=0.85, caida=0.3, gira_dedos=18, largo=0.85, inercia=-14)),
        "a1b": pose(onda=2.2, lean=(3, 3), bob=1, boca=3, ala_l=ala(-2), ala_r=ala(46, abre=0.75, caida=0.25, gira_dedos=22, largo=0.82, inercia=12)),
        "a2": pose(onda=2.6, lean=(3, 3), bob=2, boca=1, ala_l=ala(-2), ala_r=ala(50, abre=0.72, caida=0.3, gira_dedos=22, largo=0.82, inercia=5)),
        "a3": pose(onda=3.0, lean=(2, 2), bob=1, ala_l=ala(0), ala_r=ala(34, abre=0.9, caida=0.6, inercia=-8)),
        "a4": pose(onda=3.6, lean=(0, 0), hincha=1, ala_l=ala(1), ala_r=ala(16, caida=0.8, inercia=-6)),
        "a5": pose(onda=4.2, ala_l=ala(0), ala_r=ala(4, inercia=-2)),
        "h1p": pose(onda=0.5, hincha=1, bob=1, cab=(0, 1), eriza=2, ala_l=ala(-3, nudo=(12, -28), codo=(9, -15), abre=1.2), ala_r=ala(-3, nudo=(12, -28), codo=(9, -15), abre=1.2)),
        "h1a": pose(onda=1.0, hincha=3, lean=(-1, -1), cab=(0, 0), boca=3, eriza=3, ala_l=ala(-3, nudo=(12, -30), codo=(9, -16), abre=1.3, caida=0.8), ala_r=ala(-3, nudo=(12, -30), codo=(9, -16), abre=1.3, caida=0.8)),
        "h1b": pose(onda=1.5, lean=(-3, -1), cab=(-1, -1), boca=6, eriza=3, ala_l=ala(-3, nudo=(12, -31), codo=(9, -16), abre=1.4, caida=0.6, inercia=12), ala_r=ala(-3, nudo=(12, -31), codo=(9, -16), abre=1.4, caida=0.6, inercia=12)),
        "h1c": pose(onda=2.0, lean=(-1, 0), cab=(0, 0), boca=5, eriza=3, ala_l=ala(-3, nudo=(12, -31), codo=(9, -16), abre=1.35, caida=0.7, inercia=4), ala_r=ala(-3, nudo=(12, -31), codo=(9, -16), abre=1.35, caida=0.7, inercia=4)),
        "h1d": pose(onda=2.5, lean=(0, 1), cab=(0, 1), boca=3, eriza=2, ala_l=ala(-3, nudo=(12, -29), codo=(9, -15), abre=1.2, inercia=-4), ala_r=ala(-3, nudo=(12, -29), codo=(9, -15), abre=1.2, inercia=-4)),
        "h1e": pose(onda=3.0, boca=0, eriza=1, ala_l=ala(-3), ala_r=ala(-3)),
        "h2p": pose(onda=0.5, bob=6, lean=(0, 2), hincha=-1, rodillas=12, cab=(0, 2), ala_l=dict(ABAJO, inercia=6), ala_r=dict(ABAJO, inercia=6), cola=-0.1),
        "h2a": pose(onda=1.0, alto=10, lean=(0, -5), hincha=2, piernas="empuje", boca=2, ala_l=dict(ABAJO, rot=88, codo=(10, -8), nudo=(13, -16), inercia=-22), ala_r=dict(ABAJO, rot=88, codo=(10, -8), nudo=(13, -16), inercia=-22), cola=0.35),
        "h2b": pose(onda=1.6, alto=15, lean=(0, -2), piernas="recogidas", boca=3, eriza=2, cola=0.45,
                    ala_l=ala(8, abre=1.25, caida=0.55, inercia=20), ala_r=ala(8, abre=1.25, caida=0.55, inercia=20)),
        "h2c": pose(onda=2.2, alto=8, lean=(0, 0), piernas="abajo", boca=3, cola=0.25,
                    ala_l=ala(-3, nudo=(12, -30), codo=(9, -16), caida=0.5, largo=0.9, inercia=-16), ala_r=ala(-3, nudo=(12, -30), codo=(9, -16), caida=0.5, largo=0.9, inercia=-16)),
        "h2d": pose(onda=2.8, bob=7, lean=(0, 3), hincha=-1, rodillas=13, cab=(0, 2), ala_l=dict(ABAJO, inercia=-8, largo=0.64), ala_r=dict(ABAJO, inercia=-8), boca=2, cola=-0.15),
        "h2e": pose(onda=3.2, bob=5, rodillas=12, ala_l=ala(32, caida=0.5, largo=0.8, inercia=4), ala_r=ala(32, caida=0.5, largo=0.8, inercia=4), cola=-0.1),
        "h2f": pose(onda=3.6, bob=1, ala_l=ala(12, inercia=2), ala_r=ala(12, inercia=2), cola=-0.05),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "rykerd"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
