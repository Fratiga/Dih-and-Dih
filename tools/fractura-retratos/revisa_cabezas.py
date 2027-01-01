"""Lista lo que pisa una cabeza (arma, brazo, efectos) en cada fotograma de las tropas de una facción.
Uso: python revisa_cabezas.py <modulo> [clave ...]"""
import sys, importlib
from collections import Counter
import tropas_px
import efectos as EF
mod = sys.argv[1]; claves = sys.argv[2:]; sys.argv = [sys.argv[0]]
m = importlib.import_module(mod)
ESTADO = {"tropa": "", "n": 0}; MARCAS = []
FOTOS = ("idle", "w1", "w2", "a0", "a1", "a2", "v1", "v2")
_pon = tropas_px.Lienzo.pon
def pon(self, x, y, c, p):
    q = (int(round(x)), int(round(y))); v = self.px.get(q)
    if v and v[1] == "cabeza" and p != "cabeza" and not p.startswith("_"): MARCAS.append((ESTADO["tropa"], ESTADO["n"], p))
    _pon(self, x, y, c, p)
tropas_px.Lienzo.pon = pon
_img = tropas_px.Lienzo.imagen
def img(self, *a, **k):
    n0 = len(EF.CHOQUES_FX); r = _img(self, *a, **k)
    if len(EF.CHOQUES_FX) > n0: MARCAS.append((ESTADO["tropa"], ESTADO["n"], "_efecto"))
    ESTADO["n"] += 1; return r
tropas_px.Lienzo.imagen = img
tropas = m.TROPAS if hasattr(m, "TROPAS") else [t for l in m.FACCIONES.values() for t in l]
for k, _, f in tropas:
    if claves and k not in claves: continue
    ESTADO["tropa"] = k; ESTADO["n"] = 0; f()
c = Counter((t, FOTOS[n] if n < len(FOTOS) else n, p) for t, n, p in MARCAS)
for (t, fr, p), n in sorted(c.items()): print(t, fr, p, n)
print("total", sum(c.values())); EF.CHOQUES_FX.clear()
