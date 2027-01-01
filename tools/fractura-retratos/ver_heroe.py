"""amplía todos los fotogramas de un héroe sobre magenta: python ver_heroe.py clave salida [escala]"""
import sys
from PIL import Image
k, sal = sys.argv[1], sys.argv[2]; E = int(sys.argv[3]) if len(sys.argv) > 3 else 4
sys.argv = ["x"]; import tablero_heroes as TH
fo = dict((kk, f) for kk, _, f in TH.TROPAS)[k]()
ims = [fo[f] for f in TH.TODOS]; w, h = ims[0].size; n = 6
S = Image.new("RGBA", (w * E * n, h * E * 2), (255, 0, 255, 255))
for i, im in enumerate(ims): S.alpha_composite(im.resize((w * E, h * E), 0), ((i % n) * w * E, (i // n) * h * E))
S.save(sal); print(S.size, "choques:", TH.CHOQUES[:6])
