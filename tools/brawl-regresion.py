# Uso: python tools/brawl-regresion.py <grabación de antes> <grabación de después> (carpetas con los guiones de tools/brawl-grabar.mjs)
"""Compara dos grabaciones (antes y después) fotograma a fotograma, por animación: cuántos fotogramas cambian y qué
dibujos tenían. Sirve para ver que solo cambió lo que se quería cambiar."""
import json, os, sys
from PIL import Image, ImageChops
A, B = sys.argv[1], sys.argv[2]
SECC = ["reposo", "desplazamiento", "fuerte", "caza", "suelo", "aire", "aereos", "especiales", "reacciones", "nuevos", "momentos"]
for c in SECC:
    ma = json.load(open(os.path.join(A, c, "meta.json"), encoding="utf-8"))
    mb = json.load(open(os.path.join(B, c, "meta.json"), encoding="utf-8"))
    fa, fb = ma["fotogramas"], mb["fotogramas"]
    if len(fa) != len(fb): print(f"{c}: distinto número de fotogramas {len(fa)} / {len(fb)}")
    grupos = {}
    for i in range(min(len(fa), len(fb))):
        la, lb = fa[i]["luchadores"][0], fb[i]["luchadores"][0]
        clave = (la["estado"], la.get("golpe") or "")
        if len(fa[i]["luchadores"]) > 1 and abs(fa[i]["luchadores"][1]["x"] - la["x"]) < 70: continue   # rival pegado: su caja tapa
        ia = Image.open(os.path.join(A, c, "f", fa[i]["archivo"])).convert("RGB")
        ib = Image.open(os.path.join(B, c, "f", fb[i]["archivo"])).convert("RGB")
        lz = ma["lienzo"]; k = ia.width / lz["w"]; px = ia.width / 640
        cx, cy = (la["x"] - lz["x"]) * k, (la["y"] - lz["y"]) * k
        caja = (int(cx - 45 * px), int(cy - 95 * px), int(cx + 45 * px), int(cy + 6 * px))
        ia, ib = ia.crop(caja), ib.crop(caja)
        d = ImageChops.difference(ia, ib).convert("L").point(lambda v: 255 if v > 20 else 0).histogram()[255]
        g = grupos.setdefault(clave, [0, 0, set()])
        g[0] += 1
        if d > 40: g[1] += 1; g[2].add(lb.get("dibujo", "").split(" →")[0])
    for (e, gp), (n, ch, dib) in grupos.items():
        if ch: print(f"{c:14} {e:12} {gp:18} {ch:4}/{n:<4} cambian · {', '.join(sorted(dib))[:150]}")
        else: print(f"{c:14} {e:12} {gp:18}    =      igual")
