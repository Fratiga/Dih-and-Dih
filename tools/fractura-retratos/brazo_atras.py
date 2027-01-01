"""Cuánto asoma el brazo de atrás por detrás de la espalda (columnas a la izquierda del torso) en cada fotograma.
Uso: python brazo_atras.py <modulo>"""
import sys, importlib
import tropas_px
m = importlib.import_module(sys.argv[1]); FR = []
_i = tropas_px.Lienzo.imagen
def _img(self, *a, **k):
    FR.append(dict(self.px)); return _i(self, *a, **k)
tropas_px.Lienzo.imagen = _img
for clave, _, f in m.TROPAS:
    FR.clear(); fo = f(); malos = []
    for n, px in zip(fo.keys(), FR[-len(fo):]):
        tor = [q for q, v in px.items() if v[1].startswith("torso")]
        bt = [q for q, v in px.items() if v[1] in ("brazo_t", "mano_brazo_t")]
        if not tor or not bt: continue
        sale = 0
        for y in set(y for _, y in bt):
            fila_t = [x for x, yy in tor if yy == y]
            if not fila_t: continue
            sale = max(sale, min(fila_t) - min(x for x, yy in bt if yy == y))
        if sale >= 2: malos.append((n, sale))
    print("%-12s %s" % (clave, malos if malos else "bien"))
