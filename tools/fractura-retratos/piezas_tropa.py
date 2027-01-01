"""Caja (x0, y0, x1, y1) de cada pieza en cada fotograma de una tropa, en coordenadas de dibujo, y las piezas que pisan
la cabeza. Uso: python piezas_tropa.py <modulo> <clave> [pieza ...]"""
import sys, importlib
import tropas_px
mod, clave = sys.argv[1], sys.argv[2]; solo = sys.argv[3:]
m = importlib.import_module(mod)
FR = []
_i = tropas_px.Lienzo.imagen
def _img(self, *a, **k):
    FR.append(dict(self.px)); return _i(self, *a, **k)
tropas_px.Lienzo.imagen = _img
tropas = m.TROPAS if hasattr(m, "TROPAS") else [t for l in m.FACCIONES.values() for t in l]
fo = [f for k, _, f in tropas if k == clave][0]()
for n, px in zip(fo.keys(), FR[-len(fo):]):
    cajas = {}
    for (x, y), (_, pz) in px.items():
        b = cajas.setdefault(pz, [x, y, x, y]); b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = max(b[2], x); b[3] = max(b[3], y)
    print(n, {k: tuple(v) for k, v in cajas.items() if not solo or any(k.startswith(s) for s in solo)})
