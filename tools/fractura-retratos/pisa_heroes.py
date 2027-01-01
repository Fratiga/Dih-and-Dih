"""Qué pisa la cabeza en qué fotograma de cada héroe (y qué efecto cae sobre una cabeza).
Uso: python pisa_heroes.py [heroe ...]"""
import sys
args = sys.argv[1:]; sys.argv = sys.argv[:1]
import tropas_px, efectos as EF, tablero_heroes as T
from collections import Counter
for k, n, f in T.TROPAS:
    if args and k not in args: continue
    hechos = []; cur = ["?"]
    _i = tropas_px.Lienzo.imagen
    T.CHOQUES.clear(); a0 = len(EF.CHOQUES_FX)
    orig = T.pinta
    def pinta(S, P, fr, orig=orig):
        n0 = len(T.CHOQUES); m0 = len(EF.CHOQUES_FX); im = orig(S, P, fr)
        if len(T.CHOQUES) > n0: hechos.append((fr, Counter(p for _, p, _ in T.CHOQUES[n0:])))
        if len(EF.CHOQUES_FX) > m0: hechos.append((fr, "efecto %d" % (len(EF.CHOQUES_FX) - m0)))
        return im
    T.pinta = pinta; f(); T.pinta = orig
    if hechos: print(k, hechos)
EF.CHOQUES_FX.clear()
