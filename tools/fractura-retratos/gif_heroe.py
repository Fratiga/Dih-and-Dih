"""los GIF de las animaciones de un héroe con SECUENCIAS (fotogramas y tiempos) y una hoja con todos los fotogramas:
python gif_heroe.py adam  -> hojas/heroe_<clave>_<animación>.gif y hojas/heroe_<clave>_todos.png"""
import sys, os, importlib
from PIL import Image
k = sys.argv[1]; E = int(sys.argv[2]) if len(sys.argv) > 2 else 4
sys.argv = ["x"]; import tablero_heroes as TH
M = importlib.import_module("heroe_" + k)
fo = M.fotos(TH, extra=True)
fondo = (70, 84, 66, 255)
def grande(im):
    b = Image.new("RGBA", im.size, fondo); b.alpha_composite(im); return b.resize((im.width * E, im.height * E), Image.NEAREST)
for nom, sec in M.SECUENCIAS.items():
    fr = [grande(fo[f]).convert("P", palette=Image.ADAPTIVE) for f, _ in sec]
    ruta = os.path.join(TH.HOJAS, "heroe_%s_%s.gif" % (k, nom.replace(" ", "_")))
    fr[0].save(ruta, save_all=True, append_images=fr[1:], duration=[d for _, d in sec], loop=0, disposal=2)
orden = [f for sec in M.SECUENCIAS.values() for f, _ in sec if f != "idle"] ; orden = ["idle"] + list(dict.fromkeys(orden))
w, h = fo["idle"].size; n = 8; filas = (len(orden) + n - 1) // n
S = Image.new("RGBA", (w * E * n, h * E * filas), (255, 0, 255, 255))
for i, f in enumerate(orden): S.alpha_composite(fo[f].resize((w * E, h * E), Image.NEAREST), ((i % n) * w * E, (i // n) * h * E))
S.save(os.path.join(TH.HOJAS, "heroe_%s_todos.png" % k)); print(orden, "choques:", TH.CHOQUES[:5])
