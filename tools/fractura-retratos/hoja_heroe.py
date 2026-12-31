"""la hoja completa de un héroe dibujado a mano: cada animación en su fila, con el nombre y los ms de cada fotograma,
y la revisión (cortados, efectos sobre la cabeza, choques): python hoja_heroe.py ceniciento [escala]"""
import sys, importlib
from PIL import Image, ImageDraw
k = sys.argv[1]; E = int(sys.argv[2]) if len(sys.argv) > 2 else 3; sys.argv = ["x"]
import tablero_heroes as TH, efectos as EF
M = importlib.import_module("heroe_" + k)
n = len(EF.CORTADOS); a = len(EF.CHOQUES_FX); TH.CHOQUES.clear()
fo = M.fotos(TH, extra=True)
print("cortados", len(EF.CORTADOS) - n, "fx sobre cabeza", len(EF.CHOQUES_FX) - a, "choques", TH.CHOQUES[:4])
w, h = fo["idle"].size; filas = list(M.SECUENCIAS.items()); nmax = max(len(s) for _, s in filas)
S = Image.new("RGBA", (w * E * nmax + 120, h * E * len(filas)), (70, 84, 66, 255)); d = ImageDraw.Draw(S)
for j, (nom, sec) in enumerate(filas):
    d.text((4, j * h * E + 6), nom, fill=(240, 240, 230, 255))
    for i, (f, ms) in enumerate(sec):
        S.alpha_composite(fo[f].resize((w * E, h * E), 0), (120 + i * w * E, j * h * E))
        d.text((120 + i * w * E + 4, j * h * E + h * E - 14), "%s %dms" % (f, ms), fill=(220, 220, 210, 255))
S.save(TH.HOJAS + "/heroe_%s_todo.png" % k); print(S.size)
