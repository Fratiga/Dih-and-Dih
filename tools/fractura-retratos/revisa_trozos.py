"""Busca en todos los retratos a mano lo que suele ser un trozo que falta o que sobra: huecos transparentes encerrados
dentro de la figura (no tocan el borde) y piezas sueltas separadas de la figura principal. Dibuja hojas/trozos.png con
los retratos que tienen algo, marcado en cian (huecos) y rojo (sueltos).
Uso: python revisa_trozos.py"""
import os
from collections import deque
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); RET = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos")
V4 = ((1, 0), (-1, 0), (0, 1), (0, -1)); V8 = [(dx, dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy]
def comps(W, H, dentro, vec):
    visto = set(); out = []
    for y in range(H):
        for x in range(W):
            if (x, y) in visto or not dentro(x, y): continue
            c = []; q = deque([(x, y)])
            while q:
                a = q.popleft()
                if a in visto or not (0 <= a[0] < W and 0 <= a[1] < H) or not dentro(*a): continue
                visto.add(a); c.append(a); q.extend((a[0] + dx, a[1] + dy) for dx, dy in vec)
            out.append(c)
    return out
marcados = []
for fac in sorted(os.listdir(RET)):
    d = os.path.join(RET, fac)
    if not os.path.isdir(d) or fac == "originales": continue
    for f in sorted(os.listdir(d)):
        if not f.endswith(".png"): continue
        im = Image.open(os.path.join(d, f)).convert("RGBA")
        if im.height > 100: continue
        p = im.load(); W, H = im.size
        huecos = [c for c in comps(W, H, lambda x, y: p[x, y][3] < 100, V4) if not any(x in (0, W - 1) or y in (0, H - 1) for x, y in c)]
        piezas = sorted(comps(W, H, lambda x, y: p[x, y][3] >= 100, V8), key=len)
        sueltas = piezas[:-1]
        if huecos or sueltas:
            marcados.append((fac + "/" + f[:-4], im, huecos, sueltas))
            print("%-36s huecos %s  sueltas %s" % (fac + "/" + f[:-4], [len(c) for c in huecos], [len(c) for c in sueltas]))
E = 4; cols = 8; filas = (len(marcados) + cols - 1) // cols
S = Image.new("RGBA", (cols * (60 * E + 10), max(1, filas) * (76 * E + 26)), (40, 40, 44, 255)); dr = ImageDraw.Draw(S)
for i, (k, im, huecos, sueltas) in enumerate(marcados):
    x0, y0 = (i % cols) * (60 * E + 10), (i // cols) * (76 * E + 26)
    bg = Image.new("RGBA", im.size, (255, 0, 255, 255)); bg.alpha_composite(im); S.alpha_composite(bg.resize((60 * E, 76 * E), Image.NEAREST), (x0, y0))
    for c in huecos:
        for (x, y) in c: dr.rectangle([x0 + x * E, y0 + y * E, x0 + x * E + E - 1, y0 + y * E + E - 1], fill=(0, 255, 255))
    for c in sueltas:
        for (x, y) in c: dr.rectangle([x0 + x * E, y0 + y * E, x0 + x * E + E - 1, y0 + y * E + E - 1], outline=(255, 0, 0))
    dr.text((x0 + 2, y0 + 76 * E + 4), k, fill=(236, 232, 220))
S.save(os.path.join(AQUI, "hojas", "trozos.png")); print(len(marcados), "con algo")
