"""Reinhardt Shield en el tablero, dibujado a mano (28-dic-2026), con la lista de correcciones de la memoria
feedback_heroes_tablero_animacion: 3/4 de cuerpo entero y cabeza que gira con el tronco, brazos casi rectos al golpear,
el arma gira alrededor de un pivote fijo (el puño de delante; el otro agarra el asta por detrás), estela maciza de 2-3
oros sin transparencias, efecto solo en la estela y en el contacto, un solo arco con intermedios, juntas oscuras entre
placas y personalidad en el reposo. Revisar con revisar_heroe.py reinhardt.

Del retrato: el más ancho de todos (mucha vida y defensa), armadura de placas gris oscura con ribetes y gola de oro y el
cinto de cuero con la hebilla dorada; melena y barba color cobre, parche negro en un ojo y el otro verde azulado, una
cicatriz; la alabarda de asta de madera con la hoja dorada (hacha, pica y gancho). No tiene habilidad activa; sus dos
efectos se animan como habilidades: ¡Formad! (los de su lado ganan defensa: clava la alabarda, alza el puño y salen los
escudos de la legión) y ¡Recibid la carga! (pega más a la caballería: se afianza con la alabarda en ristre, aguanta la
embestida y responde con una estocada).

Se llama desde tablero_heroes.reinhardt(): fotos(TH) recibe el módulo tablero_heroes."""
import math

