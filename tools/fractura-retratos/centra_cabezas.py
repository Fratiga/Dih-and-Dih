"""Para cada tropa a pie de una facción: cuánto queda el centro de la cabeza por detrás del centro de los hombros (las
filas del torso justo debajo de la cabeza), de media en sus fotogramas. Una cabeza bien puesta va centrada o un píxel por
delante (la cara mira adelante). Uso: python centra_cabezas.py <modulo>"""
import sys, importlib
import tropas_px
mod = sys.argv[1]; m = importlib.import_module(mod)
FR = []
_i = tropas_px.Lienzo.imagen
def _img(self, *a, **k):
    FR.append(dict(self.px)); return _i(self, *a, **k)
tropas_px.Lienzo.imagen = _img
for clave, _, f in m.TROPAS:
    FR.clear(); fo = f(); ds = []
    for px in FR[-len(fo):]:
        cab = [q for q, v in px.items() if v[1] == "cabeza"]
        if not cab: continue
        hx0, hx1 = min(x for x, _ in cab), max(x for x, _ in cab); hy1 = max(y for _, y in cab)
        hom = [x for (x, y), v in px.items() if v[1].startswith("torso") and hy1 - 1 <= y <= hy1 + 3]
        if hom: ds.append((hx0 + hx1) / 2 - (min(hom) + max(hom)) / 2)
    if ds: print("%-12s cabeza respecto a los hombros: %+.1f" % (clave, sum(ds) / len(ds)))
