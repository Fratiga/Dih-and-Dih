"""Limpia el pixelado como hizo el usuario a mano en Reinhardt, Brasalba, Mano de Oro y Ottavia (15-dic-2026): los
píxeles sueltos (islas de 1 o 2 píxeles) de un tono parecido al de alrededor se funden con su zona, así la piel, el
pelo y las placas quedan en manchas limpias; los detalles de otro color (ojos, boca, dientes, contornos, ribetes) se
quedan porque contrastan. Parte de la versión guardada que se le indique.
Uso: python retoques-heroes/limpiar.py clave archivo_de_versiones [SALIDA]"""
import os, sys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
K = (20, 15, 20)

def limpiar(im, ojo=None, pasadas=2):
    im = im.convert("RGBA"); W, H = im.size; p = im.load()
    dist = lambda a, b: sum(abs(a[i] - b[i]) for i in range(3))
    for _ in range(pasadas):
        vistos = set(); cambios = {}
        for y in range(H):
            for x in range(W):
                if (x, y) in vistos or not p[x, y][3]: continue
                c = p[x, y][:3]
                # la isla de este color (4-vecinos)
                isla, cola = [], [(x, y)]; vistos.add((x, y))
                while cola and len(isla) <= 3:
                    q = cola.pop(); isla.append(q)
                    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        n = (q[0] + a, q[1] + b)
                        if 0 <= n[0] < W and 0 <= n[1] < H and n not in vistos and p[n][3] and p[n][:3] == c:
                            vistos.add(n); cola.append(n)
                if len(isla) > 2 or c == ojo or c == K: continue
                borde = []
                for q in isla:
                    for a in (-1, 0, 1):
                        for b in (-1, 0, 1):
                            n = (q[0] + a, q[1] + b)
                            if 0 <= n[0] < W and 0 <= n[1] < H and n not in isla:
                                if not p[n][3]: borde.append(None)
                                else: borde.append(p[n][:3])
                if None in borde: continue                                  # toca el fondo: es silueta, se queda
                m = max(set(borde), key=borde.count)
                if borde.count(m) < len(borde) * 0.45: continue
                lim = 70 if len(isla) == 1 else 45
                if m in (K, ojo) or dist(m, c) >= lim: continue              # contrasta: es un detalle
                for q in isla: cambios[q] = m
        for q, m in cambios.items(): p[q] = m + (255,)
    return im

if __name__ == "__main__":
    clave, archivo = sys.argv[1], sys.argv[2]
    sal = sys.argv[3] if len(sys.argv) > 3 else os.path.join(AQUI, "..", "..", "..", "assets", "fractura", "retratos", "heroes", clave + ".png")
    OJO = {"genichiro": (255, 208, 64), "dientesal": (255, 74, 58), "umbral": (200, 160, 255), "adam": (223, 246, 234), "ceniciento": (255, 138, 58), "vigilante": (255, 240, 176)}
    limpiar(Image.open(os.path.join(AQUI, "..", "versiones", "heroes", clave, archivo)), OJO.get(clave)).save(sal); print("ok", clave)
