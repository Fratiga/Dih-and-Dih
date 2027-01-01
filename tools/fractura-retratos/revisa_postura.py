"""Mide en cada fotograma de una facción si el cuerpo sale «dislocado»: el pecho (torso y brazo de delante, en las filas
justo debajo de la cabeza) que sobresale por delante de la cara, y la cabeza echada hacia atrás respecto al torso.
Uso: python revisa_postura.py <modulo> [clase ...]"""
import sys, importlib
import tropas_px
mod = sys.argv[1]; solo = sys.argv[2:]
m = importlib.import_module(mod)
FR = []
_i = tropas_px.Lienzo.imagen
def _img(self, *a, **k):
    FR.append(dict(self.px)); return _i(self, *a, **k)
tropas_px.Lienzo.imagen = _img
for clave, _, f in m.TROPAS:
    if solo and clave not in solo: continue
    FR.clear(); fo = f(); malos = []
    for n, px in zip(fo.keys(), FR[-len(fo):]):
        cab = [q for q, v in px.items() if v[1] == "cabeza"]
        if not cab: continue
        hx1 = max(x for x, _ in cab); hx0 = min(x for x, _ in cab); hy1 = max(y for _, y in cab)
        cuerpo = [q for q, v in px.items() if v[1].startswith("torso") or v[1] in ("jinete", "tunica")]
        pecho = [x for (x, y) in cuerpo if hy1 + 1 <= y <= hy1 + 5]
        espalda = [x for (x, y) in cuerpo if hy1 + 1 <= y <= hy1 + 5]
        if not pecho: continue
        sale = max(pecho) - hx1                     # cuánto sobresale el pecho por delante de la cara
        atras = (hx0 + hx1) / 2 - (min(espalda) + max(pecho)) / 2      # centro de la cabeza respecto al centro del pecho
        if sale >= 2 or atras <= -2.5: malos.append((n, "pecho +%d" % sale, "cabeza %.1f" % atras))
    print("%-12s %s" % (clave, malos if malos else "bien"))
