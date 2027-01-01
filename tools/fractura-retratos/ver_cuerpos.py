"""amplía mucho un fotograma de varias tropas, para juzgar la postura: python ver_cuerpos.py mod salida foto clave:mod ..."""
import sys, importlib
from PIL import Image
sal, foto = sys.argv[1], sys.argv[2]; pares = sys.argv[3:]
sys.argv = ["x"]; E = 9; ims = []
for par in pares:
    mod, k = par.split(":"); T = importlib.import_module(mod)
    f = dict((kk, ff) for kk, _, ff in T.TROPAS)[k]
    if hasattr(T, "_AHORA"): T._AHORA[0] = k
    im = f()[foto]; ims.append(im.crop(im.getbbox()))
H = max(i.height for i in ims) * E
S = Image.new("RGBA", (sum(i.width * E + 40 for i in ims), H), (255, 0, 255, 255)); x = 0
for im in ims: S.alpha_composite(im.resize((im.width * E, im.height * E), 0), (x, H - im.height * E)); x += im.width * E + 40
S.save(sal); print(S.size)