CARA = [                       # a 3/4 hacia la derecha: el parche en el ojo de delante del perfil, el ojo verde azulado,
    "...ԹԸԸԸԸԹ.....",          # la cicatriz en la mejilla, el bigote y la barba de cobre
    "..ԸԷԷԷԷԸԸԹ....",
    ".ԸԷԷԸԷԷԷԸԸԹ...",
    ".ԸԸԷԸԸԸԸԷԸԸԹ..",
    "ԹԸԸԸԽԺԺԺԺԸԸԹ..",
    "ԸԸԸԺԺԽԺԺԺԺԸԹ..",
    "ԸԸԺԺԼԺԽԽԽԺԺԹ..",
    "ԸԸԻԺԻԺԽԽԽԻԺԹ..",
    ".ԸԻԺԺԻԺԺԺԺԺ...",
    ".ԸԷԸԸԺԺԸԸԷԸ...",
    ".ԸԷԷԸԸԸԸԷԷԸ...",
    "..ԸԷԷԸԸԷԷԸԹ...",
    "...ԸԸԷԷԸԸԹ....",
    ".....ԸԸԹ......",
]
CARA_GRITO = [r[:] for r in CARA]
CARA_GRITO[9] = ".ԸԷԸԸԖԖԖԸԷԸ..."             # la boca abierta entre la barba
CARA_GRITO[10] = ".ԸԷԷԸԖԖԖԸԷԸ..."
CARA_SONRISA = [r[:] for r in CARA]
CARA_SONRISA[9] = ".ԸԷԸԸԺԖԖԖԷԸ..."             # la media sonrisa: la comisura de delante sube entre la barba
CARA_PERFIL = [                # de lado: la nariz y la barba hacia delante, la correa del parche cruza la sien
    "...ԹԸԸԸԹ......",
    "..ԸԷԷԷԷԸԹ.....",
    ".ԸԷԷԸԷԷԸԸԹ....",
    ".ԸԸԷԸԸԸԷԸԸԹ...",
    "ԹԸԸԸԸԸԽԽԺԺԹ...",
    "ԸԸԸԸԸԽԺԺԺԺԺ...",
    "ԸԸԸԸԸԺԺԺԼԺԺԹ..",
    "ԸԸԸԸԻԺԺԺԺԺԺԺԻ.",
    ".ԸԸԸԻԺԺԺԺԺԻ...",
    ".ԸԸԸԷԸԸԸԸԷԸԸ..",
    ".ԸԸԷԷԸԸԸԷԷԸԸԹ.",
    "..ԸԸԷԷԸԸԷԷԸԹ..",
    "...ԸԸԸԷԷԸԹ....",
    "......ԸԸԹ.....",
]
CARA_PERFIL_GRITO = None                   # se rellena tras definir el perfil
CARA_ESPALDA = [               # de espaldas: la melena de cobre con el nudo de la correa del parche
    "...ԹԸԸԸԸԹ.....",
    "..ԸԷԷԷԷԸԸԹ....",
    ".ԸԷԷԸԷԷԷԸԸԹ...",
    ".ԸԷԸԸԸԷԸԸԷԸԹ..",
    "ԹԸԸԷԸԸԸԷԸԸԸԹ..",
    "ԸԸԽԽԽԽԽԽԽԸԸԹ..",
    "ԸԸԷԸԸԷԸԸԷԸԸԹ..",
    "ԸԸԸԷԸԸԷԸԸԷԸԹ..",
    ".ԸԸԸԷԸԸԷԸԸԸ...",
    ".ԸԷԸԸԷԸԸԷԸԸ...",
    "..ԸԸԷԸԸԷԸԸԹ...",
    "...ԸԸԸԸԸԸԹ....",
    "..............",
    "..............",
]
CARA_PERFIL_GRITO = [r[:] for r in CARA_PERFIL]
CARA_PERFIL_GRITO[9] = ".ԸԸԸԷԸԸԖԖԖԸԸ.."           # ruge de lado
CARA_PERFIL_GRITO[10] = ".ԸԸԷԷԸԸԖԖԸԸԸԹ."
TORSO = [
    "..ԴԵԵԵԵԵԵԵԴ...",
    ".ԴԳԳԵԵԵԵԵԵԴ...",
    "ԴԳԳԲԱԱԱԱԱԲԲԴ..",
    "ԴԳԳԲԱԱԱԱԱԱԲԲԴ.",
    "ԴԳԳԲԲԱԱԱԱԲԲԲԴ.",
    "ԴԳԳԳԲԵԵԵԲԲԳԳԴ.",
    ".ԴԳԳԲԲԲԲԲԳԳԴ..",
    ".ԴԳԳԳԲԲԲԳԳԳԴ..",
    ".ԾԾԾԾԾԵԵԾԾԾԾ..",
    ".ԴԳԳԲԲԲԲԲԳԳԴ..",
    ".ԴԳԳԲԲԲԲԲԳԳԴ..",
    "..ԴԳԳԲԲԲԳԳԴ...",
]
TORSO_FRENTE = [
    "...ԴԵԵԵԵԵԵԵԵԴ...",
    "..ԴԳԳԵԵԵԵԵԵԳԳԴ..",
    ".ԴԳԳԲԱԱԱԱԱԱԲԳԳԴ.",
    "ԴԳԳԲԱԱԱԱԱԱԱԱԲԳԳԴ",
    "ԴԳԳԲԵԵԱԱԱԵԵԱԲԳԳԴ",
    "ԴԳԳԳԲԲԵԱԱԵԲԲԳԳԳԴ",
    ".ԴԳԳԲԲԲԱԱԲԲԲԳԳԴ.",
    ".ԴԳԳԳԲԲԲԲԲԲԳԳԳԴ.",
    ".ԾԾԾԾԾԾԵԵԾԾԾԾԾԾ.",
    ".ԴԳԳԲԲԲԲԲԲԲԳԳԴ..",
    ".ԴԳԳԲԲԲԲԲԲԲԳԳԴ..",
    "..ԴԳԳԲԲԲԲԲԳԳԴ...",
]
TORSO_ESPALDA = [
    "..ԴԵԵԵԵԵԵԵԴ...",
    ".ԴԳԳԲԲԳԲԲԳԳԴ..",
    "ԴԳԳԲԲԲԳԲԲԲԳԳԴ.",
    "ԴԳԳԲԲԱԳԱԲԲԳԳԴ.",
    "ԴԳԳԲԲԱԳԱԲԲԳԳԴ.",
    "ԴԳԳԳԲԲԳԲԲԳԳԳԴ.",
    ".ԴԳԳԲԲԳԲԲԳԳԴ..",
    ".ԴԳԳԳԲԳԲԳԳԳԴ..",
    ".ԾԾԾԾԾԾԾԾԾԾԾ..",
    ".ԴԳԳԲԲԲԲԲԳԳԴ..",
    ".ԴԳԳԲԲԲԲԲԳԳԴ..",
    "..ԴԳԳԲԲԲԳԳԴ...",
]
FALDON = ["ԴԳԲԲԱԱԲԲԳԴ", "ԴԳԲԲԱԱԲԲԳԴ", "ԴԳԲԲ..ԲԲԳԴ", "ԶԵԵԶ..ԶԵԵԶ"]           # las escarcelas
HOMBRERA = ["..ԴԴԴԴԴԴ..", ".ԴԲԱԱԱԱԲԴ.", "ԴԲԱԱԱԱԱԱԲԴ", "ԴԳԲԱԱԱԱԲԳԴ", "ԴԳԲԲԱԱԲԲԳԴ", "ԶԵԵԵԵԵԵԵԵԶ", ".ԴԳԳԳԳԳԳԴ."]
MUSLO = ["ԴԳԲԱԴ", "ԴԳԲԱԴ", "ԴԳԲԱԴ", "ԴԳԲԲԴ", "ԴԳԲԲԴ"]
GREBA = ["ԴԳԲԱԴ", "ԴԳԲԱԴ", "ԴԳԲԱԴ", "ԴԳԲԱԴ", ".ԴԳԲԴ", ".ԴԳԲԴ"]
RODILLA = [".ԴԵԴ.", "ԴԱԱԵԴ", ".ԴԲԴ."]
PIE = ["ԴԳԲԱԱԴ..", "ԴԳԲԱԱԱԲԴ", "ԴԴԴԴԴԴԴԴ"]
MANO = ["ԳԲԱ", "ԳԲԲ", "ԴԳԳ"]
OSCURO = {"Ա": "Բ", "Բ": "Գ", "Գ": "Դ", "Ե": "Զ"}

