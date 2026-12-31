"""El Vigilante en el tablero, dibujado a mano (28-dic-2026), con las reglas de la memoria
feedback_heroes_tablero_animacion (3/4 de cuerpo entero, la cabeza gira con el tronco, codos medidos, el brazo que cuelga
dobla el codo hacia atrás, intermedios entre poses, efectos por fases).

Del retrato: armadura de acero gris con filos de oro y sin rostro (el yelmo cerrado de cubo con la mirilla curva y los
respiraderos), el halo de cuentas de oro sobre el yelmo, las hombreras grandes y las alas de placas de metal plegadas que le
suben por detrás de los hombros hasta por encima de la cabeza (son seis: al abrirse salen tres pares). La espada de llama,
en vigilia: clavada de punta delante de él, las dos manos en el pomo. Pesado (mucha vida): anda despacio y firme.
No tiene habilidad activa; sus dos efectos se animan como habilidades: Consagrar (clava la espada y el suelo se llena de
luz) y Égida de alas (abre las seis alas para cubrir a los suyos).

Se llama desde tablero_heroes.vigilante(): fotos(TH) recibe el módulo tablero_heroes."""
import math

YELMO = [                      # a 3/4 hacia la derecha: el lado de la luz a la derecha, la mirilla curva y los respiraderos
    "..ΔΔΔΔΔΔΔ..",
    ".ΔΓΓΓΒΑΑΒΔ.",
    "ΔΓΓΓΓΒΑΑΑΒΔ",
    "ΔΓΓΓΓΒΑΑΑΒΔ",
    "ΔΓΓΓΓΒΑΑΑΒΔ",
    "ΔΓΓΗΗΗΗΗΗΒΔ",
    "ΔΓΓΓΖΕΕΕΗΒΔ",
    "ΔΓΓΓΓΒΑΑΑΒΔ",
    "ΔΓΓΓΓΒΑΗΑΗΔ",
    "ΔΓΓΓΓΒΑΑΑΒΔ",
    ".ΔΓΓΓΒΒΒΒΔ.",
    "..ΔΔΖΕΕΖΔ..",
]
YELMO_PERFIL = [               # de lado: la mirilla solo por delante
    "..ΔΔΔΔΔΔ...",
    ".ΔΓΓΓΓΒΑΔ..",
    "ΔΓΓΓΓΓΒΑΑΔ.",
    "ΔΓΓΓΓΓΒΑΑΔ.",
    "ΔΓΓΓΓΓΒΑΑΔ.",
    "ΔΓΓΓΓΓΗΗΗΔ.",
    "ΔΓΓΓΓΓΖΕΕΔ.",
    "ΔΓΓΓΓΓΒΑΑΔ.",
    "ΔΓΓΓΓΓΒΗΑΔ.",
    "ΔΓΓΓΓΓΒΑΑΔ.",
    ".ΔΓΓΓΓΒΒΔ..",
    "..ΔΔΖΕΕΔ...",
]
YELMO_ESPALDA = [              # de espaldas: el cubo liso con la cresta
    "..ΔΔΔΔΔΔΔ..",
    ".ΔΓΓΒΒΒΓΓΔ.",
    "ΔΓΓΒΒΑΒΒΓΓΔ",
    "ΔΓΓΒΒΑΒΒΓΓΔ",
    "ΔΓΓΒΒΑΒΒΓΓΔ",
    "ΔΓΓΒΒΑΒΒΓΓΔ",
    "ΔΓΓΒΒΑΒΒΓΓΔ",
    "ΔΓΓΒΒΑΒΒΓΓΔ",
    "ΔΓΓΒΒΑΒΒΓΓΔ",
    "ΔΓΓΓΒΒΒΓΓΓΔ",
    ".ΔΓΓΓΓΓΓΓΔ.",
    "..ΔΔΖΕΕΖΔ..",
]
TORSO = [                      # de lado (columna 7): el peto con sus juntas oscuras y el cinto de oro
    "...ΔΓΒΑΑΒΔ....",
    "..ΔΓΒΑΑΑΑΒΔ...",
    ".ΔΓΒΑΑΑΑΑΑΒΔ..",
    ".ΔΓΒΑΑΑΑΑΑΒΔ..",
    ".ΔΓΒΒΑΑΑΑΒΒΔ..",
    ".ΔΓΓΒΒΑΑΒΒΓΔ..",
    "..ΔΓΒΒΒΒΒΓΔ...",
    "..ΔΓΓΒΒΒΓΓΔ...",
    "..ΖΕΕΕΕΕΕΕΖ...",
    "..ΔΓΒΒΒΒΒΓΔ...",
    "..ΔΓΒΒΒΒΒΓΔ...",
    "...ΔΓΒΒΒΓΔ....",
]
TORSO_FRENTE = [               # el pecho hacia nosotros (columna 8): ancho de hombros, la arista de oro por el centro
    "....ΔΓΒΑΕΑΒΓΔ...",
    "...ΔΓΒΑΑΕΑΑΒΓΔ..",
    "..ΔΓΒΑΑΑΕΑΑΑΒΓΔ.",
    ".ΔΓΒΑΑΑΑΕΑΑΑΒΓΔ.",
    ".ΔΓΒΒΑΑΑΕΑΑΒΒΓΔ.",
    ".ΔΓΓΒΒΑΑΕΑΒΒΓΓΔ.",
    "..ΔΓΒΒΒΑΕΒΒΒΓΔ..",
    "..ΔΓΓΒΒΒΕΒΒΓΓΔ..",
    "..ΖΕΕΕΕΕΕΕΕΕΕΖ..",
    "..ΔΓΒΒΒΖΒΒΒΓΔ...",
    "..ΔΓΒΒΒΒΒΒΒΓΔ...",
    "...ΔΓΒΒΒΒΒΓΔ....",
]
TORSO_ESPALDA = [              # de espaldas (columna 7): el espaldar con la espina
    "...ΔΓΓΓΓΓΔ....",
    "..ΔΓΒΒΓΒΒΓΔ...",
    ".ΔΓΒΒΒΓΒΒΒΓΔ..",
    ".ΔΓΒΒΑΓΑΒΒΓΔ..",
    ".ΔΓΒΒΑΓΑΒΒΓΔ..",
    ".ΔΓΓΒΒΓΒΒΓΓΔ..",
    "..ΔΓΒΒΓΒΒΓΔ...",
    "..ΔΓΓΒΓΒΓΓΔ...",
    "..ΖΕΕΕΕΕΕΕΖ...",
    "..ΔΓΒΒΒΒΒΓΔ...",
    "..ΔΓΒΒΒΒΒΓΔ...",
    "...ΔΓΒΒΒΓΔ....",
]
FALDON = ["ΔΓΒΒΑΑΒΒΓΔ", "ΔΓΒΒΑΑΒΒΓΔ", "ΔΓΒΒ..ΒΒΓΔ", "ΖΕΕΖ..ΖΕΕΖ"]           # las escarcelas
HOMBRERA = ["..ΔΔΔΔ..", ".ΔΒΑΑΑΔ.", "ΔΒΑΑΑΑΑΔ", "ΔΓΒΑΑΑΒΔ", "ΖΕΕΕΕΕΕΖ", ".ΔΓΓΓΓΔ."]
MUSLO = ["ΔΓΒΑΔ", "ΔΓΒΑΔ", "ΔΓΒΑΔ", "ΔΓΒΒΔ", "ΔΓΒΒΔ"]
GREBA = ["ΔΓΒΑΔ", "ΔΓΒΑΔ", "ΔΓΒΑΔ", "ΔΓΒΑΔ", ".ΔΓΒΔ", ".ΔΓΒΔ"]
RODILLA = [".ΔΕΔ.", "ΔΑΑΕΔ", ".ΔΒΔ."]
PIE = ["ΔΓΒΑΑΔ..", "ΔΓΒΑΑΑΒΔ", "ΔΔΔΔΔΔΔΔ"]
MANO = ["ΓΒΑ", "ΓΒΒ", "ΔΓΓ"]
OSCURO = {"Α": "Β", "Β": "Γ", "Γ": "Δ", "Ε": "Ζ"}

