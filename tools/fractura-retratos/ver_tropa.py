"""Amplía los fotogramas de una tropa sobre fondo magenta para revisar píxel a píxel.
Uso: python ver_tropa.py <modulo> <clave> [salida.png] [aumento]"""
import sys, importlib
from PIL import Image
mod, clave = sys.argv[1], sys.argv[2]
sal = sys.argv[3] if len(sys.argv) > 3 else "ver_tropa.png"; E = int(sys.argv[4]) if len(sys.argv) > 4 else 6
m = importlib.import_module(mod)
tropas = m.TROPAS if hasattr(m, "TROPAS") else [t for l in m.FACCIONES.values() for t in l]
fo = [f for k, _, f in tropas if k == clave][0]()
ims = list(fo.values()); w, h = ims[0].size
S = Image.new("RGBA", ((w + 2) * len(ims) * E, h * E), (255, 0, 255, 255))
for i, im in enumerate(ims): S.alpha_composite(im.resize((w * E, h * E), Image.NEAREST), ((w + 2) * i * E, 0))
S.save(sal); print(sal, S.size)