SECUENCIAS = {
    # en reposo: la alabarda plantada a su lado como un estandarte, el otro brazo suelto; respira hondo, se mesa la barba
    # con la mano libre, mira de reojo a su derecha (la cabeza gira), da un golpecito con la alabarda en el suelo
    "reposo": [("idle", 300), ("i2", 240), ("i3", 260), ("i4", 300), ("i5", 220), ("i6", 160), ("i7", 260)],
    # el paso de marcha: cuatro tiempos por pie, pesado; la alabarda en alto en la mano, el otro brazo suelto (codo atrás)
    "paso": [("w1", 150), ("w1b", 120), ("w1c", 130), ("w1d", 120), ("w2", 150), ("w2b", 120), ("w2c", 130), ("w2d", 120)],
    # el hachazo: agarra a dos manos, la alza a lo alto por delante (de lado), da el paso y la descarga en un solo arco
    # hasta clavar la hoja en el suelo delante, aguanta, la saca y vuelve a plantarla
    # copiado de la referencia del usuario (retoques-de-una-vez/heroes/reinhardt/referencia_ataque.webp): anticipación con
    # la alabarda a dos manos por encima de la cabeza, inicio del tajo por arriba, impacto a fondo contra el suelo, inercia,
    # recuperación con la alabarda cruzada y guardia
    "ataque": [("idle", 160), ("a0", 280), ("a1", 70), ("a2", 220), ("a3", 150), ("a4", 170), ("a5", 220)],
    # ¡Formad!: alza la alabarda, la clava de golpe (polvo y rodillas), alza el puño gritando y un anillo de oro crece
    # desde sus pies con chispas donde estarían los suyos, y se deshace; baja el puño
    "formad": [("idle", 160), ("h1p", 160), ("h1a", 120), ("h1b", 200), ("h1c", 300), ("h1d", 260), ("h1e", 180)],
    # ¡Recibid la carga!: se afianza con la alabarda en ristre (en dos pasos), la embestida llega en polvo, la para en la
    # pica (estallido, resbala hacia atrás), responde con una estocada y se yergue
    "carga": [("idle", 160), ("h2p", 150), ("h2a", 180), ("h2b", 200), ("h2c", 120), ("h2d", 160), ("h2e", 200)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "i7", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "a3", "a4", "a5",
         "h1p", "h1d", "h1e", "h2p", "h2d", "h2e"]

BRAZO = 8.5
GIRO_BASE = "frente"
HOMBROS = {"lado": (2, 1), "espalda": (4, -3), "frente": (-2, 5)}
ASTA = 30                      # el asta entera, sin la hoja
SUELO = 58
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "Ա": (146, 150, 158), "Բ": (102, 106, 116), "Գ": (68, 70, 80), "Դ": (38, 38, 48),        # el acero gris oscuro
        "Ե": (238, 188, 42), "Զ": (168, 122, 24),                                                # el oro
        "Է": (218, 116, 56), "Ը": (170, 76, 36), "Թ": (108, 44, 24),                             # el cobre del pelo y la barba
        "Ժ": (226, 172, 132), "Ի": (176, 118, 92), "Լ": (110, 228, 220), "Խ": (24, 20, 24),     # piel, ojo y parche
        "Ծ": (94, 58, 34), "Կ": (118, 78, 46), "Հ": (72, 46, 28), "Ԗ": (60, 20, 20),             # cuero, madera y boca
    })
    ORO = ((255, 246, 200), (246, 196, 60), (196, 136, 30))
    POLVO = ((214, 200, 176), (170, 156, 134), (120, 108, 92))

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
        rejilla(c, PIE, round(pie[0]) - 3, round(pie[1]), pieza, mp)

    def brazo(c, hombro, mano, pieza, oscura, atras=False):
        cl, cm, cs = ("Բ", "Գ", "Դ") if oscura else ("Ա", "Բ", "Գ")
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, (lambda x, y: -x) if atras else (lambda x, y: y))[0]
        lc = math.hypot(codo[0] - hombro[0], codo[1] - hombro[1]) or 1; k = min(1, 3 / lc)
        h2 = (hombro[0] + (codo[0] - hombro[0]) * k, hombro[1] + (codo[1] - hombro[1]) * k)
        for (p, q, w) in ((h2, codo, 6.6), (codo, mano, 6)):                # el contorno oscuro: el brazo se despega del peto
            TH.miembro(c, p, q, w, "Դ", "Դ", pieza, "Դ")
        TH.miembro(c, hombro, codo, 5, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 4.5, cm, cs, pieza, cl)
        rejilla(c, [".Ե.", "ԵԱԵ", ".Ե."], round(codo[0]) - 1, round(codo[1]) - 1, pieza, OSCURO if oscura else None)   # la codera

    def alabarda(c, P):
        """la alabarda alrededor de su pivote (el puño de delante): el asta de madera hacia atrás hasta el regatón y hacia
        delante hasta la hoja dorada: el hacha del lado del filo, la pica en la punta y el gancho del otro lado"""
        m, a = (P["mt"] if P.get("arma_en") == "t" else P["md"]), P["ha"]; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        adel = P.get("adel", 10); atras = ASTA - adel
        if P.get("plantada"):                         # plantada como un estandarte: más alta que él, el regatón en el suelo
            atras = (SUELO - m[1]) / max(0.3, -uy) if uy < -0.3 else atras; adel = 44 - atras
        for k in range(int(-atras), int(adel) + 1):
            x, y = m[0] + ux * k, m[1] + uy * k
            c.pon(x, y, "Կ", "alabarda"); c.pon(x + vx * 0.8, y + vy * 0.8, "Հ", "alabarda")
        c.pon(m[0] - ux * atras, m[1] - uy * atras, "Գ", "alabarda")          # el regatón de hierro
        H = (m[0] + ux * adel, m[1] + uy * adel)
        for k in range(0, 7):                                                   # el hacha: del lado del filo (+v)
            w = 4 if 1 <= k <= 4 else 2
            for t in range(1, w + 1):
                c.pon(H[0] + ux * k + vx * t, H[1] + uy * k + vy * t, "Ե" if t == w else ("Զ" if k in (0, 6) else "Ե"), "alabarda")
            c.pon(H[0] + ux * k + vx * (w + 0.8), H[1] + uy * k + vy * (w + 0.8), "Ա", "alabarda")   # el filo, claro
        for k in range(0, 11): c.pon(H[0] + ux * k, H[1] + uy * k, "Ե" if k < 8 else "Ա", "alabarda")   # la pica
        for t in range(1, 3): c.pon(H[0] + ux * 3 - vx * t, H[1] + uy * 3 - vy * t, "Զ", "alabarda")   # el gancho
        c.cabeza_alabarda = (H[0] + ux * 3 + vx * 3, H[1] + uy * 3 + vy * 3); c.punta = (H[0] + ux * 10, H[1] + uy * 10)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (110, 228, 220), TH.EQ); c.fuerte = ("brazo", "mano", "alabarda"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "mano_d", "alabarda", "mano_t2"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "frente"); fase = P.get("fase", 0)
        dd, dt = HOMBROS[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0)
        hx, hy = round(cue[0]) - 6 + cab[0], round(cue[1]) - 12 + cab[1]
        if giro == "frente":                              # a 3/4: la pierna cercana (delante) a la izquierda
            (rt, pt), (rd, pd) = sorted([(P["rt"], P["pt"]), (P["rd"], P["pd"])], key=lambda q: -q[1][0])
            cad_t, cad_d = (cad[0] + 3, cad[1]), (cad[0] - 3, cad[1])
        else:
            rt, pt, rd, pd = P["rt"], P["pt"], P["rd"], P["pd"]; cad_t, cad_d = (cad[0] - 1, cad[1]), (cad[0] + 1, cad[1])
        pierna(c, cad_t, rt, pt, "pierna_t", True)
        brazo(c, ht, mt, "brazo_t", True, P.get("colgando_t", False))
        rejilla(c, HOMBRERA, round(ht[0]) - 5, round(ht[1]) - 3, "hombrera_t", OSCURO)
        if P.get("tras"): alabarda(c, P)
        T, eje = {"lado": (TORSO, 7), "frente": (TORSO_FRENTE, 8), "espalda": (TORSO_ESPALDA, 7)}[giro]     # (ya ensanchados)
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        pierna(c, cad_d, rd, pd, "pierna_d", False)
        cizalla(c, FALDON, 5, (cad[0], cad[1] - 1), (cad[0] + fal, cad[1] + 3), "faldon")
        if not P.get("tras"): alabarda(c, P)
        rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t2", OSCURO)
        brazo(c, hd, md, "brazo_d", False, P.get("colgando", False))
        rejilla(c, HOMBRERA, round(hd[0]) - 5, round(hd[1]) - 2, "hombrera_d")
        rejilla(c, MANO, round(md[0]) - 1, round(md[1]) - 1, "mano_d")                 # el puño cierra sobre el asta
        # la cabeza al final: la barba cae por encima de la hombrera y del arranque del brazo (gira con el tronco)
        cara = {"frente": CARA_GRITO if P.get("grito") else (CARA_SONRISA if P.get("sonrisa") else CARA),
                "lado": CARA_PERFIL_GRITO if P.get("grito") else CARA_PERFIL, "espalda": CARA_ESPALDA}[giro]
        rejilla(c, cara, hx, hy, "cabeza")
        cabp = {q for q, v in c.px.items() if v[1] == "cabeza"}
        x0 = min(x for x, _ in cabp); x1 = max(x for x, _ in cabp); y0 = min(y for _, y in cabp); y1 = max(y for _, y in cabp)
        pisa = [q for q in c.trazo if x0 <= q[0] <= x1 and y0 <= q[1] <= y1 and c.px.get(q, (0, ""))[1] != "cabeza"]
        if pisa: TRAS_CABEZA.append((f, len(pisa)))
        c.boca = (hx + 6, hy + 10)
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

    def estela(c, piv, a0, a1, r0, r1):
        """el barrido de la hoja desde el fotograma anterior, por detrás de la figura, en tres oros macizos (borde claro
        por fuera); la parte más vieja del arco se adelgaza hasta el borde"""
        n = int(abs(a1 - a0) * r1 * 1.5) + 2
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n; t = i / n
            dentro = r1 - (1 if t < 0.3 else (3 if t < 0.6 else (r1 - r0)))
            for k in range(max(r0, dentro), r1 + 1):
                col = ORO[0] if k >= r1 - 1 else (ORO[1] if k >= r1 - 3 else ORO[2])
                c.tras.append((round(piv[0] + math.cos(a) * k), round(piv[1] + math.sin(a) * k), col, 255))

    def escudos(c, cx, alfa, fase, alto=0):
        """los escudos de la legión: dos escudos rectangulares con su umbo, de luz de oro, a los lados (donde estarían los
        suyos), que suben del suelo"""
        for dx in (-19, 17):
            x0, y0 = cx + dx, SU - 13 - alto + (fase % 2)
            for j in range(12):
                for i in range(7):
                    borde = i in (0, 6) or j in (0, 11)
                    umbo = (i, j) in ((3, 5), (3, 6), (2, 5), (4, 5), (2, 6), (4, 6))
                    EF.fx(c, x0 + i, y0 + j, ORO[0] if borde or umbo else ORO[2], alfa if borde or umbo else alfa // 3)

    def efectos(c, P, f):
        md, cad, fase = P["md"], P["cad"], P.get("fase", 0)
        # el hachazo de la referencia: la estela pasa por arriba en el inicio del tajo y es una gran media luna en el
        # impacto, con el estallido de oro y el polvo donde la hoja da en el suelo; en la inercia se apaga y quedan chispas
        if f == "a0":
            for k in range(6): EF.fx(c, P["pt"][0] - 4 + k * 2, SU - 1 - (k % 2), POLVO[k % 3], 200)            # el polvo al agacharse
            for k in range(5): EF.fx(c, P["pd"][0] - 2 + k * 2, SU - 1 - (k % 2), POLVO[k % 3], 200)
        if f == "a1": estela(c, md, -1.7, P["ha"], P["adel"] - 2, P["adel"] + 7)
        if f == "a2":
            estela(c, md, -1.3, P["ha"], P["adel"] - 6, P["adel"] + 8)
            x, y = c.cabeza_alabarda
            EF.impacto(c, x + 1, y + 2, 8, cols=ORO); EF.ondas(c, (x + 2, SU - 2), (6, 11), 0.35, cols=ORO)
            EF.chispas(c, (x + 2, y), 12, 10, semilla=4, cols=ORO)
            for k in range(9): EF.fx(c, x - 10 + k * 2.5, SU - 1 - (k % 2), POLVO[k % 3], 230)
        if f == "a3":
            estela(c, md, 0.2, P["ha"], P["adel"] + 2, P["adel"] + 6)
            x, y = c.cabeza_alabarda
            EF.chispas(c, (x, y - 2), 7, 8, semilla=6, cols=ORO); EF.humo(c, (x - 4, SU - 4), 3.5, semilla=3, cols=POLVO, fuerza=160)
            for k in range(7): EF.fx(c, x - 14 + k * 2, SU - 1 - (k % 2), POLVO[k % 3], 200)
        if f == "a4":
            for k in range(5): EF.fx(c, P["pt"][0] - 2 + k * 2, SU - 1, POLVO[k % 3], 170)
        if f == "i6": EF.humo(c, (P["mt"][0], SU - 2), 1.8, semilla=2, cols=POLVO, fuerza=150)       # el golpecito en el suelo
        # ¡Formad!
        if f == "h1a":
            x = P["mt"][0]; EF.impacto(c, x, SU - 2, 5, cols=POLVO); TH.aro(c, x, SU - 1, 8, 2.5, cols=POLVO, alfa=220)
        def anillo(r, roto=0.0):
            n = int(r * 5)
            for i in range(n):
                if roto and (i * 7) % 10 < roto * 10: continue          # se deshace a trozos
                a = i / n * math.tau; x, y = cad[0] + math.cos(a) * r, SU - 1 + math.sin(a) * r * 0.22
                EF.fx(c, x, y, ORO[1], 255); EF.fx(c, x, y - 1, ORO[0], 200)
        def chispas_lados(alto, n):
            for k in range(n):                                          # donde estarían los suyos, chispas de oro que suben
                for dx in (-18, 18):
                    EF.fx(c, cad[0] + dx + (k % 3) - 1, SU - 2 - alto - k * 3, ORO[k % 2], 240 - k * 25)
        if f == "h1b": EF.brillo(c, c.punta, 4, ORO[1], 160); anillo(9)
        if f == "h1c": anillo(17); chispas_lados(0, 4); EF.brillo(c, c.punta, 5, ORO[1], 140)
        if f == "h1d": anillo(24, 0.45); chispas_lados(5, 5)
        if f == "h1e": anillo(27, 0.8); chispas_lados(11, 3)
        # ¡Recibid la carga!
        if f == "h2b":
            for k in range(5): EF.velocidad(c, (74 - k * 2, SU - 6 - k * 4), math.pi, 7, 1, col=POLVO[1])
            EF.humo(c, (72, SU - 6), 5, semilla=5, cols=POLVO, fuerza=170)
        if f == "h2c":
            x, y = c.punta; EF.impacto(c, x + 1, y, 6, cols=ORO); EF.ondas(c, (x + 2, y), (5, 9), 0.6, cols=ORO)
            EF.humo(c, (x + 6, SU - 6), 5, semilla=6, cols=POLVO, fuerza=200)
            for k in range(6): EF.fx(c, P["pt"][0] - 4 - k, SU - 1, POLVO[k % 3], 210)               # resbala hacia atrás
        if f == "h2d":
            x, y = c.punta; EF.velocidad(c, (x - 6, y + 1), P["ha"], 8, 2, col=ORO[1])        # el destello va con la pica
            EF.impacto(c, x + 1, y, 3, cols=ORO)

    def pose(cue, cad, rt, pt, rd, pd, mt, md, **k):
        sube = lambda q, d: None if q is None else (q[0], q[1] - d)       # el más grande: más alto y más ancho que los demás
        P = dict(cue=sube(cue, 4), cad=sube(cad, 1), rt=sube(rt, 1), pt=pt, rd=sube(rd, 1), pd=pd, mt=sube(mt, 2), md=sube(md, 2), adel=10)
        P.update(k); md = P["md"]
        if "dos" in P:                                # a dos manos: la mano de atrás agarra el asta «dos» px por detrás del pivote
            a = P["ha"]; P["mt"] = (md[0] - math.cos(a) * P["dos"], md[1] - math.sin(a) * P["dos"])
        if P.get("md") is None and P.get("arma_en") == "t":   # la mano cercana agarra el asta 16 px por debajo de la lejana
            a = P["ha"]; m = P["mt"]; P["md"] = (m[0] - math.cos(a) * 16, m[1] - math.sin(a) * 16)
        return P
    V = ((22, 49), (21, 57), (36, 49), (37, 57))                     # a 3/4, plantado y ancho: el más ancho de todos
    PL = dict(ha=-math.pi / 2, plantada=True, arma_en="t", colgando=True)   # la alabarda plantada a su lado, el puño en la cadera
    POSES = {
        "idle": pose((29, 24), (29, 39), *V, (41, 35), (25, 39), **PL, fase=0, cab=(0, -1)),
        "i2": pose((29, 25), (29, 39), *V, (41, 36), (25, 40), **PL, fase=1, fal=1, cab=(0, -1)),
        "i3": pose((29, 24), (29, 39), *V, (41, 35), (25, 39), **PL, fase=2, cab=(0, -2), sonrisa=True),
        "i4": pose((29, 23), (29, 39), *V, (41, 34), (25, 38), **PL, fase=3, cab=(0, -2), sonrisa=True),
        "i5": pose((29, 24), (29, 39), *V, (41, 35), (25, 39), **PL, fase=4, cab=(1, -1)),
        "i6": pose((29, 24), (29, 39), *V, (41, 33), (25, 39), ha=-math.pi / 2, adel=16, arma_en="t", colgando=True, fase=5, cab=(0, -1)),
        "i7": pose((29, 24), (29, 39), *V, (41, 35), (25, 39), **PL, fase=0, fal=-1, cab=(0, -1)),
        # el paso de marcha, pesado: la alabarda en alto en la mano (sin tocar el suelo), el otro brazo suelto
        "w1": pose((31, 24), (29, 39), (23, 49), (19, 57), (36, 48), (39, 57), (41, 35), (25, 41), ha=-1.45, adel=16, arma_en="t", colgando=True, fase=0, fal=1, cab=(0, -1)),
        "w1b": pose((31, 26), (29, 40), (23, 50), (20, 57), (35, 49), (37, 57), (41, 36), (25, 42), ha=-1.48, adel=16, arma_en="t", colgando=True, fase=1, fal=1, cab=(0, -1)),
        "w1c": pose((30, 23), (29, 38), (27, 47), (28, 53), (31, 48), (30, 57), (40, 34), (28, 41), ha=-1.57, adel=16, arma_en="t", colgando=True, fase=2, fal=-1, cab=(0, -1)),
        "w1d": pose((30, 22), (30, 37), (32, 46), (35, 52), (28, 48), (26, 57), (39, 33), (31, 40), ha=-1.63, adel=16, arma_en="t", colgando=True, fase=3, fal=-1, cab=(0, -1)),
        "w2": pose((30, 24), (30, 39), (36, 48), (39, 57), (23, 49), (19, 57), (39, 35), (33, 39), ha=-1.68, adel=16, arma_en="t", colgando=True, fase=4, fal=-1, cab=(0, -1)),
        "w2b": pose((30, 26), (30, 40), (35, 49), (37, 57), (23, 50), (20, 57), (39, 36), (32, 40), ha=-1.65, adel=16, arma_en="t", colgando=True, fase=5, fal=-1, cab=(0, -1)),
        "w2c": pose((30, 23), (29, 38), (31, 48), (30, 57), (27, 47), (28, 53), (40, 34), (29, 41), ha=-1.57, adel=16, arma_en="t", colgando=True, fase=0, fal=1, cab=(0, -1)),
        "w2d": pose((31, 22), (29, 37), (28, 48), (26, 57), (32, 46), (35, 52), (41, 33), (26, 41), ha=-1.5, adel=16, arma_en="t", colgando=True, fase=1, fal=1, cab=(0, -1)),
        # el hachazo, a dos manos (la de delante es el pivote, la de atrás agarra el asta 5-7 px más abajo)
        "ap": pose((30, 25), (29, 39), (24, 49), (21, 57), (35, 49), (38, 57), None, (43, 33), giro="lado", ha=-1.57, adel=16, dos=5, fase=1),
        "a1a": pose((34, 25), (31, 40), (25, 49), (21, 57), (39, 49), (44, 57), None, (52, 25.5), giro="lado", ha=-0.9, adel=16, dos=5, fase=3, grito=True),
        "a1b": pose((38, 27), (32, 41), (25, 50), (20, 57), (41, 50), (46, 57), None, (52, 38.5), giro="lado", ha=0.7, adel=16, dos=5, fase=5, fal=-1, grito=True),
        "a2b": pose((37, 29), (32, 42), (25, 51), (20, 57), (41, 51), (46, 57), None, (51.5, 40.5), giro="lado", ha=0.82, adel=16, dos=5, fase=1, fal=1),
        "a2c": pose((35, 26), (32, 40), (25, 49), (21, 57), (40, 49), (44, 57), None, (50, 33), giro="lado", ha=0.05, adel=16, dos=5, fase=2),
        # el ataque de la referencia (los valores van antes de subirlos: cuello +4, cadera +1, rodillas +1, manos +2)
        # a0 anticipación: agachado y abierto, la alabarda a dos manos por encima de la cabeza, la hoja atrás y arriba
        "a0": pose((29, 27), (29, 42), (21, 51), (17, 57), (37, 51), (41, 57), None, (24, 12), ha=-2.8, adel=16, dos=9, tras=True, fase=1),
        # a1 inicio del tajo: de lado, pasa por arriba y baja por delante; las manos al pecho
        "a1": pose((31, 28), (30, 41), (23, 50), (19, 57), (37, 50), (41, 57), None, (45.3, 37.6), giro="lado", ha=0.95, adel=16, dos=6, fase=2, grito=True),
        # a2 impacto: a fondo y muy bajo, la pierna de atrás estirada, los brazos tendidos; la hoja da en el suelo
        "a2": pose((37, 34), (32, 45), (24, 52), (14, 57), (42, 51), (45, 57), None, (53, 43), giro="lado", ha=0.5, adel=16, dos=6, fase=3, fal=-1, grito=True),
        # a3 inercia: sigue abajo, la hoja se arrastra un poco más; el cuerpo empieza a subir
        "a3": pose((36, 33), (32, 44), (24, 52), (15, 57), (41, 51), (45, 57), None, (51.5, 44), giro="lado", ha=0.62, adel=16, dos=6, fase=4, fal=1),
        # a4 recuperación: de 3/4, de pie y abierto, la alabarda cruzada en diagonal: la hoja arriba a la derecha, la mano
        # de abajo junto a la cadera
        "a4": pose((30, 25), (29, 40), (22, 49), (19, 57), (36, 49), (40, 57), (41, 35), None, ha=-0.45, adel=16, arma_en="t", fase=5, sonrisa=True),
        # a5 guardia: la alabarda plantada y el puño en la cadera (el reposo)
        "a5": pose((29, 24), (29, 39), *V, (41, 35), (25, 39), **PL, fase=0, cab=(0, -1)),
        # ¡Formad!: alza la alabarda, la clava (rodillas), alza el puño libre gritando y un anillo de oro crece; baja el puño
        "h1p": pose((29, 24), (29, 39), *V, (41, 32), (25, 39), ha=-math.pi / 2, adel=16, arma_en="t", colgando=True, fase=1, cab=(0, -1)),
        "h1a": pose((29, 26), (29, 40), (23, 50), (22, 57), (35, 50), (36, 57), (41, 37), (25, 40), **PL, fase=2),
        "h1b": pose((29, 23), (29, 39), *V, (41, 34), (15, 28), ha=-math.pi / 2, plantada=True, arma_en="t", grito=True, fase=3, cab=(0, -1)),
        "h1c": pose((29, 23), (29, 39), *V, (41, 34), (13, 27), ha=-math.pi / 2, plantada=True, arma_en="t", grito=True, fase=4, cab=(0, -1)),
        "h1d": pose((29, 24), (29, 39), *V, (41, 35), (16, 30), ha=-math.pi / 2, plantada=True, arma_en="t", fase=5, cab=(0, -1), sonrisa=True),
        "h1e": pose((29, 24), (29, 39), *V, (41, 35), (25, 39), **PL, fase=0, cab=(0, -1)),
        # ¡Recibid la carga!: se afianza en dos pasos con la alabarda en ristre (la pica adelante a la altura de un caballo),
        # llega la embestida en polvo, la para (estallido, resbala atrás), responde con una estocada y se yergue
        "h2p": pose((30, 26), (29, 40), (23, 50), (20, 57), (36, 50), (38, 57), None, (42, 33), giro="lado", ha=-0.9, adel=12, dos=7, fase=1),
        "h2a": pose((31, 28), (29, 42), (22, 51), (18, 57), (37, 51), (40, 57), None, (45, 35), giro="lado", ha=-0.45, adel=14, dos=7, fase=2),
        "h2b": pose((32, 28), (29, 42), (22, 51), (18, 57), (37, 51), (40, 57), None, (46, 35), giro="lado", ha=-0.45, adel=14, dos=7, fase=3),
        "h2c": pose((32, 29), (28, 42), (21, 51), (17, 57), (36, 51), (39, 57), None, (46, 36), giro="lado", ha=-0.45, adel=14, dos=7, fase=4),
        "h2d": pose((35, 27), (31, 41), (24, 50), (19, 57), (41, 50), (45, 57), None, (52, 33), giro="lado", ha=-0.3, adel=14, dos=7, fase=5, grito=True),
        "h2e": pose((29, 24), (29, 39), *V, (41, 35), (25, 39), **PL, fase=0, cab=(0, -1), sonrisa=True),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "reinhardt"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    # el ataque sacado píxel a píxel de la referencia del usuario (reinhardt_desde_maqueta.py) manda sobre el dibujado
    import os
    from PIL import Image
    mano = os.path.join(os.path.dirname(os.path.abspath(__file__)), "heroes_mano", "reinhardt")
    def uno(f):
        ruta = os.path.join(mano, f + ".png")
        return Image.open(ruta).convert("RGBA") if os.path.exists(ruta) else pinta(dict(POSES[f]), f)
    return {f: uno(f) for f in lista}
