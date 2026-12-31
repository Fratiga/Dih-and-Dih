"""Zaphar en el tablero, dibujado pieza a pieza (29-dic-2026), con la lista de correcciones de la memoria
feedback_heroes_tablero_animacion: un solo arco con intermedios, la estela maciza que barre la punta (2-3 tonos sólidos,
por detrás), el efecto solo en el contacto, la cabeza que sigue al tronco, personalidad en el reposo y nada por delante
de la cara. Es un gigante (2×2): va en el lienzo grande de tablero_heroes (LienzoGigante, GW×GH, suelo GS) y el juego lo
escala. Revisar con revisar_heroe.py zaphar.

Del retrato: rey insecto erguido de hueso claro, la cabeza grande con cuatro ojos amarillos, la vena violeta en la
frente, los cuernos altísimos y el pincho del centro, las mandíbulas dentadas; las guadañas de mantis, el tronco de placas
con púas en la espalda, el manto de quitina violeta sobre los hombros, el abdomen violeta segmentado detrás y las patas de
insecto en tres tramos. No tiene habilidad activa; se animan sus dos rasgos: Devorar y adaptar (atrapa al enemigo con las
guadañas, se lo come y absorbe un rasgo) y Puente de la colmena (chilla y las obreras le tienden un puente sobre el agua).

v4 (crítica del 29-dic): el abdomen se separa de las patas y se une al tronco por un pedicelo de dos nudos; las patas van
más oscuras que el caparazón y los efectos en violeta saturado, para que no se confundan los valores; la cara sin venas
que compitan con los ojos (cuencas oscuras y brillo en el ojo); la guadaña en reposo plegada como una mantis, con el filo
claro; reposo y paso con balanceo de verdad y los cuernos desfasados; la estela del tajo barre la hoja entera de un
fotograma al siguiente; el tajo termina con rebote de peso; devorar con el agarre y el mordisco inequívocos; la colmena
con anticipación en el abdomen y el chillido que va al punto del agua donde salen las obreras.

Se llama desde tablero_heroes.zaphar(): fotos(TH) recibe el módulo tablero_heroes."""
import math

def _cabeza():
    """la cabeza grande del retrato (22 px de ancho): la cúpula de hueso con la luz a la izquierda, la vena violeta solo en
    la cúpula, las cejas oscuras, los cuatro ojos amarillos en dos pares con su cuenca oscura y, aparte, la quijada de
    colmillos (para poder abrirla)"""
    W, c = 22, 10.5
    anchos = [8, 12, 14, 16, 18, 20, 20, 22, 22, 22, 22, 20, 20, 18, 18, 16]
    filas = []
    for j, w in enumerate(anchos):
        fila = ["."] * W; x0 = int(round(c - w / 2 + 0.5)); x1 = x0 + w - 1
        for x in range(x0, x1 + 1):
            u = (x - x0) / max(1, w - 1)
            fila[x] = "*" if u < 0.38 else ("+" if u < 0.8 else "-")
            if x == x0 and j > 2: fila[x] = "+"
        if 1 <= j <= 6: fila[10] = "<" if j % 3 else ">"
        if j == 8:
            for x in (3, 4, 5, 6, 15, 16, 17, 18): fila[x] = "-"
        if j == 9:
            for x, ch in ((3, "s"), (4, "O"), (5, "o"), (6, "s"), (15, "s"), (16, "O"), (17, "o"), (18, "s")): fila[x] = ch
        if j == 10:
            for x, ch in ((4, "s"), (5, "s"), (6, "o"), (7, "s"), (14, "s"), (15, "o"), (16, "s"), (17, "s")): fila[x] = ch
        if j == 11: fila[9] = "-"; fila[12] = "-"
        filas.append("".join(fila))
    q = ["-++*BB*BB*BB*++-", "-+*BB*BB*BB*+-", "-*B*BBBB*B*-", "-*B*BB*B*-", "-*-**-*-", "------"]
    quij = []
    for r in q:
        x0 = int(round(c - len(r) / 2 + 0.5)); quij.append(("." * x0 + r).ljust(W, "."))
    return filas, quij
CABEZA, QUIJADA = _cabeza()

