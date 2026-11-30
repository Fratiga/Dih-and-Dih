"""Brawl: arma el GIF y las hojas de fotogramas de una grabación de tools/brawl-grabar.mjs.

Uso: python tools/brawl-hojas.py <carpeta de la grabación>
Deja en esa carpeta:
  video.gif            la secuencia a velocidad real (un fotograma de cada dos), ampliada x2 alrededor de la acción
  hoja-NN-nombre.png   por cada paso del guion, los fotogramas del luchador 1 en cuadrícula, ampliados x3, con su tick
"""
import json
import os
import re
import sys

from PIL import Image, ImageDraw

carpeta = sys.argv[1]
meta = json.load(open(os.path.join(carpeta, "meta.json"), encoding="utf-8"))
fot = meta["fotogramas"]
if not fot:
    sys.exit("Grabación vacía")


def abrir(f):
    return Image.open(os.path.join(carpeta, "f", f["archivo"])).convert("RGB")


def recorte(img, cx, cy, w, h):
    W, H = img.size
    x0 = max(0, min(W - w, int(cx - w / 2)))
    y0 = max(0, min(H - h, int(cy - h / 2)))
    return img.crop((x0, y0, x0 + w, y0 + h))


def rotulo(d, xy, texto, escala=1):
    x, y = xy
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        d.text((x + dx, y + dy), texto, fill=(10, 7, 16))
    d.text((x, y), texto, fill=(244, 239, 230))


# ---------- GIF: ventana de 320x180 que sigue el punto medio entre los luchadores, suavizado ----------
VW, VH = (320, 180) if meta["guion"] != "ia" else (400, 225)
ESC = 2
cuadros = []
cx = cy = None
for f in fot[::2]:
    ls = f["luchadores"]
    mx = sum(l["x"] for l in ls) / len(ls)
    my = sum(l["y"] for l in ls) / len(ls) - 30
    cx = mx if cx is None else cx + (mx - cx) * 0.25
    cy = my if cy is None else cy + (my - cy) * 0.25
    c = recorte(abrir(f), cx, cy, VW, VH).resize((VW * ESC, VH * ESC), Image.NEAREST)
    if f["etiqueta"]:
        rotulo(ImageDraw.Draw(c), (8, 6), f["etiqueta"])
    cuadros.append(c.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
cuadros[0].save(os.path.join(carpeta, "video.gif"), save_all=True, append_images=cuadros[1:], duration=33, loop=0, optimize=False)

# ---------- Hojas: un paso del guion (las filas sin nombre siguen al paso anterior) ----------
grupos = []
for f in fot:
    if f["etiqueta"] and (not grupos or grupos[-1][0] != f["etiqueta"] or f["n"] != grupos[-1][1][-1]["n"] + 1):
        grupos.append((f["etiqueta"], []))
    if not grupos:
        grupos.append(("inicio", []))
    grupos[-1][1].append(f)

if meta["guion"] == "ia":  # sin pasos: trozos de 120 ticks
    grupos = [(f"ticks {i}-{i + 119}", fot[i:i + 120]) for i in range(0, len(fot), 120)]
else:  # los pasos largos también se parten en trozos de 120 ticks
    partidos = []
    for nombre, fs in grupos:
        if len(fs) <= 144:
            partidos.append((nombre, fs))
        else:
            partidos += [(f"{nombre} {i}-{min(len(fs), i + 120) - 1}", fs[i:i + 120]) for i in range(0, len(fs), 120)]
    grupos = partidos

for viejo in os.listdir(carpeta):
    if viejo.startswith("hoja-"):
        os.remove(os.path.join(carpeta, viejo))

CW, CH, E, COLS = 84, 100, 4, 6
for gi, (nombre, fs) in enumerate(grupos):
    salto = 1 if len(fs) <= 24 else 2 if len(fs) <= 48 else 3
    sel = fs[::salto][:48]
    filas = (len(sel) + COLS - 1) // COLS
    hoja = Image.new("RGB", (COLS * CW * E, filas * CH * E + 24), (20, 18, 26))
    d = ImageDraw.Draw(hoja)
    d.text((8, 6), f"{nombre}  ({len(fs)} ticks, uno de cada {salto})", fill=(244, 239, 230))
    for k, f in enumerate(sel):
        l = f["luchadores"][0]
        c = recorte(abrir(f), l["x"], l["y"] - 40, CW, CH).resize((CW * E, CH * E), Image.NEAREST)
        x, y = (k % COLS) * CW * E, 24 + (k // COLS) * CH * E
        hoja.paste(c, (x, y))
        d.rectangle((x, y, x + CW * E - 1, y + CH * E - 1), outline=(60, 56, 70))
        info = f"t{f['n'] - fs[0]['n']} {l['estado']}" + (f" {l['golpe']}:{l['t']}" if l["golpe"] else "")
        rotulo(d, (x + 4, y + 3), info)
    limpio = re.sub(r"[^a-z0-9]+", "-", nombre.lower().replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u")).strip("-")
    hoja.save(os.path.join(carpeta, f"hoja-{gi:02d}-{limpio}.png"))

print(f"video.gif ({len(cuadros)} cuadros) y {len(grupos)} hojas en {carpeta}")
