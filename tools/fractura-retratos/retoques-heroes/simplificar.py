"""Simplifica el pixelado de los retratos que salen de imágenes (a pedido: que no delaten tanto la IA): paleta más corta
por grupos de color (el dorado y los colores vivos se reducen aparte para no perderse), y fuera los píxeles sueltos de
un tono casi igual al de al lado; los detalles de otro color (ojos, dientes, ribetes) se quedan. Parte siempre de la
versión guardada indicada, no de la que hay en el juego.
Uso: python retoques-heroes/simplificar.py clave archivo_de_versiones colores [SALIDA]"""
import os, sys, colorsys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
K = (20, 15, 20)

def simplificar(im, colores, ojo=None):
    im = im.convert("RGBA"); W, H = im.size; p = im.load()
    def grupo(c):
        h, s, v = colorsys.rgb_to_hsv(*[t / 255 for t in c[:3]])
        if v > 0.78 and s < 0.18: return "claro"                  # dientes, cartas, brillos: no se mezclan con los grises
        if 0.0 <= h <= 0.12 and 0.18 < s < 0.7 and v > 0.28: return "piel"
        return "vivo" if s > 0.45 and v > 0.45 else "resto"
    for g, n in (("claro", 4), ("piel", max(6, colores // 3)), ("vivo", max(6, colores // 3)), ("resto", colores)):
        pts = [(x, y) for y in range(H) for x in range(W) if p[x, y][3] and p[x, y][:3] != K and p[x, y][:3] != ojo and grupo(p[x, y]) == g]
        if len(pts) < 2: continue
        tira = Image.new("RGB", (len(pts), 1)); tp = tira.load()
        for i, (x, y) in enumerate(pts): tp[i, 0] = p[x, y][:3]
        q = tira.quantize(colors=min(n, len(pts)), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB").load()
        for i, (x, y) in enumerate(pts): p[x, y] = q[i, 0] + (255,)
    dist = lambda a, b: sum(abs(a[i] - b[i]) for i in range(3))
    nuevo = {}
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            c = p[x, y]
            if not c[3] or c[:3] in (K, ojo): continue
            v8 = [p[x + a, y + b] for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and p[x + a, y + b][3]]
            if len(v8) < 8: continue
            m = max(set(v8), key=v8.count)
            if m != c and v8.count(m) >= 6 and dist(m, c) < 60: nuevo[(x, y)] = m
    for k, v in nuevo.items(): p[k] = v
    return im

if __name__ == "__main__":
    clave, archivo, colores = sys.argv[1], sys.argv[2], int(sys.argv[3])
    sal = sys.argv[4] if len(sys.argv) > 4 else os.path.join(AQUI, "..", "..", "..", "assets", "fractura", "retratos", "heroes", clave + ".png")
    OJO = {"mano_de_oro": (255, 207, 106), "dientesal": (255, 74, 58), "genichiro": (255, 208, 64), "ottavio": (255, 122, 217),
           "brasa": (255, 176, 64), "umbral": (200, 160, 255), "adam": (223, 246, 234), "ceniciento": (255, 138, 58)}
    simplificar(Image.open(os.path.join(AQUI, "..", "versiones", "heroes", clave, archivo)), colores, OJO.get(clave)).save(sal); print("ok", clave)
