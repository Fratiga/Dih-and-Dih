"""el ángulo interior de los dos codos en cada fotograma de un héroe dibujado a mano: python codos_heroe.py ceniciento"""
import sys, math, importlib
k = sys.argv[1]; sys.argv = ["x"]
import tablero_heroes as TH
M = importlib.import_module("heroe_" + k); M.fotos(TH, solo=["idle"])
for f, P in M.ULTIMAS_POSES.items():
    cue = P["cue"]; g = P.get("giro", getattr(M, "GIRO_BASE", "lado"))
    dd, dt = getattr(M, "HOMBROS", {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)})[g]
    aviso2 = ""
    out = []
    L = getattr(M, "BRAZO", 8.0)                       # largo de cada tramo del brazo
    if "p" in P:                                       # con arma de dos empuñaduras (la Thompson de Ottavia)
        ag = getattr(M, "AGARRE", 8.5); modo = P.get("modo", "dos")
        if modo == "dos": md = (P["p"][0] + math.cos(P["ang"]) * ag, P["p"][1] + math.sin(P["ang"]) * ag); mt = P["p"]
        elif modo == "lejos": md, mt = P["md"], P["p"]
        else: md, mt = P["p"], P["mt"]
    else: md, mt = P["md"], P["mt"]
    for (h, m) in (((cue[0] + dd, cue[1] + 3), md), ((cue[0] + dt, cue[1] + 3), mt)):
        d = min(2 * L - 0.05, math.dist(h, m)); out.append(round(math.degrees(2 * math.asin(d / (2 * L)))))
    aviso = "  <-- " if min(out) < 65 or out[0] < 75 else ""
    print("%-5s delante %3d  atras %3d  %s%s" % (f, out[0], out[1], g, aviso))
