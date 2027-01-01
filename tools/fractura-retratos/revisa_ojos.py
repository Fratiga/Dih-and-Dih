"""Revisa dónde brillarán los ojos de cada retrato a mano, igual que hace el juego (js/fractura-retratos.js,
prepararSprite): los píxeles a menos de 40 (suma de diferencias) del color de ojo de la tropa (OJO_PNG, OJO_CRIATURA),
agrupados, y solo los grupos a la altura de los más altos (hasta un 13 % del alto por debajo). Lista los retratos sin
ojos o con más de dos grupos, y dibuja hojas/ojos_<facción>.png con un círculo donde el juego pondrá cada brillo.
Uso: python revisa_ojos.py [facción ...]"""
import os, re, sys, json
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, "..", "..")
js = open(os.path.join(RAIZ, "js", "fractura-retratos.js"), encoding="utf-8").read()
OJO_PNG = dict(re.findall(r'"([a-z\-]+/[a-z_]+)": "#([0-9a-f]{6})"', js[js.index("const OJO_PNG"):js.index("\n", js.index("const OJO_PNG"))]))
lin = js[js.index("const OJO_CRIATURA"):js.index("\n", js.index("const OJO_CRIATURA"))]
OJO_CRIATURA = {k: v for k, v in re.findall(r'(\w+): "#([0-9a-f]{6})"', lin)}
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
RET = os.path.join(RAIZ, "assets", "fractura", "retratos")

def ojos(img, col):
    im = img.convert("RGBA"); W, H = im.size; p = im.load()
    pts = [(x + 0.5, y + 0.5) for y in range(H) for x in range(W) if p[x, y][3] > 100 and sum(abs(p[x, y][t] - col[t]) for t in range(3)) < 40]
    u = H / 76 if H > 200 else 1.0        # el juego mide en su lienzo de trabajo; para el pixel art, a su tamaño
    grupos = []
    for q in pts:
        g = next((gr for gr in grupos if any(abs(r[0] - q[0]) <= 2 * u + 1 and abs(r[1] - q[1]) <= 2 * u + 1 for r in gr)), None)
        (g.append(q) if g else grupos.append([q]))
    cen = [(sum(a for a, _ in g) / len(g), sum(b for _, b in g) / len(g), len(g)) for g in grupos]
    if cen:
        alto = min(c[1] for c in cen); cen = [c for c in cen if c[1] <= alto + H * 0.13]
    return cen, len(pts)

pedidas = [a for a in sys.argv[1:] if not a.startswith("-")]
for fac in sorted(os.listdir(RET)):
    d = os.path.join(RET, fac)
    if not os.path.isdir(d) or fac in ("originales",) or (pedidas and fac not in pedidas): continue
    claves = sorted(f[:-4] for f in os.listdir(d) if f.endswith(".png"))
    E = 4; cols = 8; filas = (len(claves) + cols - 1) // cols
    S = Image.new("RGBA", (cols * (60 * E + 10), filas * (76 * E + 26)), (70, 84, 66, 255)); dr = ImageDraw.Draw(S)
    for i, k in enumerate(claves):
        col = OJO_CRIATURA.get(k) if fac == "criaturas" else OJO_PNG.get(fac + "/" + k)
        im = Image.open(os.path.join(d, k + ".png")).convert("RGBA"); W, H = im.size
        x0, y0 = (i % cols) * (60 * E + 10), (i // cols) * (76 * E + 26)
        S.alpha_composite(im.resize((60 * E, 76 * E), Image.NEAREST), (x0, y0))
        if not col:
            print("%-28s sin color de ojo en OJO_PNG" % (fac + "/" + k)); dr.text((x0 + 2, y0 + 76 * E + 4), k + " (sin color)", fill=(255, 120, 120)); continue
        cen, n = ojos(im, hexrgb(col)); ex, ey = 60 * E / W, 76 * E / H
        for (cx, cy, m) in cen: dr.ellipse([x0 + cx * ex - 9, y0 + cy * ey - 9, x0 + cx * ex + 9, y0 + cy * ey + 9], outline=(255, 40, 40), width=2)
        aviso = "" if 1 <= len(cen) <= 2 else ("  <- SIN OJOS" if not cen else "  <- %d grupos" % len(cen))
        if aviso: print("%-28s %s" % (fac + "/" + k, aviso.strip()), [(round(a), round(b), m) for a, b, m in cen])
        dr.text((x0 + 2, y0 + 76 * E + 4), "%s %d%s" % (k, len(cen), "  !" if aviso else ""), fill=(255, 120, 120) if aviso else (236, 232, 220))
    S.save(os.path.join(AQUI, "hojas", "ojos_%s.png" % fac))
print("hecho")
