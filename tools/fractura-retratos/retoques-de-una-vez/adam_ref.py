"""Adam a partir de la imagen de referencia del usuario: recorte del busto, fondo fuera, 60 × 76 con sus colores."""
import os, sys
from collections import deque
from PIL import Image, ImageFilter
SP = os.path.dirname(os.path.abspath(__file__))
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
W, H = 60, 76
caja = tuple(int(v) for v in (sys.argv[1].split(",") if len(sys.argv) > 1 else "175,0,645,595".split(",")))
ref = Image.open(os.path.join(SP, "..", "images", "18.webp")).convert("RGBA")
# 1. Fuera el fondo blanco: se rellena desde los bordes (las líneas negras del dibujo lo frenan)
px = ref.load(); RW, RH = ref.size
vis = bytearray(RW * RH); cola = deque()
for x in range(RW):
    for y in (0, RH - 1): cola.append((x, y))
for y in range(RH):
    for x in (0, RW - 1): cola.append((x, y))
while cola:
    x, y = cola.popleft()
    if not (0 <= x < RW and 0 <= y < RH) or vis[y * RW + x]: continue
    r, g, b, a = px[x, y]
    if min(r, g, b) < 228: continue
    vis[y * RW + x] = 1; px[x, y] = (0, 0, 0, 0)
    cola.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
# 2. Las líneas negras se engordan un poco para que sobrevivan al reducir
rgb = ref.convert("RGB"); a = ref.getchannel("A")
lum = rgb.convert("L"); sat = rgb.convert("HSV").getchannel("S")
# solo la tinta: muy oscuro y sin color (el verde oscuro de la armadura no cuenta)
oscuro = Image.eval(Image.merge("RGB", (lum, sat, lum)).convert("L"), lambda v: 0)
pl, ps = lum.load(), sat.load(); po_ = oscuro.load()
for yy in range(rgb.height):
    for xx in range(rgb.width):
        if pl[xx, yy] < 34 and ps[xx, yy] < 150: po_[xx, yy] = 255
oscuro = oscuro.filter(ImageFilter.MaxFilter(3))
negro = Image.new("RGB", ref.size, (14, 16, 20))
rgb = Image.composite(negro, rgb, oscuro)
ref = rgb.convert("RGBA"); ref.putalpha(a)
# 3. Recorte del busto, paleta a tamaño completo (así el verde no se ensucia)
rec = ref.crop(caja); RW2, RH2 = rec.size
al = rec.getchannel("A").load()
from PIL import ImageEnhance
viva = ImageEnhance.Color(rec.convert("RGB")).enhance(1.45)
viva = ImageEnhance.Contrast(viva).enhance(1.1)
pal = viva.quantize(colors=32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
colores = pal.getpalette()[:96]; colores = [tuple(colores[i:i + 3]) for i in range(0, 96, 3)]
idx = pal.load()
TINTA = {i for i, c in enumerate(colores) if sum(c) < 110 and max(c) - min(c) < 40}
# 4. Cada píxel toma el color que manda en su bloque; la tinta gana si ocupa un tercio
out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); po = out.load()
from collections import Counter
for j in range(H):
    for i in range(W):
        x0, x1 = int(i * RW2 / W), int((i + 1) * RW2 / W); y0, y1 = int(j * RH2 / H), int((j + 1) * RH2 / H)
        cnt = Counter(); vacio = 0; tot = 0
        for yy in range(y0, y1):
            for xx in range(x0, x1):
                tot += 1
                if al[xx, yy] < 128: vacio += 1
                else: cnt[idx[xx, yy]] += 1
        if vacio * 2 > tot or not cnt: continue
        tinta = sum(v for k, v in cnt.items() if k in TINTA)
        if tinta * 3 >= sum(cnt.values()): c = min((k for k in cnt if k in TINTA), key=lambda k: sum(colores[k]))
        else: c = max((k for k in cnt if k not in TINTA), key=lambda k: cnt[k])
        po[i, j] = colores[c] + (255,)
# 5. Contorno exterior negro
CONT = (14, 16, 20, 255)
borde = [(x, y) for y in range(H) for x in range(W) if po[x, y][3] == 0 and any(0 <= x + dx < W and 0 <= y + dy < H and po[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
for x, y in borde: po[x, y] = CONT
out.save(os.path.join(SP, "adam_ref_60.png"))
out.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "adam_ref_x6.png"))
print("ok", caja)
