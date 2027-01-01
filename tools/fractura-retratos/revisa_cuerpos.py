"""Revisa la silueta de las tropas a pie: la joroba del brazo de atrás detrás del hombro, el pecho que sobresale por
delante de la cara y la cabeza echada atrás respecto al torso. Uso: python revisa_cuerpos.py <modulo> [clave ...]"""
import sys, importlib
import tropas_px
mod = sys.argv[1]; claves = sys.argv[2:]; sys.argv = [sys.argv[0]]
m = importlib.import_module(mod)
FR = []
_i = tropas_px.Lienzo.imagen
def _img(self, *a, **k):
    FR.append(dict(self.px)); return _i(self, *a, **k)
tropas_px.Lienzo.imagen = _img
tropas = m.TROPAS if hasattr(m, "TROPAS") else [t for l in m.FACCIONES.values() for t in l]
for k, _, f in tropas:
    if claves and k not in claves: continue
    n0 = len(FR); fo = f(); frs = FR[n0:]
    malos = []
    for nom, px in zip(fo.keys(), frs):
        pz = {}
        for (x, y), (_, p) in px.items(): pz.setdefault(p, []).append((x, y))
        tor = [q for p, qs in pz.items() if p in ("torso", "peto", "tunica", "coraza", "jubon", "sobreveste", "casaca", "abrigo") for q in qs]
        if not tor or "cabeza" not in pz: continue
        pz["torso"] = tor
        tx0 = min(x for x, y in pz["torso"]); tx1 = max(x for x, y in pz["torso"]); ty0 = min(y for x, y in pz["torso"]); ty1 = max(y for x, y in pz["torso"])
        hx0 = min(x for x, y in pz["cabeza"]); hx1 = max(x for x, y in pz["cabeza"])
        joroba = sum(1 for x, y in pz.get("brazo_t", []) if x < tx0 - 1 and y < ty0 + (ty1 - ty0) * 0.6)
        pecho = tx1 - hx1
        atras = ((tx0 + tx1) / 2) - ((hx0 + hx1) / 2)
        m_ = []
        if joroba >= 3: m_.append("joroba %d" % joroba)
        if pecho >= 2: m_.append("pecho +%d" % pecho)
        if atras >= 2.5: m_.append("cabeza atrás %.1f" % atras)
        if m_: malos.append(nom + ": " + ", ".join(m_))
    if malos: print(k, "|", " · ".join(malos))
