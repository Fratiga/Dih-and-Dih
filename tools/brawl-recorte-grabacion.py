"""Brawl: fotogramas seguidos de una grabación (tools/brawl-grabar.mjs), recortados alrededor del luchador 0 y
ampliados, en una hoja, para ver el movimiento de cerca (la tela, el humo, las transiciones).
Uso: python tools/brawl-recorte-grabacion.py <carpeta> <salida.png> <desde> <hasta> [paso] [columnas] [aumento]"""
import json, os, sys
from PIL import Image, ImageDraw

base, salida = sys.argv[1], sys.argv[2]
a, b = int(sys.argv[3]), int(sys.argv[4])
paso = int(sys.argv[5]) if len(sys.argv) > 5 else 1
col = int(sys.argv[6]) if len(sys.argv) > 6 else 8
esc = int(sys.argv[7]) if len(sys.argv) > 7 else 3
meta = json.load(open(os.path.join(base, "meta.json"), encoding="utf-8"))
fs, lz = meta["fotogramas"], meta["lienzo"]
W, H = 90 * esc, 100 * esc
idx = list(range(a, min(b + 1, len(fs)), paso))
hoja = Image.new("RGB", (min(len(idx), col) * (W + 4), ((len(idx) + col - 1) // col) * (H + 16)), (18, 16, 24))
dib = ImageDraw.Draw(hoja)
for i, j in enumerate(idx):
    f = fs[j]
    im = Image.open(os.path.join(base, "f", f["archivo"])).convert("RGB")
    k, px = im.width / lz["w"], im.width / 640
    l = f["luchadores"][0]
    cx, cy = (l["x"] - lz["x"]) * k, (l["y"] - lz["y"]) * k
    r = im.crop((int(cx - 42 * px), int(cy - 88 * px), int(cx + 48 * px), int(cy + 12 * px))).resize((W, H), Image.NEAREST)
    x, y = (i % col) * (W + 4), (i // col) * (H + 16)
    hoja.paste(r, (x, y + 14))
    dib.text((x + 2, y + 1), f"{j} {l.get('dibujo', '')}"[:34], fill=(220, 214, 200))
hoja.save(salida)
print("ok", len(idx))
