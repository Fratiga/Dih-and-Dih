"""Amplía la hoja de caras de Ryn (tools/brawl-caras-ryn.ts). Uso: python tools/brawl-caras-ryn.py <json> <png> [escala]"""
import json, sys
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1], encoding="utf-8-sig")); E = int(sys.argv[3]) if len(sys.argv) > 3 else 10
W, H, n = d["W"], d["H"], len(d["caras"])
im = Image.new("RGB", (n * W * E, H * E + 18), (34, 32, 48)); dr = ImageDraw.Draw(im)
for i, c in enumerate(d["caras"]):
    for k, col in c["px"].items():
        x, y = map(int, k.split(",")); dr.rectangle([i * W * E + x * E, 18 + y * E, i * W * E + x * E + E - 1, 18 + y * E + E - 1], fill=col)
    dr.text((i * W * E + 4, 3), c["nombre"], fill=(230, 230, 230))
im.save(sys.argv[2])