# las alas: tres por lado (seis). Cada una es un brazo de metal (el borde de ataque) del que cuelgan las plumas de placa con
# la punta de oro. Plegadas, el brazo sube recto por detrás del hombro y las plumas caen pegadas a él: la columna con las
# bandas de oro del retrato. Abiertas, el brazo se va hacia fuera y las plumas se abren hacia abajo.
# (ángulo del brazo plegada, abierta, largo plegada, abierta, nº de plumas, largo de pluma plegada, abierta)
ALAS_CERCA = [(-98, -140, 23, 20, 5, 10, 15), (-100, -178, 0, 15, 4, 4, 11), (-104, -212, 0, 11, 3, 3, 8)]
ALAS_LEJOS = [(-84, -40, 20, 19, 5, 8, 14), (-80, -2, 0, 14, 4, 4, 10), (-76, 32, 0, 10, 3, 3, 7)]

SECUENCIAS = {
    # en vigilia: la espada clavada de punta delante, las dos manos en el pomo; respira, el halo gira y las alas laten
    "reposo": [("idle", 280), ("i2", 240), ("i3", 280), ("i4", 240), ("i5", 280), ("i6", 240)],
    # paso pesado de cuatro tiempos por pie (apoyo, carga, paso, impulso), la espada baja delante en una mano
    "paso": [("w1", 150), ("w1b", 120), ("w1c", 130), ("w1d", 120), ("w2", 150), ("w2b", 120), ("w2c", 130), ("w2d", 120)],
    "ataque": [("idle", 160), ("ap", 150), ("a0", 220), ("a1a", 70), ("a1", 70), ("a1b", 90), ("a2", 180), ("a2b", 110), ("a3", 140), ("a4", 140)],
    "consagrar": [("idle", 160), ("h1p", 160), ("h1a", 200), ("h1b", 200), ("h1q", 70), ("h1c", 220), ("h1d", 280), ("h1e", 220)],
    "egida": [("idle", 160), ("h2p", 160), ("h2a", 120), ("h2q", 90), ("h2b", 220), ("h2c", 320), ("h2d", 150), ("h2e", 150), ("h2f", 160)],
}
EXTRA = ["i2", "i3", "i4", "i5", "i6", "w1b", "w1c", "w1d", "w2b", "w2c", "w2d", "ap", "a1a", "a1b", "a2b", "a3", "a4",
         "h1p", "h1q", "h1d", "h1e", "h2p", "h2q", "h2d", "h2e", "h2f"]

