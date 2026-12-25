# Vista previa ampliada de la cabeza y el pelo de Darian (plantillas a mano). Uso: python pelo-previa.py salida.png
import sys
from PIL import Image
CAB = [
  "......ssall......",
  "....ssaaarlll....",
  "...saggaarlggl...",
  "..ssgagaarlagl...",
  "..ssggaaarlggl...",
  ".sssaaaaaraaall..",
  "Bbbbbbbbbrbbbbbb.",
  "BBBBBBBBBsBBBBBB.",
  "..keikkkkkeikk...",
  "..kmmmmmmnmmmmk..",
  "...mommxmnmmom...",
  "...MmmomxnmmmM...",
  "....MommmnmomM...",
  ".....MmmmnmmM....",
  ".....kMmmnmMk....",
  ".....kkkMnMkk....",
  "........kMk......",
]
# pelo: x -13..10 (24 columnas), y -3..10 (14 filas). L luz, h pelo, j sombra, d separación
PELO = open(sys.argv[2]).read().split("\n") if len(sys.argv) > 2 else []
COL = dict(a="#7d8794", s="#4b525d", l="#b4bdc8", g="#363c45", r="#b4bdc8", b="#8e98a4", B="#5a626e", k="#1d1719",
  e="#e6eef2", i="#5aa8d8", m="#6e7783", M="#4a515c", x="#98a1ac", n="#4a515c", o="#141619",
  h="#ddd5bc", j="#a69c82", L="#f4eedc", d="#6e6650", c="#585e68", C="#8a909a")
W, H = 40, 30
im = Image.new("RGBA", (W, H), (38, 35, 53, 255))
mask = [[False]*W for _ in range(H)]
def pon(x, y, ch):
    if ch in ".": return
    im.putpixel((x, y), tuple(int(COL[ch][i:i+2], 16) for i in (1, 3, 5)) + (255,)); mask[y][x] = True
cx, cy = 18, 12
# almófar de fondo
for y in range(cy+5, cy+12):
    for x in range(cx-7, cx+7): pon(x, y, "C" if (x+y) % 2 else "c")
for r, f in enumerate(PELO):
    for c, ch in enumerate(f): pon(cx-13+c, cy-3+r, ch)
for r, f in enumerate(CAB):
    for c, ch in enumerate(f): pon(cx-8+c, cy-9+r, ch)
out = im.copy()
for y in range(H):
    for x in range(W):
        if not mask[y][x] and any(0 <= x+dx < W and 0 <= y+dy < H and mask[y+dy][x+dx] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
            out.putpixel((x, y), (12, 10, 14, 255))
big = out.resize((W*12, H*12), Image.NEAREST)
real = out.resize((W*2, H*2), Image.NEAREST)
hoja = Image.new("RGBA", (W*12 + W*2 + 20, H*12), (18, 16, 24, 255))
hoja.paste(big, (0, 0)); hoja.paste(real, (W*12 + 10, 10)); hoja.paste(out, (W*12 + 10, 90))
hoja.save(sys.argv[1])
