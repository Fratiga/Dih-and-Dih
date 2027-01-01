"""Lista, por tropa y fotograma, las piezas (que no sean de la cabeza) dibujadas encima de píxeles de la cabeza.
Uso: python pisa_cabeza.py <modulo> [clave ...]"""
import sys, importlib
import tropas_px
mod = sys.argv[1]; solo = sys.argv[2:]
m = importlib.import_module(mod)
FOTOS = ("idle", "w1", "w2", "a0", "a1", "a2", "v1", "v2")
marcas = []; n = [0]; actual = [""]
_pon = tropas_px.Lienzo.pon; _img = tropas_px.Lienzo.imagen
def pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza" and not p.startswith("_"): marcas.append((actual[0], n[0], p))
    _pon(self, x, y, c, p)
def img(self, *a, **k):
    n[0] += 1; return _img(self, *a, **k)
tropas_px.Lienzo.pon = pon; tropas_px.Lienzo.imagen = img
tropas = m.TROPAS if hasattr(m, "TROPAS") else [t for l in m.FACCIONES.values() for t in l]
from collections import Counter
for k, _, f in tropas:
    if solo and k not in solo: continue
    actual[0] = k; n[0] = 0; f()
cuenta = Counter((k, FOTOS[i] if i < len(FOTOS) else i, p) for k, i, p in marcas)
for (k, fr, p), c in sorted(cuenta.items()): print(k, fr, p, c)
print("total", len(marcas))