BRAZO = 8.5
# de lado los dos hombros casi se tapan (perfil), para que el brazo de atrás llegue con los dos tendidos
HOMBROS = {"lado": (2, 1), "espalda": (4, -3), "frente": (-2, 5)}
GIRO_BASE = "frente"
LARGO = 21
TRAS_CABEZA = []
def fotos(TH, extra=False, solo=None):
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({                                   # letras propias: la paleta es compartida con los demás héroes
        "Α": (212, 212, 206), "Β": (158, 158, 156), "Γ": (106, 106, 108), "Δ": (62, 62, 68),   # el acero
        "Ε": (218, 176, 92), "Ζ": (150, 112, 54), "Η": (28, 26, 30),                           # el oro y la mirilla
        "Κ": (168, 166, 160), "Λ": (118, 116, 114), "Μ": (78, 76, 78),                          # las placas de las alas
    })
    SANTA = ((255, 246, 210), (255, 214, 110), (226, 146, 50))          # la llama santa de la espada
    LUZ = ((255, 250, 228), (250, 226, 150), (214, 176, 92))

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
        cl, cm, cs = ("Β", "Γ", "Δ") if oscura else ("Α", "Β", "Γ")
        # el codo abajo; el brazo que cuelga al andar lo dobla siempre hacia atrás (mira a la derecha), nunca hacia delante
        codo = TH._ik(hombro, mano, BRAZO, BRAZO, (lambda x, y: -x) if atras else (lambda x, y: y))[0]
        lc = math.hypot(codo[0] - hombro[0], codo[1] - hombro[1]) or 1; k = min(1, 3 / lc)
        h2 = (hombro[0] + (codo[0] - hombro[0]) * k, hombro[1] + (codo[1] - hombro[1]) * k)   # desde debajo de la hombrera
        for (p, q, w) in ((h2, codo, 6.6), (codo, mano, 6)):                # el contorno oscuro: el brazo se despega del peto
            TH.miembro(c, p, q, w, "Δ", "Δ", pieza, "Δ")
        TH.miembro(c, hombro, codo, 5, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 4.5, cm, cs, pieza, cl)
        rejilla(c, [".Ε.", "ΕΑΕ", ".Ε."], round(codo[0]) - 1, round(codo[1]) - 1, pieza, OSCURO if oscura else None)   # la codera

    def ala(c, raiz, alas, t, pieza, lado, oscura, lag=0):
        """las tres alas de un lado (lado = -1 la cercana, a la izquierda; +1 la lejana): primero las de abajo"""
        cl, cm, cs = ("Λ", "Μ", "Δ") if oscura else ("Κ", "Λ", "Μ")
        oro = "Ζ" if oscura else "Ε"
        for (a0, a1, l0, l1, n, p0, p1) in reversed(alas):
            A = math.radians(a0 + (a1 - a0) * t + lag); La = l0 + (l1 - l0) * t
            if La < 3: continue
            off = math.radians((152 - 77 * min(1, t)) * lado)            # plegada las plumas caen; abierta se abren abajo
            lp = p0 + (p1 - p0) * t
            for i in range(n - 1, -1, -1):                               # de la pluma de la punta a la de la raíz
                u = 0.35 + 0.65 * i / max(1, n - 1)
                base = (raiz[0] + math.cos(A) * La * u, raiz[1] + math.sin(A) * La * u)
                F = A + off + math.radians(6 * (n - 1 - i) * -lado * min(1, t))
                L = lp * (0.6 + 0.4 * u)
                fin = (base[0] + math.cos(F) * L, base[1] + math.sin(F) * L)
                TH.miembro(c, base, fin, 2.8, cm, cs, pieza, cl)
                for k in (0, 1): c.pon(fin[0] - math.cos(F) * k, fin[1] - math.sin(F) * k, oro, pieza)
            fin = (raiz[0] + math.cos(A) * La, raiz[1] + math.sin(A) * La)
            TH.miembro(c, raiz, fin, 2.6, cl, cm, pieza, cl)                # el brazo del ala, con su filo de oro
            c.pon(fin[0], fin[1], oro, pieza)

    def pivote(P):
        """el puño que sujeta la guarda: la espada gira siempre alrededor de él (a dos manos, el de delante)"""
        return P["md"] if P.get("dos", 0) > 0 else P["mt"]

    def espada(c, P, fase):
        a = P["sa"]; m = pivote(P)
        TH.mandoble(c, m, a, LARGO, "espada")
        fuerza = P.get("llama", 1)
        if fuerza:                                    # la llama santa lame la hoja: lenguas que suben
            ux, uy = math.cos(a), math.sin(a)
            for k in range(5, LARGO, 2):
                x, y = m[0] + ux * k, m[1] + uy * k
                alto = 1 + ((k + fase) % 3 == 0) + (fuerza > 1)
                for h in range(alto + 1):
                    EF.fx(c, x + ((k + fase) % 2) * 0.5, y - 1 - h, SANTA[min(2, h)], 230 - h * 50 if fuerza > 1 else 170 - h * 50)
            if fuerza > 1: EF.brillo(c, (m[0] + ux * LARGO * 0.6, m[1] + uy * LARGO * 0.6), 3 + fuerza, SANTA[1], 90)

    def halo(c, hx, hy, fase, brillo=0):
        cx, cy = hx + 5.5, hy - 5
        for i in range(12):
            a = i / 12 * math.tau + fase * 0.26
            x, y = cx + math.cos(a) * 5.2, cy + math.sin(a) * 1.6
            c.pon(x, y, "Ε" if (i + fase) % 2 else "Ζ", "halo")
        if brillo:
            for i in range(12):
                a = i / 12 * math.tau; EF.fx(c, cx + math.cos(a) * 6.2, cy + math.sin(a) * 2.3, LUZ[1], 60 + 50 * brillo)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (255, 226, 150), TH.EQ); c.fuerte = ("brazo", "mano", "espada"); c.tras = []
        c.trazo = []
        pon0 = c.pon
        def pon(x, y, col, pieza, _p=pon0):
            if pieza in ("brazo_d", "mano_d", "espada", "mano_t2"): c.trazo.append((int(round(x)), int(round(y))))
            _p(x, y, col, pieza)
        c.pon = pon
        cue, cad = P["cue"], P["cad"]; giro = P.get("giro", "frente"); fase = P.get("fase", 0)
        dd, dt = HOMBROS[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        md, mt = P["md"], P["mt"]
        cab = P.get("cab", (0, 0)); fal = P.get("fal", 0); abre = 0.14 + P.get("abre", 0) * 0.86; lag = P.get("lag", 0)            # en reposo, un poco abiertas: más bulto
        hx, hy = round(cue[0]) - 5 + cab[0], round(cue[1]) - 11 + cab[1]
        # las alas, detrás de todo: la lejana asoma a la derecha, la cercana sube por la espalda a la izquierda
        ala(c, (cue[0] + 4, cue[1] + 2), ALAS_LEJOS, abre, "ala_t", 1, True, -lag)
        ala(c, (cue[0] - 4, cue[1] + 3), ALAS_CERCA, abre, "ala_d", -1, bool(P.get("alas_osc")), lag)
        if giro == "frente":                              # a 3/4: la pierna cercana (delante) a la izquierda
            (rt, pt), (rd, pd) = sorted([(P["rt"], P["pt"]), (P["rd"], P["pd"])], key=lambda q: -q[1][0])
            cad_t, cad_d = (cad[0] + 3, cad[1]), (cad[0] - 3, cad[1])
        else:
            rt, pt, rd, pd = P["rt"], P["pt"], P["rd"], P["pd"]; cad_t, cad_d = (cad[0] - 1, cad[1]), (cad[0] + 1, cad[1])
        pierna(c, cad_t, rt, pt, "pierna_t", True)
        brazo(c, ht, mt, "brazo_t", True)
        rejilla(c, HOMBRERA, round(ht[0]) - 4, round(ht[1]) - 3, "hombrera_t", OSCURO)
        if P.get("tras"): espada(c, P, fase)
        T, eje = {"lado": (TORSO, 7), "frente": (TORSO_FRENTE, 8), "espalda": (TORSO_ESPALDA, 7)}[giro]
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        pierna(c, cad_d, rd, pd, "pierna_d", False)
        cizalla(c, FALDON, 5, (cad[0], cad[1] - 1), (cad[0] + fal, cad[1] + 3), "faldon")
        yelmo = {"frente": YELMO, "lado": YELMO_PERFIL, "espalda": YELMO_ESPALDA}[giro]   # la cabeza gira con el tronco
        rejilla(c, yelmo, hx, hy, "cabeza")
        hl = P.get("halo", (0, 0))
        halo(c, hx + hl[0], hy + hl[1], fase, P.get("luz", 0))
        if not P.get("tras"): espada(c, P, fase)
        rejilla(c, MANO, round(mt[0]) - 1, round(mt[1]) - 1, "mano_t2", OSCURO)
        brazo(c, hd, md, "brazo_d", False, P.get("colgando", False) or P.get("codos_atras", False))
        rejilla(c, HOMBRERA, round(hd[0]) - 4, round(hd[1]) - 2, "hombrera_d")
        rejilla(c, MANO, round(md[0]) - 1, round(md[1]) - 1, "mano_d")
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

    def estela(c, piv, a0, a1, r0, r1, alfa=255):
        """el tajo: la franja que barre la punta desde el fotograma anterior, por detrás de la figura, en tres dorados
        macizos (borde claro por fuera); la parte más vieja del arco se adelgaza hasta el borde"""
        n = int(abs(a1 - a0) * r1 * 1.5) + 2
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n; t = i / n
            dentro = r1 - (1 if t < 0.3 else (3 if t < 0.6 else (r1 - r0)))
            for k in range(max(r0, dentro), r1 + 1):
                col = SANTA[0] if k >= r1 - 1 else (SANTA[1] if k >= r1 - 3 else SANTA[2])
                c.tras.append((round(piv[0] + math.cos(a) * k), round(piv[1] + math.sin(a) * k), col, 255))

    def sello(c, cx, r, alfa, fase):
        """el suelo consagrado: un círculo de luz con su anillo interior y las marcas de la vigilia alrededor"""
        TH.aro(c, cx, SU - 1, r, r * 0.22, cols=LUZ, alfa=alfa)
        TH.aro(c, cx, SU - 1, r * 0.62, r * 0.14, cols=LUZ, alfa=int(alfa * 0.8))
        for k in range(8):
            a = k / 8 * math.tau + fase * 0.2
            x, y = cx + math.cos(a) * r * 0.82, SU - 1 + math.sin(a) * r * 0.18
            for (ex, ey) in ((0, 0), (0, -1), (-1, -1), (1, -1), (0, -2)): EF.fx(c, x + ex, y + ey, LUZ[0] if (ex, ey) == (0, -1) else LUZ[1], alfa)

    def escudos(c, cx, alfa, fase):
        """la Égida: placas de luz con forma de escudo que flotan a los lados, donde estarían los suyos"""
        for (dx, dy) in ((-22, -16), (24, -15), (-18, -2), (21, -1)):
            x, y = cx + dx, SU - 1 + dy + (fase % 2)
            for j in range(7):
                w = 3 if j < 4 else 3 - (j - 3)
                for i in range(-w, w + 1):
                    borde = abs(i) == w or j == 0 or j == 6
                    EF.fx(c, x + i, y + j, LUZ[0] if borde else LUZ[2], alfa if borde else alfa // 3)

    def efectos(c, P, f):
        mt, cad, fase = P["mt"], P["cad"], P.get("fase", 0)
        # el ataque: arranca la espada del suelo, la lleva baja hacia atrás mientras las alas se abren (aviso), un aletazo
        # lo lanza adelante y el tajo sube en un solo arco de fuego santo por delante; la llama estalla en la punta
        if f == "a0": EF.chispas(c, (mt[0] - 10, mt[1] + 8), 4, 4, semilla=2, cols=SANTA)
        piv = pivote(P)
        if f == "a1a": EF.chispas(c, (piv[0] + math.cos(P["sa"]) * LARGO, piv[1] + math.sin(P["sa"]) * LARGO), 4, 3, semilla=3, cols=SANTA)
        if f == "a1":
            estela(c, piv, math.radians(60), math.radians(-5), 12, LARGO)
            EF.velocidad(c, (cad[0] - 14, cad[1] - 6), math.pi, 8, 3, col=LUZ[1])          # el aletazo
            x, y = piv[0] + math.cos(0.17) * 15, piv[1] + math.sin(0.17) * 15
            EF.impacto(c, x + 1, y + 1, 4, cols=SANTA)                                     # el destello del contacto, solo aquí
        if f == "a1b": estela(c, piv, math.radians(-5), math.radians(-60), 12, LARGO)
        if f == "a2": estela(c, piv, math.radians(-60), math.radians(-80), 16, LARGO)
        # Consagrar: alza la espada de punta con las dos manos (el halo se enciende), la llama crece (carga), la clava de
        # golpe (anillo de luz y polvo, rodillas que acusan) y el círculo consagrado se extiende y se queda con motas
        if f == "h1a": EF.brillo(c, (mt[0], mt[1] + 8), 3, LUZ[0], 120)
        if f == "h1b":
            for k in range(6):
                a = k / 6 * math.tau + fase; EF.fx(c, mt[0] + math.cos(a) * 6, mt[1] + 10 + math.sin(a) * 4, LUZ[0], 220)
        if f == "h1q": EF.velocidad(c, (mt[0], mt[1] + 18), math.pi / 2, 6, 2, col=LUZ[0])
        if f == "h1c":
            x = mt[0]; EF.impacto(c, x, SU - 2, 6, cols=LUZ); sello(c, x - 6, 14, 240, fase)
            EF.humo(c, (x - 6, SU - 3), 4, semilla=6, fuerza=170); EF.humo(c, (x + 6, SU - 3), 3.5, semilla=7, fuerza=150)
        if f == "h1d":
            sello(c, mt[0] - 6, 24, 220, fase)
            for k, dx in enumerate((-18, -6, 8, 18)):                    # columnas de luz que suben del círculo
                for h in range(10 - k % 2 * 3):
                    EF.fx(c, mt[0] - 6 + dx, SU - 2 - h, LUZ[0] if h < 3 else LUZ[1], 220 - h * 18)
        if f == "h1e": sello(c, mt[0] - 6, 26, 140, fase); TH.motas(c, (mt[0] - 6, SU - 6), 12, 24, cols=LUZ, semilla=9, sube=8)
        # Égida de alas: se recoge (aviso), las alas se levantan, se abren de golpe con un destello en las puntas y salen
        # los escudos de luz a los lados; aguanta abierto con el halo encendido y las pliega en dos tiempos
        if f == "h2q": TH.motas(c, (cad[0], SU - 8), 8, 18, cols=LUZ, semilla=10, sube=4)
        if f in ("h2b", "h2c"):
            fuerte = f == "h2b"
            for (raiz, alas) in (((P["cue"][0] - 4, P["cue"][1] + 3), ALAS_CERCA), ((P["cue"][0] + 4, P["cue"][1] + 2), ALAS_LEJOS)):
                for (a0, a1, l0, l1, n, p0, p1) in alas:
                    a = math.radians(a1); x, y = raiz[0] + math.cos(a) * (l1 + 1), raiz[1] + math.sin(a) * (l1 + 1)
                    for (ex, ey) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                        EF.fx(c, x + ex, y + ey, LUZ[0], (240 if fuerte else 150) if (ex, ey) == (0, 0) else (150 if fuerte else 80))
            escudos(c, cad[0], 230 if fuerte else 180, fase)
            TH.aro(c, cad[0], SU - 1, 26, 5, cols=LUZ, alfa=200 if fuerte else 130)
            if fuerte: EF.ondas(c, (cad[0], cad[1] - 14), (16, 22), 0.6, cols=LUZ)
        if f == "h2d": escudos(c, cad[0], 110, fase); TH.motas(c, (cad[0], SU - 20), 10, 26, cols=LUZ, semilla=11, sube=10)

    def pose(cue, cad, rt, pt, rd, pd, mt, md, **k):
        # más alto que el resto (impone): los hombros 5 px más arriba, la cintura 2, las rodillas 1 y las manos 2
        sube = lambda q, d: None if q is None else (q[0], q[1] - d)
        P = dict(cue=sube(cue, 5), cad=sube(cad, 2), rt=sube(rt, 1), pt=pt, rd=sube(rd, 1), pd=pd, mt=sube(mt, 2), md=sube(md, 2))
        P.update(k); mt = P["mt"]
        if "dos" in P:                                # a dos manos: la mano cercana agarra el puño «dos» px más allá
            a = P["sa"]; P["md"] = (mt[0] + math.cos(a) * P["dos"], mt[1] + math.sin(a) * P["dos"])
        return P
    V = ((24, 50), (23, 57), (34, 50), (35, 57))                     # a 3/4, plantado y ancho: pesa
    VIG = dict(sa=math.pi / 2, dos=-2)                               # en vigilia: la espada de punta, las manos en el pomo
    POSES = {
        "idle": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=0),
        "i2": pose((29, 30), (29, 41), *V, (35, 41), None, **VIG, fase=1, halo=(0, 1), lag=2),
        "i3": pose((29, 30), (29, 41), *V, (35, 41), None, **VIG, fase=2, halo=(0, 1), abre=0.05, lag=3),
        "i4": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=3, abre=0.08, lag=1),
        "i5": pose((29, 28), (29, 41), *V, (35, 41), None, **VIG, fase=4, halo=(0, -1), abre=0.05, lag=-1),
        "i6": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=5, lag=-1),
        # el paso: la espada baja delante en la mano lejana, el otro brazo cuelga y se mece con el codo atrás; el cuerpo
        # baja al cargar el peso y las alas y el halo van con retraso
        "w1": pose((30, 29), (29, 41), (23, 50), (21, 57), (34, 49), (36, 57), (39, 45), (26, 45), sa=0.7, colgando=True, fase=0, fal=1, lag=-2),
        "w1b": pose((30, 30), (29, 42), (23, 51), (22, 57), (33, 50), (34, 57), (39, 46), (27, 46), sa=0.7, colgando=True, fase=1, fal=1, lag=2, halo=(0, 1)),
        "w1c": pose((30, 28), (29, 40), (27, 49), (28, 55), (31, 49), (30, 57), (38, 44), (29, 43), sa=0.75, colgando=True, fase=2, fal=-1, lag=3),
        "w1d": pose((30, 28), (30, 40), (31, 48), (33, 55), (28, 49), (27, 57), (38, 44), (30, 43), sa=0.75, colgando=True, fase=3, fal=-1, lag=1, halo=(0, -1)),
        "w2": pose((30, 29), (29, 41), (34, 49), (36, 57), (23, 50), (21, 57), (40, 45), (31, 44), sa=0.7, colgando=True, fase=4, fal=-1, lag=-2),
        "w2b": pose((30, 30), (29, 42), (33, 50), (34, 57), (23, 51), (22, 57), (40, 46), (30, 45), sa=0.7, colgando=True, fase=5, fal=-1, lag=2, halo=(0, 1)),
        "w2c": pose((30, 28), (29, 40), (31, 49), (30, 57), (27, 49), (28, 55), (39, 44), (28, 44), sa=0.75, colgando=True, fase=0, fal=1, lag=3),
        "w2d": pose((30, 28), (30, 40), (28, 49), (27, 57), (31, 48), (33, 55), (39, 44), (27, 44), sa=0.75, colgando=True, fase=1, fal=1, lag=1, halo=(0, -1)),
        # el ataque: arranca la espada (de 3/4), se agacha llevándola baja hacia atrás con las dos manos mientras las alas
        # se entreabren; el aletazo lo lanza adelante y la espada sube en un solo arco por delante: de lado, de espaldas
        # (de lado todo el tajo, con la mirilla a la vista: baja delante, horizontal, arriba y sigue), baja y vuelve
        "ap": pose((29, 30), (29, 41), *V, (37, 42), None, sa=1.7, dos=-2, fase=1, abre=0.1),
        "a0": pose((28, 31), (29, 43), (23, 51), (21, 57), (34, 51), (36, 57), (28, 44), None, sa=math.radians(150), dos=3, tras=True, codos_atras=True,
                   fase=2, abre=0.45, lag=-4),
        "a1a": pose((32, 30), (31, 42), (25, 50), (21, 57), (37, 50), (40, 57), (40.5, 41.3), None, giro="lado", sa=math.radians(60), dos=3,
                    fase=3, abre=0.7, lag=-6, llama=0, alas_osc=True),
        "a1": pose((34, 30), (32, 42), (25, 50), (20, 57), (39, 50), (42, 57), (48.8, 32.3), None, giro="lado", sa=math.radians(-5), dos=3,
                   fase=4, llama=0, abre=1.0, lag=4, fal=-1, alas_osc=True),
        "a1b": pose((35, 29), (32, 41), (25, 50), (20, 57), (39, 50), (42, 57), (50.4, 25), None, giro="lado", sa=math.radians(-60), dos=3,
                    fase=5, llama=0, abre=0.8, lag=6, fal=-1, alas_osc=True),
        "a2": pose((34, 29), (32, 41), (25, 50), (20, 57), (39, 50), (42, 57), (51, 27.5), None, giro="lado", sa=math.radians(-78), dos=3,
                   fase=0, llama=0, abre=0.6, lag=3, alas_osc=True),
        "a2b": pose((33, 29), (31, 41), (25, 50), (21, 57), (38, 50), (41, 57), (46.5, 36), None, giro="lado", sa=math.radians(25), dos=3,
                    fase=1, llama=1, abre=0.45, lag=-1),
        "a3": pose((30, 29), (30, 41), (24, 50), (22, 57), (35, 50), (37, 57), (39, 41), None, sa=math.radians(70), dos=-2, fase=1, abre=0.3, lag=-2),
        "a4": pose((29, 29), (29, 41), *V, (36, 40), None, sa=1.6, dos=-2, fase=2, abre=0.1, lag=-1),
        # Consagrar: alza la espada de punta con las dos manos (de lado, por delante de la cara), la llama crece, la clava
        # de golpe agachándose y el círculo de luz se extiende; vuelve a la vigilia sobre él
        "h1p": pose((29, 29), (29, 41), *V, (38, 41), None, sa=math.pi / 2, dos=-2, fase=1, luz=1),
        "h1a": pose((30, 28), (29, 41), *V, (41, 24), None, giro="lado", sa=math.radians(95), dos=-2, fase=2, luz=1, halo=(0, -1)),
        "h1b": pose((30, 27), (29, 41), *V, (41, 22), None, giro="lado", sa=math.radians(92), dos=-2, fase=3, llama=2, luz=2, abre=0.2, halo=(0, -1)),
        "h1q": pose((30, 30), (29, 42), (24, 51), (23, 57), (33, 51), (35, 57), (38, 38), None, giro="lado", sa=math.radians(92), dos=3, fase=4, llama=2, luz=2, abre=0.25),
        "h1c": pose((30, 32), (29, 44), (23, 52), (22, 57), (34, 52), (36, 57), (37, 42), None, giro="lado", sa=math.pi / 2, dos=3, fase=5, llama=2, luz=2, abre=0.15, lag=-3, fal=1),
        "h1d": pose((29, 30), (29, 42), *V, (35, 41), None, **VIG, fase=0, luz=1, lag=2),
        "h1e": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=1, luz=1),
        # Égida de alas: en vigilia, se recoge (la cabeza baja), las alas se levantan, se abren de golpe y aguantan con el
        # halo encendido; se pliegan en dos tiempos
        "h2p": pose((29, 30), (29, 41), *V, (35, 41), None, **VIG, fase=1, abre=0.05, lag=-3),
        "h2a": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=2, abre=0.3, lag=4, luz=1),
        "h2q": pose((29, 28), (29, 41), *V, (35, 41), None, **VIG, fase=3, abre=0.7, lag=4, luz=1, cab=(0, -1)),
        "h2b": pose((29, 28), (29, 41), *V, (35, 41), None, **VIG, fase=4, abre=1.08, lag=-2, luz=2, llama=2, cab=(0, -1)),
        "h2c": pose((29, 28), (29, 41), *V, (35, 41), None, **VIG, fase=5, abre=1.0, lag=0, luz=2, llama=2),
        "h2d": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=0, abre=0.55, lag=3, luz=1),
        "h2e": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=1, abre=0.2, lag=2),
        "h2f": pose((29, 29), (29, 41), *V, (35, 41), None, **VIG, fase=2, abre=0.0, lag=-1),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "vigilante"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    return {f: pinta(dict(POSES[f]), f) for f in lista}
