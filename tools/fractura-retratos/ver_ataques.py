"""amplía solo los fotogramas idle y de ataque de varias tropas de un generador, sobre magenta:
python ver_ataques.py tablero_nikaalia salida.png [claves...] [escala]"""
import sys, importlib
from PIL import Image
mod, sal = sys.argv[1], sys.argv[2]; resto = sys.argv[3:]
E = int(resto[-1]) if resto and resto[-1].isdigit() else 5
claves = [r for r in resto if not r.isdigit()]
sys.argv = ["x"]; T = importlib.import_module(mod)
FOT = ("idle", "a0", "a1", "a2")
filas = []
for k, nom, f in T.TROPAS:
    if claves and k not in claves: continue
    if hasattr(T, "_AHORA"): T._AHORA[0] = k
    fo = f(); ims = [fo[x] for x in FOT]; w, h = ims[0].size
    fila = Image.new("RGBA", ((w + 4) * len(FOT) * E, h * E), (255, 0, 255, 255))
    for i, im in enumerate(ims): fila.alpha_composite(im.resize((w * E, h * E), Image.NEAREST), ((w + 4) * i * E, 0))
    filas.append(fila)
S = Image.new("RGBA", (max(r.width for r in filas), sum(r.height for r in filas)), (255, 0, 255, 255)); y = 0
for r in filas: S.alpha_composite(r, (0, y)); y += r.height
S.save(sal); print(S.size)
