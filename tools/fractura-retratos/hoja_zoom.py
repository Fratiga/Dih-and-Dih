"""Hoja de revisión ampliada sobre magenta: cada tropa en una fila, sus seis fotogramas recortados al mismo marco.
Uso: python hoja_zoom.py <modulo> <salida.png> [clave ...] [--x N]"""
import sys, importlib
from PIL import Image, ImageDraw
args = [a for a in sys.argv[1:] if not a.startswith("--")]; E = 4
if "--x" in sys.argv: E = int(sys.argv[sys.argv.index("--x") + 1]); args.remove(str(E))
mod, sal, claves = args[0], args[1], args[2:]
sys.argv = [sys.argv[0]]
m = importlib.import_module(mod)
tropas = m.TROPAS if hasattr(m, "TROPAS") else [t for l in m.FACCIONES.values() for t in l]
filas = []
for k, nombre, f in tropas:
    if claves and k not in claves: continue
    fo = f(); orden = [x for x in ("idle", "w1", "w2", "a0", "a1", "a2", "v1", "v2") if x in fo]
    caja = None
    for x in orden:
        b = fo[x].getbbox()
        if b: caja = b if caja is None else (min(caja[0], b[0]), min(caja[1], b[1]), max(caja[2], b[2]), max(caja[3], b[3]))
    ims = [fo[x].crop(caja) for x in orden]; w, h = ims[0].size
    fila = Image.new("RGBA", ((w + 3) * len(ims) * E + 90, h * E + 4), (255, 0, 255, 255))
    ImageDraw.Draw(fila).text((2, 2), k, fill=(0, 0, 0))
    for i, im in enumerate(ims): fila.alpha_composite(im.resize((w * E, h * E), Image.NEAREST), (90 + (w + 3) * i * E, 2))
    filas.append(fila)
W_ = max(r.width for r in filas); S = Image.new("RGBA", (W_, sum(r.height for r in filas)), (255, 0, 255, 255)); y = 0
for r in filas: S.alpha_composite(r, (0, y)); y += r.height
S.save(sal); print(sal, S.size)