SECUENCIAS = {
    # en reposo: respira hinchando el tronco y subiendo y bajando, el abdomen bombea con retraso, los cuernos se mecen cada
    # uno a su ritmo, chasquea las mandíbulas, ladea la cabeza mirando a su presa, golpea el suelo con una pata y crispa
    # la guadaña
    "reposo": [("idle", 240), ("i2", 180), ("i3", 200), ("i4", 160), ("i5", 220), ("i6", 120), ("i7", 200), ("i8", 180)],
    # el acecho: avanza agazapado, la cabeza adelantada y baja, chasqueando las mandíbulas; las patas en diagonal se alzan
    # mucho y caen de golpe (polvo), y las dos guadañas se adelantan por turnos como tanteando a la presa; el abdomen se
    # balancea con retraso y los cuernos con más retraso
    "paso": [("w1", 150), ("w1b", 90), ("w1c", 90), ("w1d", 100), ("w2", 150), ("w2b", 90), ("w2c", 90), ("w2d", 100)],
    # el tajo de mantis: se yergue con la boca abierta, alza la guadaña por detrás de la cabeza, la descarga en un solo
    # arco (la estela barre la hoja entera), la clava (contacto), aguanta, la arranca hundiéndose por el peso, rebota hacia
    # atrás y se asienta
    "ataque": [("idle", 160), ("ap", 160), ("a0", 260), ("a1a", 60), ("a1", 60), ("a1b", 90), ("a2", 160), ("a3", 120),
               ("a4", 130), ("a5", 160)],
    # Devorar y adaptar: se echa atrás con las dos guadañas alzadas mirando a la presa, se lanza con las guadañas en pinza
    # (una alta y una baja), la atrapa, se la lleva a la boca abierta, la muerde de golpe (el fotograma clave, aguantado)
    # y el rasgo nuevo le sube por el cuerpo; se recompone
    "devorar": [("idle", 160), ("h1p", 200), ("h1a", 100), ("h1b", 200), ("h1c", 180), ("h1d", 260), ("h1e", 280), ("h1f", 180)],
    # Puente de la colmena: el abdomen se contrae y bombea (anticipación), chilla hacia el agua (las ondas van al punto y
    # el agua tiembla), las obreras revientan la superficie ahí mismo, se enganchan unas a otras y el puente queda tendido
    "colmena": [("idle", 160), ("h2p", 220), ("h2a", 200), ("h2b", 180), ("h2c", 200), ("h2d", 300), ("h2e", 180)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "i8", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a3", "a4",
         "a5", "h1p", "h1d", "h1e", "h1f", "h2p", "h2d", "h2e"]

TRAS_CABEZA = []
DETRAS = []
def fotos(TH, extra=False, solo=None):
    EF = TH.EF
    GW, GH, GS, GDY = TH.GW, TH.GH, TH.GS, TH.GDY
    HUESO, VIOLETA = TH.HUESO, TH.VIOLETA                        # ("*", "+", "-") y ("«", "<", ">")
    LEJOS = ((176, 166, 138), (120, 110, 90), (82, 74, 60))     # la guadaña de atrás: un punto más oscura, pero que se lea
    HOJA = ((244, 238, 218), "+", "-")                            # la guadaña de delante: el filo más claro que el hueso
    PATA_D = ((178, 168, 140), (130, 120, 98), (84, 76, 62))      # las patas, más oscuras que el caparazón
    PATA_T = ((126, 116, 96), (92, 84, 70), (64, 58, 50))
    OJO = (255, 214, 80); BRILLO = (255, 250, 214); CUENCA = (62, 40, 58); BOCA = (36, 22, 32)
    LUZV = ((238, 214, 255), (186, 112, 250), (122, 60, 196))   # la luz violeta saturada (estela, rasgo, chillido)
    ORO = ((255, 246, 200), (246, 200, 90), (190, 140, 50))
    POLVO = TH.POLVO
    AGUA = ((170, 220, 240), (90, 150, 200), (50, 96, 140))
    CD0, GD0 = (15, 0), (1.1, 1.3)                                # la guadaña plegada de mantis: el antebrazo adelante, por debajo de la quijada, y la hoja colgando con la punta hacia dentro

    CT0, GT0 = (21, 9), (0.95, 1.2)                               # la de atrás asoma por delante del tronco, más baja que la de delante
    def geom(P):
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0)
        nx, ny = 50 + lean[0], 24 + lean[1] + bob
        hd = (nx + 7, ny + 10); d = P.get("cd", CD0)
        return (hd[0] + d[0], hd[1] + d[1]), P.get("gd", GD0)[0], P.get("gd", GD0)[1]

    def pata(c, cad, pie, lift, cols, pieza, g):
        """una pata de insecto en tres tramos: sube a la rodilla, baja a la tibia y se apoya en la uña"""
        rod = (cad[0] + (pie[0] - cad[0]) * 0.3, cad[1] + 9 - lift * 0.6)
        tob = (cad[0] + (pie[0] - cad[0]) * 0.8, GS - 9 - lift)
        pz = (pie[0], GS - lift)
        TH.miembro(c, cad, rod, g, cols[1], cols[2], pieza, cols[0]); TH.miembro(c, rod, tob, g - 1.2, cols[1], cols[2], pieza, cols[0])
        TH.miembro(c, tob, pz, g - 2.2, cols[1], cols[2], pieza, cols[0])
        c.pon(rod[0], rod[1] - 3, cols[0], "_pua"); c.pon(rod[0] + 1, rod[1] - 2, cols[1], "_pua")

    def guadana_brazo(c, hombro, codo, a, curva, largo, cols, pieza, ancho):
        TH.miembro(c, hombro, codo, ancho + 0.6, cols[0], cols[2], "brazo" + pieza, cols[0])
        return TH.guadana(c, codo, a, largo, curva, cols, "guadana" + pieza, ancho=ancho)

    def pinta(P, f):
        c = TH.LienzoGigante(GW, GH + GDY, OJO, TH.EQ)
        c.fuerte = ("brazo", "garra", "pata", "guadana"); c.tras = []
        c.trazo = []; c.trazo_t = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "guadana_d", "bracito"): c.trazo.append((int(round(x)), int(round(y + GDY))))
            if pieza in ("brazo_t", "guadana_t"): c.trazo_t.append((int(round(x)), int(round(y + GDY))))
            _p(x, y, col, pieza)
        c.pon = pon
        lean = P.get("lean", (0, 0)); bob = P.get("bob", 0)
        hip = (42 + lean[0] * 0.3, 54 + bob); cue = (50 + lean[0], 24 + lean[1] + bob); nx, ny = cue
        pies = P.get("pies", ((27, 0), (52, 0), (32, 0), (58, 0)))           # (x del pie, alzado) de t0, t1, d0, d1
        # la guadaña de atrás (más oscura) y las patas de lejos
        ht = (nx - 5, ny + 10); ct = (ht[0] + P.get("ct", CT0)[0], ht[1] + P.get("ct", CT0)[1])
        at, cvt = P.get("gt", GT0)
        c.tip_t = guadana_brazo(c, ht, ct, at, cvt, 26, LEJOS, "_t", 5.4)
        pata(c, (hip[0] - 6, hip[1] + 1), (pies[0][0], 0), pies[0][1], PATA_T, "pata_t0", 4.4)
        pata(c, (hip[0] + 4, hip[1] + 1), (pies[1][0], 0), pies[1][1], PATA_T, "pata_t1", 4.4)
        # el abdomen detrás, levantado por encima de las patas y unido al tronco por el pedicelo; se mece con retraso
        ab = P.get("abd", (0, 0))
        ac = (hip[0] - 25 + ab[0], hip[1] - 15 + ab[1]); rot = 0.22 + ab[1] * 0.03
        cintura = (hip[0] - 5, hip[1] - 3)
        frente = (ac[0] + math.cos(rot) * 15, ac[1] + math.sin(rot) * 15)
        TH.ovalo_seg(c, ac[0], ac[1], 16, 10, VIOLETA, "abdomen", rayas=5, rot=rot)
        for k in range(3):                                                 # las púas por el lomo del abdomen
            u = -0.6 + k * 0.55; v = -math.sqrt(max(0.0, 1 - u * u))
            px = ac[0] + (u * 16) * math.cos(rot) - (v * 10) * math.sin(rot); py = ac[1] + (u * 16) * math.sin(rot) + (v * 10) * math.cos(rot)
            c.linea((px, py), (px - 1, py - 3), "*", "_pua_abd%d" % k)
        c.abd_c = ac
        for t in (0.3, 0.68):                                              # el pedicelo: dos nudos de hueso
            TH.ovalo_seg(c, frente[0] + (cintura[0] - frente[0]) * t, frente[1] + (cintura[1] - frente[1]) * t, 3.2, 2.6, HUESO, "pedicelo")
        # las patas de cerca
        pata(c, (hip[0] - 3, hip[1] + 3), (pies[2][0], 0), pies[2][1], PATA_D, "pata_d0", 6.2)
        pata(c, (hip[0] + 6, hip[1] + 3), (pies[3][0], 0), pies[3][1], PATA_D, "pata_d1", 6.2)
        # el tronco de placas de hueso, estrecho en la cintura, con púas en la espalda (se hincha al respirar)
        hin = P.get("hincha", 0)
        c.poli([(nx - 11 - hin, ny + 3), (nx + 7 + hin, ny + 1), (nx + 10 + hin, ny + 10), (hip[0] + 6, hip[1]), (hip[0] - 5, hip[1] + 1), (nx - 13 - hin, ny + 13)], "+", "torso",
               lambda x, y: ("*" if x < nx - 6 + (y - ny) * 0.2 else ("+" if x < nx + 4 + (y - ny) * 0.1 else "-")))
        for j in range(int(ny) + 7, int(hip[1]) - 2, 4): c.linea((nx - 11 + (j - ny) * 0.2, j), (nx + 8 - (j - ny) * 0.1, j), "-", "_placa")
        for k in range(6):
            c.linea((nx - 12 + k * 0.6, ny + 4 + k * 5), (nx - 19 - k * 0.4, ny + 1 + k * 5), "*", "_pua_esp%d" % k); c.pon(nx - 19 - k * 0.4, ny + 1 + k * 5, "+", "_pua_esp%d" % k)
        # el manto de quitina violeta sobre los hombros, con el borde dentado
        c.poli([(nx - 15, ny + 3), (nx - 5, ny - 4), (nx + 9, ny - 2), (nx + 13, ny + 7), (nx + 7, ny + 11), (nx + 2, ny + 8), (nx - 3, ny + 13), (nx - 9, ny + 9), (nx - 14, ny + 14), (nx - 17, ny + 9)], "<", "manto",
               lambda x, y: "«" if y < ny + 1 else ("<" if x < nx else ">"))
        # los bracitos que agarran
        hb = (nx + 3, ny + 16); mb = (hb[0] + P.get("bra", (8, 5))[0], hb[1] + P.get("bra", (8, 5))[1])
        TH.miembro(c, hb, mb, 2.6, "*", "-", "bracito", "*"); c.pon(mb[0] + 1, mb[1], "-", "bracito"); c.pon(mb[0] + 2, mb[1] + 1, "-", "bracito")
        hd = (nx + 7, ny + 10); cd, ad, cvd = geom(P)
        c.tip = guadana_brazo(c, hd, cd, ad, cvd, 30, HOJA, "_d", 6.6)     # la guadaña de delante, por detrás de la cabeza
        # la cabeza: grande, cuatro ojos, los cuernos altísimos curvados hacia atrás, el pincho del centro y las mandíbulas
        cab = P.get("cab", (0, 0)); hx, hy = nx + 4 + cab[0], ny - 8 + cab[1]
        abre = P.get("abre", 0); cu = P.get("cu", (0.0, 0.0))
        x0c, y0c = round(hx - 8), round(hy - 12)                      # la esquina de la rejilla de la cabeza
        for lado, cuerno in ((-1, cu[0]), (1, cu[1])):                  # los cuernos, cada uno a su ritmo, y el pincho
            base = (x0c + 11 + lado * 6, y0c + 2)
            TH.guadana(c, base, -1.6 + lado * 0.25 + cuerno * lado, 22, (-1.0 if lado < 0 else 0.9) * 0.9, HUESO, "cuernos%d" % lado, ancho=3.0)
        TH.guadana(c, (x0c + 11, y0c), -1.57 + (cu[0] + cu[1]) * 0.25, 12, 0.0, HUESO, "cuernos_centro", ancho=2.4)
        COL = {"o": OJO, "O": BRILLO, "s": CUENCA}
        for j, fila in enumerate(CABEZA):
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x0c + i, y0c + j, COL.get(ch, ch), "cabeza")
        for j, fila in enumerate(QUIJADA):                              # la quijada baja para abrir la boca
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x0c + i, y0c + len(CABEZA) + j + abre, BOCA if ch == "B" else ch, "cabeza")
        for k in range(abre):                                           # el hueco oscuro de la boca abierta
            for i in range(6, 16): c.pon(x0c + i, y0c + len(CABEZA) + k, BOCA, "cabeza")
        c.boca = (x0c + 11, y0c + len(CABEZA) + 2 + abre); c.cabeza_c = (x0c + 11, y0c + 7)
        cabp = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cabp); x1 = max(x for x, _ in cabp); y0 = min(y for _, y in cabp); y1 = max(y for _, y in cabp)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1 and c.px.get(q, (0, ""))[1] != "cabeza"]
        if pisa and not P.get("alza"): TRAS_CABEZA.append((f, len(pisa)))
        tapa = {q for q in c.trazo if c.px.get(q, (0, ""))[1] == "cabeza"}  # brazo o guadaña escondidos detrás de la cabeza
        tapa_t = {q for q in c.trazo_t if c.px.get(q, (0, ""))[1] in ("cabeza", "cuernos-1", "cuernos1", "cuernos_centro")}
        cuernos = {q for q, v in c.px.items() if v[1].startswith("cuernos")}
        junto = {(x + dx, y + dy) for (x, y) in cabp | cuernos for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
        caja = lambda q: q in junto                                      # tocando o detrás de la cabeza o de los cuernos
        cerca = {q for q in c.trazo if caja(q)} | tapa; cerca_t = {q for q in c.trazo_t if caja(q)} | tapa_t
        efectos(c, P, f)
        estela_cab = {(round(x), round(y + GDY)) for (x, y, _, _) in c.tras if caja((round(x), round(y + GDY)))}
        if cerca or cerca_t or estela_cab: DETRAS.append((f, len(cerca), len(cerca_t), len(estela_cab)))   # siempre 0: nada cruza la cabeza
        im = c.imagen()
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:                                   # las estelas, solo por detrás de la figura
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR + GDY
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue                                        # la estela maciza: sin transparencias ni ruido
            if al >= hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    CADENA = ["a0", "a1a", "a1", "a1b"]
    def estela(c, f):
        """el barrido de la guadaña de un fotograma al siguiente: la parte de fuera de la hoja (más cuanto más reciente)
        se arrastra entre las dos poses, con el codo y el ángulo interpolados, y deja una media luna maciza de tres tonos:
        el violeta oscuro en lo viejo y fino, el claro en lo que acaba de pasar. Por detrás de la figura."""
        i = CADENA.index(f)
        for seg in range(max(1, i - 1), i + 1):
            (ca, aa, va), (cb, ab, vb) = geom(POSES[CADENA[seg - 1]]), geom(POSES[CADENA[seg]])
            viejo = seg < i
            n = 48
            for s in range(n + 1):
                t = s / n
                if viejo and t < 0.35: continue
                edad = t * 0.5 if viejo else 0.5 + t * 0.5                 # 0 = lo más viejo, 1 = la pose de ahora
                cd = (ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t)
                a = aa + (ab - aa) * t; v = va + (vb - va) * t
                desde = 0.9 - 0.5 * edad
                col = LUZV[2] if edad < 0.45 else (LUZV[1] if edad < 0.82 else LUZV[0])
                x, y = cd
                for k in range(30):
                    q = k / 30; ang = a + v * q * q; x += math.cos(ang); y += math.sin(ang)
                    if q >= desde: c.tras.append((round(x), round(y), col, 255))

    def obrera(c, x, y, k):
        TH.ovalo_seg(c, x, y, 5, 3.5, VIOLETA, "_obrera%d" % k); TH.ovalo_seg(c, x + 6, y - 3, 3, 2.8, HUESO, "_obrera_cab%d" % k)
        for j in range(3): c.linea((x - 3 + j * 3, y + 2), (x - 4 + j * 3, y + 5), "-", "_obrera_pata%d" % k)

    PRESA = ["..kk..", ".kkkk.", "..kk..", ".kkkk.", "kkkkkk", ".kkkk.", ".k..k.", ".k..k.", "kk..kk"]
    def presa(c, px, py, rot=False):
        """el enemigo atrapado, en sombra (de pie o, con rot, tumbado entre las guadañas)"""
        for j, fl in enumerate(PRESA):
            for i, ch in enumerate(fl):
                if ch == "k": EF.fx(c, px - 3 + (j if rot else i), py - 4 + (i if rot else j), (52, 44, 56), 255)

    def onda_suelo(c, x, rs):
        for r in rs:
            for k in range(int(r * 6)):
                a = 2 * math.pi * k / int(r * 6); EF.fx(c, x + math.cos(a) * r, GS - 1 + math.sin(a) * r * 0.3, LUZV[1] if r == rs[0] else LUZV[2], 230)

    AGUA_X = 78
    def efectos(c, P, f):
        for n in P.get("polvo", ()):                                                                 # el pie cae de golpe
            x = P["pies"][n][0]
            for k in range(5): EF.fx(c, x - 4 + k * 2, GS - 1 - (k % 2), POLVO[k % 3], 210)
            EF.fx(c, x - 5, GS - 3, POLVO[1], 200); EF.fx(c, x + 5, GS - 3, POLVO[1], 200)
        # el tajo
        if f in CADENA[1:]: estela(c, f)
        if f == "a1b":
            x, y = c.tip; EF.impacto(c, x + 1, y, 8, cols=LUZV)                                        # el contacto, solo aquí
            for k in range(7): EF.fx(c, x - 8 + k * 3, GS - 1 - (k % 2), POLVO[k % 3], 220)
        if f == "a2":
            x, y = c.tip; EF.humo(c, (x, GS - 4), 4, semilla=3, cols=POLVO, fuerza=170)
        if f == "a3":
            x, y = c.tip; EF.humo(c, (x + 3, GS - 3), 5, semilla=4, cols=POLVO, fuerza=150)
            for k in range(5): EF.fx(c, x - 2 + k * 2, GS - 3 - k % 3 * 2, POLVO[k % 3], 220)         # las piedras que salta al arrancarla
        # Devorar y adaptar
        if f in ("h1p", "h1a"): presa(c, 82, GS - 4)                                                  # la presa, de pie, mirándolo
        if f == "h1b":
            x, y = c.tip
            presa(c, x - 1, y + 2); EF.impacto(c, x + 2, y - 1, 5, cols=LUZV)                         # la pinza se cierra
        if f == "h1c":
            x, y = c.tip
            presa(c, x - 1, y + 1, rot=True)                                                           # la lleva a la boca
        if f == "h1d":                                                                                # el mordisco
            bx, by = c.boca
            for k in range(20):
                a = -1.4 + k * 0.22; d = 4 + k % 4 * 2; EF.fx(c, bx + 10 + math.cos(a) * d, by + 2 + math.sin(a) * d, LUZV[k % 3], 245)
            EF.impacto(c, bx + 10, by + 2, 7, cols=LUZV)
        if f == "h1e":                                                                                # el rasgo le recorre el cuerpo
            for k in range(14):
                EF.fx(c, 34 + (k * 7) % 22, GS - 4 - k * 4, LUZV[k % 2], 230)
            EF.brillo(c, (48, 50), 10, LUZV[1], 90)
            for (dx, dy) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): EF.fx(c, c.cabeza_c[0] + dx, c.cabeza_c[1] - 20 + dy, ORO[1], 240)   # el rasgo ganado
        if f == "h1f": TH.motas(c, (48, 40), 6, 16, cols=LUZV, semilla=5, sube=10)
        # Puente de la colmena
        if f == "h2p":                                                                                # el abdomen bombea
            ax, ay = c.abd_c
            for k in range(5): EF.fx(c, ax - 8 + k * 4, ay + (k % 2) - 1, LUZV[0], 220)
        if f in ("h2a", "h2b", "h2c", "h2d"):
            for k in range(26):
                for j in range(2): EF.fx(c, AGUA_X - 14 + k, GS - j, AGUA[(k + j) % 3], 230)           # el agua
        if f == "h2a":
            EF.ondas(c, (c.boca[0] + 20, c.boca[1] + 12), (4, 8, 12), 0.9, cols=LUZV, ang=0.75)          # el chillido, hacia el agua
            onda_suelo(c, AGUA_X, (3, 7))
        if f == "h2b":
            onda_suelo(c, AGUA_X, (10,))
            EF.humo(c, (AGUA_X, GS - 3), 5, semilla=7, cols=AGUA, fuerza=200)                           # la superficie revienta
            for k, x in enumerate((AGUA_X - 8, AGUA_X, AGUA_X + 8)): obrera(c, x, GS - 2 - (k % 2) * 3, k)
        if f == "h2c":
            for k, (x, y) in enumerate(((66, GS - 4), (73, GS - 8), (80, GS - 10), (87, GS - 7))): obrera(c, x, y, k)
        if f == "h2d":
            for k, (x, y) in enumerate(((64, GS - 4), (70, GS - 8), (76, GS - 10), (82, GS - 10), (88, GS - 8))): obrera(c, x, y, k)
            TH.motas(c, (78, GS - 12), 5, 10, cols=LUZV, semilla=6, sube=6)

    def pose(**k):
        P = dict(k); P.setdefault("gd", GD0); return P
    # el paso: las patas en diagonal (t0 con d1, t1 con d0); la pareja apoyada barre hacia atrás y la otra se alza y avanza
    def paso(fA, lA, fB, lB, **k):
        return pose(pies=((27 + fA, lA), (52 + fB, lB), (32 + fB, lB), (58 + fA, lA)), **k)
    POSES = {
        # el reposo
        "idle": pose(),
        "i2": pose(bob=-1, hincha=1, abd=(0, -1), cab=(0, -1), cu=(0.06, 0.0)),
        "i3": pose(bob=-2, hincha=2, abd=(0, -2), cab=(0, -1), abre=3, cu=(0.1, 0.05)),
        "i4": pose(bob=-1, hincha=1, abd=(1, -1), cab=(1, 0), cu=(0.05, 0.1)),
        "i5": pose(bob=0, abd=(1, 0), cab=(2, 1), cu=(-0.03, 0.08), gd=(1.0, 1.25), pies=((27, 0), (52, 0), (32, 0), (59, 3))),
        "i6": pose(bob=1, abd=(0, 1), cab=(2, 0), abre=3, cu=(-0.06, 0.02), gd=(0.8, 1.15), cd=(18, -1), pies=((27, 0), (52, 0), (32, 0), (58, 0))),
        "i7": pose(bob=1, abd=(-1, 1), cab=(1, 0), abre=1, cu=(-0.03, -0.05), gd=(1.15, 1.3)),
        "i8": pose(bob=0, abd=(-1, 0), cu=(0.0, -0.04)),
        # el paso (contacto con caída, despegue, en el aire alto, bajando; y la otra pareja)
        "w1": paso(5, 0, -5, 0, bob=4, lean=(7, 3), cab=(2, 1), abre=0, abd=(-3, -2), cu=(-0.12, -0.14), cd=(18, -3), gd=(0.35, 1.0),
                   ct=(22, 10), gt=(1.0, 1.2), polvo=(1, 2)),
        "w1b": paso(2, 0, -2, 6, bob=2, lean=(7, 2), cab=(2, 0), abre=3, abd=(-3, 1), cu=(-0.05, -0.08), cd=(17, -2), gd=(0.5, 1.1),
                    ct=(22, 9), gt=(0.95, 1.2)),
        "w1c": paso(-2, 0, 2, 8, bob=1, lean=(6, 2), cab=(2, 0), abre=3, abd=(-1, 3), cu=(0.06, 0.04), cd=(16, 0), gd=(0.8, 1.2),
                    ct=(24, 7), gt=(0.7, 1.1)),
        "w1d": paso(-5, 0, 5, 3, bob=2, lean=(7, 2), cab=(2, 1), abre=1, abd=(1, 2), cu=(0.1, 0.12), cd=(15, 1), gd=(1.0, 1.3),
                    ct=(26, 5), gt=(0.45, 1.0)),
        "w2": paso(-5, 0, 5, 0, bob=4, lean=(7, 3), cab=(2, 1), abre=0, abd=(3, -2), cu=(-0.14, -0.12), cd=(15, 1), gd=(1.1, 1.3),
                   ct=(27, 4), gt=(0.35, 0.95), polvo=(0, 3)),
        "w2b": paso(-2, 6, 2, 0, bob=2, lean=(7, 2), cab=(2, 0), abre=3, abd=(3, 1), cu=(-0.08, -0.05), cd=(15, 0), gd=(1.05, 1.3),
                    ct=(26, 5), gt=(0.5, 1.0)),
        "w2c": paso(2, 8, -2, 0, bob=1, lean=(6, 2), cab=(2, 0), abre=3, abd=(1, 3), cu=(0.04, 0.06), cd=(16, -1), gd=(0.8, 1.2),
                    ct=(24, 7), gt=(0.75, 1.1)),
        "w2d": paso(5, 3, -5, 0, bob=2, lean=(7, 2), cab=(2, 1), abre=1, abd=(-1, 2), cu=(0.12, 0.1), cd=(17, -2), gd=(0.55, 1.1),
                    ct=(22, 9), gt=(0.9, 1.15)),
        # el tajo de mantis
        "ap": pose(lean=(-1, -2), bob=-1, cd=(10, -3), gd=(-1.4, 2.0), abre=2, cu=(0.05, 0.03), abd=(1, 0)),
        "a0": pose(lean=(-4, -1), alza=True, cd=(20, -8), gd=(-1.65, 1.4), ct=(24, 6), gt=(0.45, 1.0), abre=3, cu=(0.12, 0.1), abd=(2, -1)),
        "a1a": pose(lean=(1, 0), alza=True, cd=(20, -5), gd=(-1.0, 1.8), abre=4, abd=(1, 0)),
        "a1": pose(lean=(5, 2), cd=(14, 3), gd=(-0.5, 2.2), abre=3, abd=(-2, 0), pies=((27, 0), (52, 0), (34, 0), (62, 0))),
        "a1b": pose(lean=(8, 5), cd=(12, 10), gd=(0.5, 1.6), abre=2, abd=(-3, 1), cu=(-0.06, -0.08), pies=((27, 0), (52, 0), (35, 0), (64, 0))),
        "a2": pose(lean=(8, 6), cd=(12, 11), gd=(0.55, 1.6), abre=0, abd=(-2, 2), cu=(-0.04, -0.05), pies=((27, 0), (52, 0), (35, 0), (64, 0))),
        "a3": pose(lean=(5, 5), bob=2, cd=(11, 8), gd=(-0.2, 2.2), abd=(-4, 3), cu=(-0.08, -0.06), pies=((27, 0), (52, 0), (34, 0), (62, 0))),
        "a4": pose(lean=(-2, -2), bob=-1, cd=(15, -4), gd=(-1.3, 1.8), abd=(2, -1), cu=(0.08, 0.05), abre=1),
        "a5": pose(lean=(0, 0), bob=1, abd=(1, 1), cu=(-0.03, 0.0)),
        # Devorar y adaptar
        "h1p": pose(lean=(-2, -2), bob=-1, alza=True, cd=(15, -8), gd=(-1.6, 1.5), ct=(24, 6), gt=(0.45, 1.0), hincha=1, abd=(1, -1), cu=(0.08, 0.06)),
        "h1a": pose(lean=(7, 3), cd=(15, -2), gd=(-0.35, 1.3), ct=(15, 8), gt=(0.15, 1.2), abre=2, abd=(-3, 1), cu=(-0.06, -0.08),
                    pies=((27, 0), (52, 0), (35, 0), (64, 0))),
        "h1b": pose(lean=(7, 3), cd=(15, 0), gd=(0.05, 1.9), ct=(15, 7), gt=(0.0, 0.9), abre=3, abd=(-3, 1), bra=(10, 0),
                    pies=((27, 0), (52, 0), (35, 0), (64, 0))),
        "h1c": pose(lean=(1, -1), cd=(13, -3), gd=(-0.9, 2.3), ct=(16, 5), gt=(-0.5, 1.6), abre=6, bra=(10, -2), cab=(1, -3), abd=(1, 0)),
        "h1d": pose(lean=(3, 1), cab=(2, 2), abre=0, hincha=1, cd=(12, 0), gd=(-1.0, 2.3), ct=(22, 8), gt=(0.9, 1.2), abd=(-1, 1), cu=(-0.08, -0.08)),
        "h1e": pose(lean=(-3, -4), cd=(15, -8), gd=(-1.6, 1.5), alza=True, ct=(24, 6), gt=(0.45, 1.0), hincha=2, cu=(0.12, 0.12), bob=-2, abre=2),
        "h1f": pose(lean=(0, 0), hincha=1, abd=(0, 1)),
        # Puente de la colmena
        "h2p": pose(lean=(-1, 0), bob=1, cab=(0, 1), abd=(3, -3), hincha=2, cu=(-0.08, -0.08)),
        "h2a": pose(lean=(-3, -4), cab=(2, -1), abre=4, cu=(0.15, 0.15), hincha=2, bob=-2, cd=(22, -7), gd=(-1.6, 1.4), alza=True, ct=(24, 6), gt=(0.45, 1.0), abd=(-2, 1)),
        "h2b": pose(lean=(-1, -2), cab=(1, 0), abre=3, cu=(0.1, 0.08), hincha=1, cd=(19, -6), gd=(-1.3, 1.7), alza=True, abd=(-1, 1)),
        "h2c": pose(lean=(1, 0), cab=(1, 0), abre=1),
        "h2d": pose(lean=(2, 1), cab=(1, 0), abre=0, gd=(1.0, 1.25)),
        "h2e": pose(lean=(0, 0), abre=2),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "zaphar"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
