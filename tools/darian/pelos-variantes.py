# Variantes del pelo de Darian para elegir: cada una, lado izquierdo (x -13..-4) y derecho (x 4..10), filas y -2..13.
# Escribe pelos.json con las plantillas completas (y pelo-<nombre>.txt para pelo-previa.py) (x -13..10, y -3..13; L luz, h pelo, j sombra, d separación).
import json, sys
V = {}
V["actual"] = ([
  "....j.....", "...jhhj...", "..jhLLhj..", ".jjhhLLhj.", "jjhjhhhLh.", ".jhdjhhhh.", "..jhdjhhhh",
  ".jhhjdjhhj", "jjhhjjdhhj", "j.jhj.jhj.", "j..j...j..", "...j......"], [
  "....h..", "..hLhj.", "...Lhj.", "..hLhhj", "..hdLhj", ".hhdhj.", ".Lhjdhj", ".hhjdj.", ".hjjhj.",
  "jhj.jj.", ".j...j.", "......."])
# A: lacio, cae recto hasta los hombros, estrecho, con las puntas sueltas
V["lacio"] = ([
  "....j.....", "...jhhj...", "...jhLh...", "...jhLhh..", "...jhLhj..", "...jhhjhh.", "...jhhdhhj",
  "...jhhdhLh", "...jjhdhhj", "...jjhjdhj", "...jhhjdhj", "...jhjjdj.", "...j.jj.j.", "...j..j..."], [
  "....h..", "..hLj..", "...Lhj.", "..hLhj.", "..hLhj.", ".hhdhj.", ".hhdhj.", ".Lhdhj.", ".hjdhj.",
  ".hjdj..", ".hjjj..", ".j.j...", "...j..."])
# B: el desgreñado del retrato, menos abierto y más largo, hasta el almófar
V["retrato"] = ([
  "....j.....", "...jhhj...", "..jhLLhj..", "..jhhLLhj.", ".jjjhhhLh.", "j.jhdhhhh.", "..jhdjhhhh",
  "..jhhdjhhj", ".jjhhjdhhj", "..jhhjdjhj", ".jjhjjjdhj", "..jhj.jjj.", "..j.j..j..", "....j....."], [
  "....h..", "..hLhj.", "...Lhj.", "..hLhhj", "..hdLhj", ".hhdhj.", ".Lhjdhj", ".hhjdj.", ".hjjhj.",
  ".hjdhj.", ".jjjj..", ".j.j...", "...j..."])
# B estrecho (elegido el 25-dic-2026, «muy ancho»): la B con el lado de fuera dos píxeles más adentro
V["estrecho"] = ([
  "....j.....", "...jhhj...", "...jLLhj..", "...jhLLhj.", "..jjhhhLh.", "...jdhhhh.", "...jhdjhhh",
  "...jhhdjhj", "..jjhjdhhj", "...jhjdjhj", "...jhjjdhj", "...jj.jjj.", "...j.j..j.", ".....j...."], [
  "....h..", "..hLj..", "...Lj..", "..hLj..", "..hdLj.", ".hhdj..", ".Lhdj..", ".hhjj..", ".hjdj..",
  ".hjdj..", ".hjjj..", ".j.j...", "...j..."])
out = {}
for k, (izq, der) in V.items():
    filas = [["."] * 24 for _ in range(17)]
    for i, a in enumerate(izq):
        for c, ch in enumerate(a): filas[i + 1][c] = ch
    for i, b in enumerate(der):
        for c, ch in enumerate(b): filas[i + 1][17 + c] = ch
    for y in range(-1, 6):
        for x in range(-6, 6):
            if filas[y + 3][x + 13] == ".": filas[y + 3][x + 13] = "d"
    out[k] = ["".join(f) for f in filas]
json.dump(out, open(sys.argv[1], "w"), indent=1)
for k, f in out.items(): open(f"pelo-{k}.txt", "w").write("\n".join(f))
