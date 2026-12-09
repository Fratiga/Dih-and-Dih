"""Brawl: recorta y amplía cada pose de una hoja de conceptos (la de concepto-cassius.html, guardada por el visor en
app/visor-capturas) para revisarla de cerca. Uso: python tools/brawl-recortes.py <hoja.png> <carpeta> [n poses]"""
import sys
from pathlib import Path
from PIL import Image

hoja = Image.open(sys.argv[1])
salida = Path(sys.argv[2]); salida.mkdir(parents=True, exist_ok=True)
n = int(sys.argv[3]) if len(sys.argv) > 3 else 4
w = 448   # panel de 112 px a ×4
for i in range(n):
    x = 10 + i * (w + 10)
    hoja.crop((x + 100, 34 + 60, x + 360, 34 + 330)).resize((520, 540), Image.NEAREST).save(salida / f"pose{i + 1}.png")
tira = Image.new("RGB", (520 * n, 540))
for i in range(n):
    tira.paste(Image.open(salida / f"pose{i + 1}.png"), (i * 520, 0))
tira.save(salida / "todas.png")
print("ok")
