"""Lámina de revisión de retratos sobre magenta. Uso: python ver_retratos.py <carpeta> <salida> <clase> [clase ...] [--x N]"""
import os, sys
from PIL import Image
args = [a for a in sys.argv[1:] if not a.startswith("--")]; E = 5
if "--x" in sys.argv: E = int(sys.argv[sys.argv.index("--x") + 1]); args = [a for a in args if a != str(E)]
d, sal, claves = args[0], args[1], args[2:]
w, h = 60 * E, 76 * E; cols = min(6, len(claves)); filas = (len(claves) + cols - 1) // cols
S = Image.new("RGBA", (cols * (w + 8), filas * (h + 8)), (255, 0, 255, 255))
for i, k in enumerate(claves):
    S.alpha_composite(Image.open(os.path.join(d, k + ".png")).convert("RGBA").resize((w, h), Image.NEAREST), ((i % cols) * (w + 8), (i // cols) * (h + 8)))
S.save(sal)
