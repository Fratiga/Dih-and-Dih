"""Adam Kovacs en el tablero, dibujado a mano (27-dic-2026).

El usuario rechazó dos veces los héroes hechos con el esqueleto de tubos («parecen tropas normales con skins», «están
horribles»). Aquí las piezas de Adam están dibujadas píxel a píxel, a partir de su retrato: el yelmo de cubo con la
rendija, el penacho verde que sube y cae hacia atrás, el peto con la sobreveste verde azulada y la hoja de acebo, las
hombreras grandes con el filo verde, los guanteletes, las grebas con su rodillera y los escarpes, y la capa con sus
pliegues. El cuerpo de cada fotograma se arma colocando esas piezas: los muslos, las grebas, el torso y la capa se
inclinan desplazando sus filas (no se giran, para que el píxel no se ensucie); el brazo de atrás y todo lo de atrás va
en el tono oscuro de la misma pieza.

Se llama desde tablero_heroes.adam(): fotos(TH) recibe el módulo tablero_heroes (lienzo, paleta, efectos, revisor)."""
import math

YELMO = [                      # mira a la derecha; la última fila descansa sobre la gola. La banda de esmalte verde por detrás
    "...[[]];...",
    "..[ë[]]];..",
    ".[ë[[]]]];;",
    ".[[[[]]]];;",
    "%%&·[]]]]];",
    "[[[]3333333",
    "[[]]]]]]]];",
    "[ë[]]];]];;",
    "[[]];]];];·",
    ".;]]·]]]];·",
    "..;;;;;;··.",
]
PENACHO = [                    # nace en la coronilla (abajo a la derecha), sube con volumen y cae hacia atrás en mechones
    "........%%%%...",
    ".....%%ÔÔÔ%%%..",
    "...%%ÔÔ%%%%%&%.",
    "..%ÔÔ%%%&&&&&%%",
    ".%Ô%%&&&|||&&%%",
    "%Ô%%&&||...|&&.",
    "%%%&&|.........",
    "%%&&|..........",
    "%&&||..........",
    "&&|.|..........",
    "&|..|..........",
    "|..............",
]
TORSO = [                      # columna 6: el eje. Gola con la gema verde, peto con su arista, la sobreveste con ribete de oro
    "....;]]]];....",
    "...[[]%]]];;..",
    "..[[ë(%%%(;;;.",
    ".[[[[¿%:%¿];;;",
    ".[ë[[¿:::¿];;;",
    ".[[[[¿%:!¿];;;",
    ".[[[[¿%'%¿];;·",
    "..[[[¿%%%¿];;·",
    "..[[[¿%%&¿];;.",
    "..;[[¿%&&¿];..",
    "..LLLLLLLLLL..",
    "..lLLgLLLLLl..",
]
ESCARCELAS = [                 # las placas de la cintura y la punta de la sobreveste, por encima de los muslos
    "..[[¿%%&¿;;...",
    ".[[[¿%%&¿]];..",
    ".;[[¿%&&¿;];..",
    "..;;.¿&|¿.;;..",
    "......¿¿......",
]
TORSO_ESPALDA = [              # el tronco girado hacia atrás (preparación): la espalda con su arista y apenas un filo de sobreveste
    "....]]]];....",
    "...[[]]]];;..",
    "..[ë[[]]]];;.",
    ".[[[[[]]]]]%;",
    ".[ë[[;]]]]]%;",
    ".[[[[;]]]]]%;",
    ".[[[[;]]]]];·",
    "..[[[;]]]];;·",
    "..[[[;]]]];;.",
    "..;[[;]]]];..",
    "..LLLLLLLLL..",
    "..lLLLLLLLl..",
]
MANTO = [                      # la capa vista por detrás, sobre los hombros y la espalda, cuando se gira
    "...%%%%%&&&...",
    "..%%%%%&&&&|..",
    ".%%%%&%%&&&||.",
    "%%%&%%&%&&|||.",
    "%%&%%&%&&||||.",
    "%%&%%&&&&|||..",
    "%&&%%&&&|||...",
    "%&&%&&&||||...",
    "&&|&&&|||.....",
    "&|&&|||.......",
    "|||||.........",
]
YELMO_ESPALDA = [              # la cabeza girada con el tronco: de la rendija solo asoma la punta
    "...[[]];...",
    "..[ë[]]];..",
    ".[ë[[]]]];;",
    ".[[[[]]]];;",
    "%%%&·[]]]];",
    "[[[[]]]3333",
    "[[[]]]]]]];",
    "[ë[]]];]];;",
    "[[]];]];];·",
    ".;]]·]]]];·",
    "..;;;;;;··.",
]
TORSO_FRENTE = [               # el pecho hacia nosotros (golpe y remate): la sobreveste centrada, ancho de hombros
    ".....;]]]];.....",
    "....[[]%]]];....",
    "..[[ë[¿%%%¿]];;.",
    ".[[[[[¿%:%¿]]];;",
    ".[ë[[[¿:::¿]]];;",
    ".[[[[[¿%:!¿]]];;",
    ".[[[[[¿%'%¿]]];·",
    "..[[[[¿%%%¿]];;·",
    "..[[[[¿%%&¿]];;.",
    "..;[[[¿%&&¿]];..",
    "..LLLLLLgLLLLL..",
    "..lLLLLLLLLLLl..",
]
HOMBRERA = [                   # centro en la columna 4, fila 3: tres launas con el filo verde y un remache
    "...[[[]]..",
    "..[ë[[]];.",
    ".[ë[[·]]];",
    "[[[[]]]]];",
    "%%%%&&&&&|",
    "[[[[]]]];;",
    ".[[]]]];;.",
    "..;;;;··..",
]
GUANTE = [".[]·", "[ë];", "[]];", "[;;·", ".··."]
RODILLA = [".[[];.", "[ë[]];", "[[]];·", ".;;;·."]
ESCARPE = ["[[]]];..", "[[[]]]];", ";;;;;;;·"]
MUSLO = ["[[]]];", "[[]]];", "[[]]];", ";;;;;;", "[[]]];", "[[]]];", "[[]]];", "[[]]];"]
GREBA = [".[ë];", ".[ë];", ".[[];", ".[[];", ".[[];", ".[]];", ".[]];", ".[]];", ".[]];", "..]];"]
CAPA = [                       # columna 7: donde cuelga del hombro; la luz solo en el borde de atrás
    ".....&&|",
    "....%&&|",
    "....%&&||",
    "...%&&&||",
    "...%&|&||",
    "..%&&|&||",
    "..%&&|&&|",
    "..%&&|&&|",
    ".%&&&|&&|",
    ".%&&|&&&|",
    ".%&&|&&||",
    ".%&&|&&||",
    "%&&&|&&||",
    "%&&|&&&||",
    "%&&|&&|||",
    "%&&|&&|||",
    "%&|&&&|||",
    "%&|&&||||",
    "|&|&&|||.",
    "||||||||.",
    ".||.||.|.",
]
OSCURO = {"ë": "[", "[": "]", "]": ";", ";": "·", "%": "&", "&": "|", "L": "l", "g": "l"}

