"""Revisión: un fotograma de cada héroe, ampliado sobre magenta. Uso: python ver_heroes_idle.py <fotograma> <salida> [heroe ...] [--x N]"""
import sys
sys.argv, args = [sys.argv[0]], sys.argv[1:]
E = 6
if "--x" in args: E = int(args[args.index("--x") + 1]); args = [a for a in args if a not in ("--x", str(E))]
fr, sal, quien = args[0], args[1], args[2:]
import tablero_heroes as T
from PIL import Image
lista = [(k, f()[fr]) for k, n, f in T.TROPAS if (not quien or k in quien)]
w = max(im.width for _, im in lista); h = max(im.height for _, im in lista); cols = min(6, len(lista)); filas = (len(lista) + cols - 1) // cols
S = Image.new("RGBA", (cols * (w + 2) * E, filas * (h + 2) * E), (255, 0, 255, 255))
for i, (k, im) in enumerate(lista): S.alpha_composite(im.resize((im.width * E, im.height * E), Image.NEAREST), ((i % cols) * (w + 2) * E, (i // cols) * (h + 2) * E + (h - im.height) * E))
S.save(sal); print(sal, S.size)
