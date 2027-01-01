import sys, math; sys.path.insert(0, r"C:/Users/mherr/OneDrive/Desktop/dnd/dnd_compendio/tools/fractura-retratos")
from PIL import Image
import tablero_okran as T
out = sys.argv[1] if len(sys.argv) > 1 else "hojas/okran_brutos_capas.png"
COL = {"pierna_t": (90, 60, 140), "brazo_t": (60, 90, 200), "mano_brazo_t": (120, 160, 255), "torso": (150, 150, 150), "pierna_d": (180, 120, 220),
       "taparrabos": (120, 100, 60), "cabeza": (230, 210, 90), "brazo_d": (60, 200, 120), "mano_brazo_d": (160, 255, 190), "arma": (200, 60, 40),
       "_estela": (255, 255, 255), "_polvo": (220, 200, 160), "_correa": (110, 110, 110), "_cinto": (110, 110, 110)}
FR = ["idle", "w1", "w2", "a0", "a1", "a2"]
filas = []
for g in (False, True):
    fo = T.paladin(goliath=g)
    fila = []
    for f in FR:
        R = T.REGISTRO[(g, f)]
        print(("goliath" if g else "bisonte"), f, "tronco pisa:", {k: v for k, v in R["pisa"].items()}, "manos", R["manos"])
        im = fo[f].convert("RGBA"); bg = Image.new("RGBA", im.size, (90, 110, 90, 255)); bg.alpha_composite(im)
        dbg = Image.new("RGBA", im.size, (30, 30, 30, 255)); d = dbg.load()
        for (x, y), (c, pz) in R["px"].items(): d[x, y] = COL.get(pz, (255, 0, 255)) + (255,)
        fila.append((bg.resize((352, 352), Image.NEAREST), dbg.resize((352, 352), Image.NEAREST)))
    filas.append(fila)
S = Image.new("RGBA", (6 * 360, 4 * 360), (20, 20, 20, 255))
for r, fila in enumerate(filas):
    for k, (a, b) in enumerate(fila): S.paste(a, (k * 360, r * 720)); S.paste(b, (k * 360, r * 720 + 360))
S.save(out)