# las animaciones de Adam, fotograma a fotograma, con lo que dura cada uno (ms). Los nombres de siempre (idle, w1, w2, a0,
# a1, a2, h1a-h1c, h2a-h2c) son los fotogramas clave que ya usa el tablero; el resto son los intermedios
SECUENCIAS = {
    "reposo": [("idle", 380), ("i2", 300), ("i3", 420), ("i4", 300)],
    "paso": [("w1", 150), ("w1b", 130), ("w2", 150), ("w2b", 130)],
    "ataque": [("idle", 220), ("ap", 160), ("a0", 240), ("a1a", 60), ("a1", 60), ("a2", 160), ("a3", 110), ("a4", 130),
               ("r1", 80), ("r2", 70), ("r3", 90), ("r4", 160)],
    # (la espada sale del suelo y vuelve a él rotando hacia delante, con los fotogramas de la vuelta al reposo del ataque)
    "formad filas": [("idle", 200), ("r3", 70), ("r2", 70), ("r1", 70), ("h1p", 170), ("h1a", 300), ("h1b", 120), ("h1c", 180),
                     ("h1d", 110), ("h1e", 240), ("h1f", 300)],
    # saludo, bendición y orden: la saluda delante de la cara (la gema del pecho se enciende), la alza con los brazos
    # tendidos y la baja en arco hasta apuntar al enemigo con el brazo entero (el otro brazo atrás). Sin arrodillarse:
    # el usuario lo vio de más (27-dic-2026); los fotogramas de rodillas quedan definidos pero fuera de la secuencia
    "por el reino": [("idle", 200), ("r3", 70), ("r2", 70), ("r1", 80), ("h2s", 320), ("h2b", 140), ("h2c", 220), ("h2c2", 200),
                     ("h2d1", 70), ("h2d", 300), ("h2d2", 220), ("r2", 90), ("r3", 90), ("r4", 170)],
}
EXTRA = ["i2", "i3", "i4", "w1b", "w2b", "ap", "a0a", "a1a", "a3", "a4", "r1", "r2", "r3", "r4", "h1p", "h1d", "h1e", "h1f", "h2s", "h2h", "h2k", "h2u1", "h2u", "h2c2", "h2d1", "h2d", "h2d2"]

