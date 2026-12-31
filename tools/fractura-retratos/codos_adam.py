"""el ángulo interior del codo (los dos brazos) en cada fotograma de Adam: 180 = recto, 90 = en escuadra"""
import sys, math; sys.argv = ["x"]
import tablero_heroes as TH, heroe_adam as M
M.fotos(TH, solo=["idle"])
for f, P in M.ULTIMAS_POSES.items():
    cue = P["cue"]; g = P.get("giro", "lado")
    dd, dt = {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)}[g]
    out = []
    for (h, m) in (((cue[0] + dd, cue[1] + 3), P["md"]), ((cue[0] + dt, cue[1] + 3), P["mt"])):
        d = min(15.95, math.dist(h, m)); out.append(round(math.degrees(2 * math.asin(d / 16))))
    print("%-5s delante %3d  atras %3d  %s" % (f, out[0], out[1], g))
