# Plantilla del pelo de Darian dibujada a mano: lado izquierdo (x -13..-4) y derecho (x 4..10), filas y -2..9.
# Escribe pelo.txt (x -13..10, y -3..10) para la previa e imprime la plantilla para darian-piezas.ts.
import sys
IZQ = [  # x -13..-4
  "....j.....",  # -2
  "...jhhj...",  # -1
  "..jhLLhj..",  # 0
  ".jjhhLLhj.",  # 1
  "jjhjhhhLh.",  # 2
  ".jhdjhhhh.",  # 3
  "..jhdjhhhh",  # 4
  ".jhhjdjhhj",  # 5
  "jjhhjjdhhj",  # 6
  "j.jhj.jhj.",  # 7
  "j..j...j..",  # 8
  "...j......",  # 9
]
DER = [  # x 4..10
  "....h..",  # -2
  "..hLhj.",  # -1
  "...Lhj.",  # 0
  "..hLhhj",  # 1
  "..hdLhj",  # 2
  ".hhdhj.",  # 3
  ".Lhjdhj",  # 4
  ".hhjdj.",  # 5
  ".hjjhj.",  # 6
  "jhj.jj.",  # 7
  ".j...j.",  # 8
  ".......",  # 9
]
filas = [["."] * 24 for _ in range(14)]
for i, (a, b) in enumerate(zip(IZQ, DER)):
    y = i - 2
    for k, ch in enumerate(a): filas[y + 3][k] = ch
    for k, ch in enumerate(b): filas[y + 3][17 + k] = ch
for y in range(-1, 6):
    for x in range(-6, 6):
        if filas[y + 3][x + 13] == ".": filas[y + 3][x + 13] = "d"
open(sys.argv[1], "w").write("\n".join("".join(f) for f in filas))
print("\n".join('  "' + "".join(f) + '",' for f in filas))