def fotos(TH, extra=False, solo=None):
    """los fotogramas de Adam; con extra=True también los intermedios de SECUENCIAS"""
    EF, SU = TH.EF, TH.SU
    TH.PAL.update({"ë": (246, 250, 252), "3": (14, 12, 18)})

    def rejilla(c, filas, x, y, pieza, mapa=None, onda=0.0):
        """onda: cuánto se desplaza la última fila (las de arriba, menos): para que el penacho ondee"""
        n = len(filas)
        for j, fila in enumerate(filas):
            dx = round(onda * j / max(1, n - 1)) if onda else 0
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x + i + dx, y + j, (mapa or {}).get(ch, ch), pieza)

    def cizalla(c, filas, col, a, b, pieza, mapa=None):
        """pone las filas de una pieza de a a b: cada fila se desplaza en x lo que toque para seguir la línea a-b (la pieza
        se inclina sin girarse) y las filas se repiten o se saltan para cubrir el largo"""
        m = max(2, int(round(b[1] - a[1])) + 1)
        for j in range(m):
            t = j / (m - 1); fila = filas[min(len(filas) - 1, int(round(t * (len(filas) - 1))))]
            x = a[0] + (b[0] - a[0]) * t - col; y = a[1] + j
            for i, ch in enumerate(fila):
                if ch != ".": c.pon(x + i, y, (mapa or {}).get(ch, ch), pieza)

    def pierna(c, cad, rod, pie, pieza, oscura):
        mp = OSCURO if oscura else None
        cl, cm, cs = ("]", ";", "·") if oscura else ("[", "]", ";")
        if abs(rod[1] - cad[1]) < 5: TH.miembro(c, cad, rod, 6, cm, cs, pieza, cl)
        else: cizalla(c, MUSLO, 3, cad, rod, pieza, mp)
        if abs(pie[1] - rod[1]) < 5: TH.miembro(c, rod, pie, 5, cm, cs, pieza, cl)
        else: cizalla(c, GREBA, 2, (rod[0], rod[1] + 1), pie, pieza, mp)
        rejilla(c, RODILLA, round(rod[0]) - 3, round(rod[1]) - 1, pieza, mp)
        rejilla(c, ESCARPE, round(pie[0]) - 2, round(pie[1]), pieza, mp)

    def brazo(c, hombro, mano, pieza, oscura):
        """el brazal: placa con luz arriba y sombra abajo, y la cubierta del codo"""
        cl, cm, cs = ("]", ";", "·") if oscura else ("[", "]", ";")
        # brazos de héroe: del hombro a la muñeca llegan a medio muslo (8 + 8), el brazo algo más grueso que el antebrazo
        codo = TH._ik(hombro, mano, 8, 8, lambda x, y: y)[0]          # el codo, siempre hacia abajo (nunca hacia arriba)
        TH.miembro(c, hombro, codo, 5, cm, cs, pieza, cl); TH.miembro(c, codo, mano, 4, cm, cs, pieza, cl)
        c.pon(codo[0], codo[1], cl, pieza); c.pon(codo[0] + 1, codo[1], cm, pieza); c.pon(codo[0], codo[1] + 1, cm, pieza)

    def pinta(P, f):
        c = TH.Lienzo(TH.W0, TH.H0, (150, 255, 230), TH.EQ); c.fuerte = ("brazo", "mano", "arma", "pierna_d", "hombrera"); c.tras = []
        cue, cad = P["cue"], P["cad"]
        giro = P.get("giro", "lado")
        # el giro del tronco mueve los hombros. La espada va del lado de la cámara: al prepararla, el hombro de delante se va
        # atrás y el pecho gira hacia nosotros (frente; el hombro de atrás asoma a la derecha); al tajar, ese hombro avanza y
        # el tronco nos da la espalda (espalda; la capa la cubre)
        # la articulación del hombro está en medio del tronco (de lado, la hombrera tapa el costado del pecho); con el hombro
        # en el borde del pecho las manos quedaban encima y el codo se aplastaba
        dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[giro]
        hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
        if P.get("viento"):                                  # tendida hacia atrás, casi horizontal, con sus pliegues y el borde roto
            x0, y0 = cue[0] - 2, cue[1] + 2
            c.poli([(x0 + 3, y0), (x0 - 6, y0 + 1), (x0 - 16, y0 + 3), (x0 - 24, y0 + 4), (x0 - 27, y0 + 7), (x0 - 23, y0 + 9), (x0 - 25, y0 + 11),
                    (x0 - 18, y0 + 12), (x0 - 10, y0 + 13), (x0 - 2, y0 + 12), (x0 + 3, y0 + 9)], "%", "capa",
                   lambda x, y: "|" if y > y0 + 10 else ("&" if (x - y) % 5 == 0 or y > y0 + 7 else "%"))
        else: cizalla(c, CAPA, 7, (cue[0] - 2, cue[1] + 2), (cue[0] - 4 - P["vuelo"], SU - 1), "capa")      # la capa llega tarde: vuelo
        estela_barrida(c, f)
        rejilla(c, HOMBRERA, ht[0] - 4, ht[1] - 3, "hombrera_t", None if giro == "frente" else OSCURO)
        pierna(c, (cad[0] - 2, cad[1]), P["rt"], P["pt"], "pierna_t", True)
        brazo(c, ht, P["mt"], "brazo_t", True)
        if P["detras"]: espada(c, P, f)
        T, eje = {"lado": (TORSO, 6), "espalda": (TORSO_ESPALDA, 6), "frente": (TORSO_FRENTE, 8)}[giro]
        cizalla(c, T, eje, cue, (cad[0], cad[1] - 1), "torso")
        if giro == "espalda": rejilla(c, MANTO, round(cue[0]) - 7, round(cue[1]), "manto")         # la capa cubre la espalda
        pierna(c, (cad[0] + 2, cad[1]), P["rd"], P["pd"], "pierna_d", False)
        rejilla(c, ESCARCELAS, round(cad[0]) - 6, round(cad[1]) - 1, "faldon", onda=P["esc"])
        def brazo_delante():
            brazo(c, hd, P["md"], "brazo_d", False)
            rejilla(c, HOMBRERA, hd[0] - 4, hd[1] - 3, "hombrera_d")
            rejilla(c, GUANTE, round(P["md"][0]) - 2, round(P["md"][1]) - 2, "mano_d")
        if P.get("bajo_cabeza"): brazo_delante()             # la espada en alto: los brazos pasan por debajo del yelmo
        hx, hy = round(cue[0]) - 4, round(cue[1]) - 11
        if not P.get("tras_yelmo"): rejilla(c, YELMO, hx, hy, "cabeza")
        # el penacho: la raíz quieta en la coronilla y la cola que se retrasa (onda hacia atrás o hacia delante)
        n = len(PENACHO)
        for j, fila in enumerate(PENACHO):
            for i, ch in enumerate(fila):
                if ch == ".": continue
                lejos = max(0.0, (11 - i) / 11) * (0.5 + j / n)              # cuanto más a la cola, más se mueve
                c.pon(hx - 9 + i + round(P["onda"] * lejos), hy - 6 + j + P["pen_y"] + round(P["cae"] * lejos), ch, "penacho")
        if P.get("tras_yelmo"):
            espada(c, P, f); rejilla(c, YELMO, hx, hy, "cabeza")     # la hoja pasa por delante del penacho y por detrás del yelmo
        elif not P["detras"] and not P.get("encima"): espada(c, P, f)
        if not P.get("bajo_cabeza"): brazo_delante()
        if P.get("encima"): espada(c, P, f)            # la hoja que viene hacia nosotros pasa por delante del brazo
        if not P["detras"] and not P.get("suelta"): rejilla(c, GUANTE, round(P["mt"][0]) - 2, round(P["mt"][1]) - 2, "mano_t_encima")
        efectos(c, P, f)
        im = c.imagen()
        # la estela va por detrás de la figura: solo donde no hay nada pintado (ni el contorno)
        from efectos import MARGEN_IZQ, MARGEN_ARR
        px = im.load(); hecho = {}
        for (x, y, col, al) in c.tras:
            X, Y = x + MARGEN_IZQ, y + MARGEN_ARR
            if not (0 <= X < im.width and 0 <= Y < im.height) or px[X, Y][3] > 0 and (X, Y) not in hecho: continue
            if al < 110: continue                                        # la estela maciza: sin transparencias ni ruido
            if al > hecho.get((X, Y), 0): hecho[(X, Y)] = al; px[X, Y] = col + (255,)
        return im

    POLVO = TH.POLVO
    ESTELA = ((236, 244, 250), (186, 208, 226), (130, 160, 190))
    def fantasma(c, mano, a, largo, alfa):
        """la estela del mandoble al pasar: la silueta de la hoja, translúcida"""
        ux, uy = math.cos(a), math.sin(a)
        for k in range(4, largo):
            EF.fx(c, mano[0] + ux * k, mano[1] + uy * k, ESTELA[0 if k > largo * 0.6 else 1], alfa)
            EF.fx(c, mano[0] + ux * k - uy, mano[1] + uy * k + ux, ESTELA[2], int(alfa * 0.7))

    def estela(c, piv, r0, r1, a0, a1, aplana=0.5, alfa=200):
        """la estela del tajo: una banda curva (de r0 a r1 del hombro, la elipse aplanada porque el tajo se ve casi de canto)
        que va de a0 (donde estaba la hoja) a a1 (donde está); más opaca cerca de la hoja"""
        pasos = int(abs(a1 - a0) * r1 * 1.3) + 2
        for i in range(pasos + 1):
            t = i / pasos; a = a0 + (a1 - a0) * t
            for r in range(r0, r1 + 1):
                col = ESTELA[0] if r > r0 + (r1 - r0) * 0.55 else ESTELA[1]
                EF.fx(c, piv[0] + math.cos(a) * r, piv[1] + math.sin(a) * r * aplana, col, int(alfa * (0.15 + 0.85 * t) * (0.6 if r < r0 + 3 else 1)))

    # de dónde viene la hoja en cada fotograma del tajo: (fotograma anterior, ángulo de partida con su vuelta) -> la estela
    # es el área que barre la hoja de verdad, así nace en la espada de antes y termina pegada a la de ahora
    BARRIDO = {"a1a": ("a0", -2.2 + 2 * math.pi, 170), "a1": ("a1a", 0.95, 190), "a2": ("a1", 0.3, 90), "a3": ("a2", 0.15, 50),
               "h2d1": ("h2c", -1.56, 140), "h2d": ("h2d1", -0.6, 170)}
    def estela_barrida(c, f):
        if f not in BARRIDO: return
        ant, a0, alfa = BARRIDO[f]; A, B = POSES[ant], POSES[f]
        h0, h1, a1 = A["md"], B["md"], B["sa"]; L0, L1 = A["largo"], B["largo"]
        n = int(abs(a1 - a0) * max(L0, L1) * 1.6 + math.dist(h0, h1) * 2) + 12   # tan denso que no quedan rayas
        for i in range(n):
            t = i / n; a = a0 + (a1 - a0) * t; L = L0 + (L1 - L0) * t
            h = (h0[0] + (h1[0] - h0[0]) * t, h0[1] + (h1[1] - h0[1]) * t)
            ux, uy = math.cos(a), math.sin(a)
            for k in range(int(L * 0.55), int(L)):                     # solo la mitad de fuera de la hoja: una estela fina
                col = ESTELA[0] if k > L * 0.78 else ESTELA[1]
                c.tras.append((round(h[0] + ux * k), round(h[1] + uy * k), col, int(alfa * (0.1 + 0.9 * t))))

    def espada(c, P, f):
        P["tip"] = TH.mandoble(c, P[P.get("espada_en", "md")], P["sa"], P["largo"], brillo=f in ("h2b", "h2c", "h2d"))

    def efectos(c, P, f):
        tip, cad, md = P["tip"], P["cad"], P["md"]
        if f == "a2": EF.impacto(c, tip[0], tip[1], 5); EF.chispas(c, (tip[0], tip[1]), 4, 3, semilla=3)   # el contacto, en la punta
        if f == "r3":                                     # la hoja baja hacia el suelo: su rastro
            for k in range(3): EF.fx(c, tip[0] - 2 - k * 2, tip[1] - 3 - k * 2, ESTELA[1], 120 - k * 30)
        if f == "r4":                                     # clavada: el golpe seco y el polvo a los dos lados de la punta
            for (dx, s_) in ((-3, 21), (3, 22)): EF.humo(c, (tip[0] + dx, SU - 1), 1.8, semilla=s_, cols=POLVO, fuerza=150)
            for (dx, dy) in ((-2, -2), (2, -2), (-4, -1), (4, -1)): EF.fx(c, tip[0] + dx, SU - 1 + dy, (196, 184, 160), 200)
        PLATA = (EF.BLANCO, (214, 228, 236), (150, 170, 186))
        PLATA_M = (EF.BLANCO, (190, 210, 224))
        # Formad filas
        if f == "h1p": EF.brillo(c, (tip[0], tip[1]), 2.5, PLATA[1], 170)
        if f == "h1a":                                    # «¡formad!»: la orden, con la espada tendida al frente
            EF.brillo(c, (tip[0], tip[1]), 2.5, PLATA[1], 200); EF.ondas(c, (P["cue"][0] + 10, P["cue"][1] - 6), (2, 4), 1.2, cols=PLATA)
        if f == "h1c": EF.brillo(c, (md[0], md[1] - 2), 3, PLATA[1], 170)
        if f == "h1d":                                    # la clava: el golpe seco, el polvo y el primer anillo
            TH.aro(c, cad[0] + 4, SU, 10, 2.5, cols=PLATA); EF.impacto(c, tip[0], tip[1] - 1, 4, cols=PLATA)
            for (dx, s_) in ((-4, 13), (4, 14)): EF.humo(c, (tip[0] + dx, SU - 1), 2.2, semilla=s_, cols=POLVO, fuerza=170)
        if f == "h1e": TH.aro(c, cad[0] + 4, SU, 18, 4, cols=PLATA); TH.motas(c, (cad[0] + 4, SU - 4), 8, 16, cols=PLATA_M, semilla=5, sube=4)
        if f == "h1f": TH.aro(c, cad[0] + 4, SU, 26, 5.5, cols=PLATA, alfa=150); TH.motas(c, (cad[0] + 4, SU - 8), 12, 22, cols=PLATA_M, semilla=6, sube=10)
        # Por el Reino
        if f == "h2s":                                    # el saludo: brilla la cruz y se enciende la gema del pecho
            EF.brillo(c, (md[0], md[1] - 3), 2, EF.ORO[0], 200); EF.brillo(c, (P["cue"][0] + 1, P["cue"][1] + 4), 2, EF.ORO[1], 200)
        if f == "h2a":                                    # el juramento de rodillas: la gema del pecho se enciende
            EF.brillo(c, (P["cue"][0] + 1, P["cue"][1] + 4), 2, EF.ORO[1], 210)
            TH.motas(c, (P["cue"][0] + 11, P["cue"][1] + 4), 5, 5, cols=EF.ORO, semilla=2, sube=4)
        if f == "h2b": EF.brillo(c, tip, 3, EF.ORO[0], 200)
        if f in ("h2c", "h2c2"):                          # la bendición: la luz se concentra en la hoja
            EF.brillo(c, tip, 5 if f == "h2c" else 6, EF.ORO[0], 255); TH.aro(c, cad[0] + 2, SU, 14 if f == "h2c" else 18, 4, cols=EF.ORO, alfa=200)
            TH.motas(c, (tip[0], tip[1] + 6), 8 if f == "h2c" else 12, 7, cols=EF.ORO, semilla=3 if f == "h2c" else 4, sube=6)
        if f == "h2d":                                    # «¡Por el Reino!»: la luz sale por la punta hacia el enemigo
            EF.haz(c, (tip[0], tip[1]), 7, 0.0, cols=EF.LUZ, grosor=1); TH.aro(c, cad[0] + 2, SU, 24, 5, cols=EF.ORO)
            TH.motas(c, (cad[0] + 2, SU - 8), 14, 20, cols=EF.ORO, semilla=4, sube=10)
        if f == "h2d2":
            EF.brillo(c, tip, 3, EF.ORO[1], 180); TH.aro(c, cad[0] + 2, SU, 28, 5.5, cols=EF.ORO, alfa=130)
            TH.motas(c, (cad[0] + 2, SU - 14), 10, 22, cols=EF.ORO, semilla=5, sube=16)

    def pose(cue, cad, rt, pt, rd, pd, mt, md, sa, **k):
        P = dict(cue=cue, cad=cad, rt=rt, pt=pt, rd=rd, pd=pd, mt=mt, md=md, sa=sa,
                 vuelo=0, onda=0, cae=0, pen_y=0, esc=0, largo=24, detras=False)
        P.update(k); return P
    # Poses heroicas: base ancha y plantada, el tronco erguido con la cabeza alta sobre los hombros (nunca el pecho por delante
    # de la cara), la espada siempre a la vista y la capa abierta al viento
    V = ((22, 48), (18, 57), (32, 48), (36, 57))                       # las piernas de vigilia, bien abiertas
    PI = math.pi / 2
    POSES = {
        # de vigilia: plantado, las dos manos en el pomo de la espada clavada; respira y la capa ondea
        "idle": pose((27, 23), (27, 38), *V, (39, 30), (39, 32), PI, largo=29, vuelo=3, onda=-1),
        "i2": pose((27, 22), (27, 38), *V, (39, 30), (39, 32), PI, largo=29, onda=0, vuelo=4),
        "i3": pose((27, 22), (27, 38), *V, (39, 30), (39, 32), PI, largo=29, onda=1, vuelo=5, cae=1),
        "i4": pose((27, 23), (27, 38), *V, (39, 30), (39, 32), PI, largo=29, onda=0, vuelo=4, cae=1),
        # en marcha: la espada en alto delante del pecho, la hoja junto al yelmo (por delante, sin cruzarlo), zancadas largas
        "w1": pose((28, 23), (27, 38), (22, 48), (19, 57), (32, 47), (35, 57), (39, 32), (40, 30), -1.45, vuelo=4, onda=-1),
        "w1b": pose((28, 22), (27, 37), (26, 47), (24, 56), (29, 47), (29, 57), (39, 31), (40, 29), -1.45, vuelo=4, onda=-2, esc=1),
        "w2": pose((28, 23), (27, 38), (31, 47), (34, 57), (23, 48), (20, 57), (39, 32), (40, 30), -1.45, vuelo=4, onda=-1),
        "w2b": pose((28, 22), (27, 37), (27, 47), (27, 57), (30, 47), (31, 56), (39, 31), (40, 29), -1.45, vuelo=4, onda=-2, esc=-1),
        # el ataque, según las maquetas del usuario (27-dic-2026): la espada al hombro (la hoja por detrás del yelmo), la
        # espada en alto por encima y detrás de la cabeza con el tronco de frente, el tajo que baja en diagonal con la estela
        # ancha a la izquierda, la extensión con la estela plana a ras de suelo, la zancada muy baja con la capa tendida al
        # viento y el destello, el frenado y la guardia
        "ap": pose((28, 23), (27, 38), (22, 48), (19, 57), (32, 47), (35, 57), (36, 24), (37, 22), -2.3, tras_yelmo=True, vuelo=3, onda=0),
        "a0a": pose((27, 24), (27, 38), (21, 48), (17, 57), (32, 48), (35, 57), (24, 20), (25, 18), -2.25, detras=True, vuelo=2, onda=1, giro="frente", bajo_cabeza=True),
        "a0": pose((26, 24), (26, 38), (20, 48), (16, 57), (31, 48), (35, 57), (19, 18), (20, 16), -2.2, detras=True, vuelo=2, onda=2, giro="frente", bajo_cabeza=True),
        "a1a": pose((29, 24), (28, 39), (20, 48), (15, 57), (35, 47), (38, 57), (32, 37), (33, 36), 0.95, largo=22, vuelo=3, onda=1, giro="frente", encima=True),
        "a1": pose((32, 26), (30, 40), (21, 49), (13, 57), (39, 47), (42, 57), (49, 34), (50, 33), 0.3, vuelo=6, onda=-2, esc=1, giro="espalda"),
        "a2": pose((36, 30), (32, 44), (21, 51), (10, 57), (40, 49), (45, 57), (53, 38), (54, 37), 0.15, vuelo=0, onda=-4, pen_y=1, esc=1, giro="espalda", viento=True, largo=20),
        "a3": pose((33, 27), (31, 42), (21, 50), (12, 57), (39, 48), (43, 57), (50, 36), (51, 35), 0.42, vuelo=8, onda=-3, cae=1, pen_y=1, esc=-1, giro="espalda"),
        "a4": pose((29, 23), (28, 38), (21, 48), (18, 57), (34, 47), (37, 57), (40, 33), (41, 31), -1.45, vuelo=5, onda=-1, cae=1),
        # la vuelta al reposo tras el ataque: la hoja no se voltea de golpe, rota hacia delante (cae al frente, pasa en
        # horizontal, apunta abajo con las manos algo alzadas) y se clava en el suelo con un golpe seco
        "r1": pose((28, 23), (28, 38), (21, 48), (18, 57), (33, 47), (36, 57), (40, 31), (41, 30), -0.65, vuelo=4, onda=-1),
        "r2": pose((28, 23), (27, 38), (22, 48), (18, 57), (33, 47), (36, 57), (40, 30), (41, 29), 0.35, vuelo=3, onda=0),
        "r3": pose((27, 22), (27, 37), *V, (39, 27), (39, 26), 1.3, largo=28, vuelo=3, onda=1),
        "r4": pose((27, 23), (27, 38), *V, (38, 28), (38, 30), PI, largo=29, vuelo=3, onda=0, cae=1),
        # Formad filas: arranca la espada y la alza delante; se vuelve de frente, la sostiene clavada con una mano y con la
        # otra abierta llama a los suyos («¡formad!»); señala al frente; la coge a dos manos y la alza; la clava de golpe
        # (el anillo de plata sale del suelo), se yergue y el anillo crece
        "h1p": pose((27, 22), (27, 37), *V, (40, 18), (41, 16), -1.5, largo=21, onda=1, vuelo=3),
        "h1a": pose((28, 22), (28, 37), (21, 48), (17, 57), (34, 47), (37, 57), (26, 36), (45, 26), -0.55, largo=24, onda=-2, vuelo=5, suelta=True),
        "h1b": pose((27, 22), (27, 37), *V, (38, 33), (40, 32), 1.0, largo=24, onda=0, vuelo=4),
        "h1c": pose((27, 21), (27, 37), *V, (43, 18), (43, 20), PI, largo=22, onda=1, vuelo=3),
        "h1d": pose((28, 26), (28, 41), (21, 50), (17, 57), (34, 50), (37, 57), (39, 37), (39, 39), PI, largo=22, onda=-1, cae=2, pen_y=1, vuelo=5, esc=1),
        "h1e": pose((28, 24), (28, 39), (22, 49), (18, 57), (33, 49), (36, 57), (38, 33), (38, 35), PI, largo=24, cae=1, vuelo=5),
        "h1f": pose((27, 22), (27, 38), *V, (38, 28), (38, 30), PI, largo=29, onda=1, vuelo=4),
        # Por el Reino: presenta la espada en horizontal; hinca la rodilla y jura con las manos en el pomo; se alza y la
        # levanta con los brazos tendidos; la hoja estalla en luz; carga señalando al frente (la luz baja a los suyos)
        "h2p": pose((27, 22), (27, 37), *V, (37, 30), (43, 29), 0.0, largo=24, onda=0, vuelo=3),
        # 1. el saludo: la espada vertical delante de la cara, la cruz a la altura del mentón
        "h2s": pose((27, 22), (27, 37), *V, (39, 25), (39, 23), -1.57, largo=22, onda=1, vuelo=3),
        # 2. la baja por delante hasta horizontal mientras empieza a arrodillarse; 3. la clava punta abajo, de rodillas
        "h2h": pose((28, 25), (27, 40), (21, 50), (17, 57), (33, 47), (35, 57), (39, 32), (41, 31), 0.0, largo=22, onda=1, cae=1, vuelo=2),
        "h2k": pose((28, 28), (27, 42), (20, 53), (15, 57), (34, 46), (35, 57), (38, 36), (39, 35), 1.0, largo=20, onda=1, cae=1, vuelo=2),
        "h2a": pose((28, 31), (27, 44), (20, 56), (13, 57), (34, 45), (35, 57), (37, 39), (38, 41), PI, largo=18, onda=1, cae=1, vuelo=2),
        # 4. se levanta sacándola y la sube girándola hacia delante (punta abajo, horizontal, arriba)
        "h2u1": pose((28, 28), (27, 42), (20, 53), (15, 57), (34, 46), (35, 57), (39, 35), (40, 34), 0.9, largo=21, onda=2, cae=1, vuelo=1),
        "h2u": pose((28, 25), (27, 40), (21, 50), (17, 57), (33, 47), (35, 57), (40, 30), (42, 29), 0.0, largo=22, onda=2, cae=2, vuelo=1),
        "h2b": pose((27, 22), (27, 37), *V, (40, 21), (41, 20), -1.3, largo=21, onda=1, cae=2, vuelo=2),
        # 5. la bendición: los brazos tendidos del todo, la espada en lo alto (y la luz que pulsa)
        "h2c": pose((27, 21), (27, 37), *V, (43, 18), (44, 17), -1.56, largo=19, onda=-1, cae=1, vuelo=4),
        "h2c2": pose((27, 21), (27, 37), *V, (44, 18), (45, 17), -1.57, largo=18, onda=-2, cae=1, vuelo=5),
        # 6. la baja en arco y apunta al enemigo con el brazo entero a la altura del hombro, la hoja alineada con el brazo;
        # el otro brazo se suelta y se va atrás; el pie de delante avanza, la capa y el penacho se quedan atrás
        "h2d1": pose((29, 22), (28, 37), (21, 48), (16, 57), (35, 47), (39, 57), (22, 34), (46, 20), -0.6, largo=22, onda=1, vuelo=4, suelta=True),
        "h2d": pose((31, 23), (29, 38), (21, 48), (15, 57), (38, 46), (42, 57), (21, 34), (51, 27), 0.0, largo=20, onda=-3, cae=-1, vuelo=7, giro="espalda", suelta=True),
        "h2d2": pose((31, 23), (29, 38), (21, 48), (15, 57), (38, 46), (42, 57), (22, 35), (51, 28), 0.04, largo=20, onda=-1, vuelo=5, giro="espalda", suelta=True),
    }
    global ULTIMAS_POSES; ULTIMAS_POSES = POSES
    TH._AHORA[0] = "adam"
    lista = solo or (list(TH.TODOS) + (EXTRA if extra else []))
    # los fotogramas sacados píxel a píxel de las maquetas del usuario (adam_desde_maqueta.py) mandan sobre los dibujados
    import os
    from PIL import Image
    mano = os.path.join(os.path.dirname(os.path.abspath(__file__)), "heroes_mano", "adam")
    def uno(f):
        ruta = os.path.join(mano, f + ".png")
        return Image.open(ruta).convert("RGBA") if os.path.exists(ruta) else pinta(dict(POSES[f]), f)
    return {f: uno(f) for f in lista}
