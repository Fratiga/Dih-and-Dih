"""Dónde están los ojos de cada retrato a mano, para que el juego los haga brillar en su sitio (OJOS_MANO en
js/fractura-retratos.js; antes se buscaban por color y en muchos retratos el tono no coincidía, no brillaban o brillaba
otra cosa del mismo color: un sombrero, una antorcha).
  - busca en cada retrato los puntos que brillan más que su entorno en la mitad de arriba y los empareja (misma altura,
    separados como dos ojos); con el color de ojo de la tropa, si lo tiene, como ayuda;
  - ojos_mano_ajustes.json manda sobre lo que encuentre (clave "facción/clase": [[x, y], ...], o [] si no lleva ojos);
  - dibuja hojas/ojos2_<facción>.png con un círculo en cada ojo para revisarlo;
  - con --js escribe la tabla en js/fractura-retratos.js.
Uso: python ojos_mano.py [facción ...] [--js]"""
import os, re, sys, json, math
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, "..", "..")
RET = os.path.join(RAIZ, "assets", "fractura", "retratos")
JS = os.path.join(RAIZ, "js", "fractura-retratos.js")
js = open(JS, encoding="utf-8").read()
OJO_PNG = dict(re.findall(r'"([a-z\-]+/[a-z_]+)": "#([0-9a-f]{6})"', js[js.index("const OJO_PNG"):js.index("\n", js.index("const OJO_PNG"))]))
AJ = os.path.join(AQUI, "ojos_mano_ajustes.json")
AJUSTES = json.load(open(AJ, encoding="utf-8")) if os.path.exists(AJ) else {}
lum = lambda c: c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11

def buscar(im, col=None):
    im = im.convert("RGBA"); W, H = im.size; p = im.load(); u = H / 76
    cands = []
    for y in range(int(3 * u), int(56 * u)):
        for x in range(W):
            c = p[x, y]
            if c[3] < 200: continue
            L = lum(c)
            if L < 110: continue
            vec = [p[x + dx, y + dy] for dx in range(-int(2 * u) - 1, int(2 * u) + 2) for dy in range(-int(2 * u) - 1, int(2 * u) + 2)
                   if (dx or dy) and 0 <= x + dx < W and 0 <= y + dy < H and p[x + dx, y + dy][3] > 0]
            if len(vec) < 8: continue
            r3 = int(3 * u)                                     # los ojos van dentro de la cabeza: nada transparente cerca
            if sum(1 for dx in range(-r3, r3 + 1) for dy in range(-r3, r3 + 1) if not (0 <= x + dx < W and 0 <= y + dy < H) or p[x + dx, y + dy][3] < 100) > 1: continue
            ls = sorted(lum(v) for v in vec); med = ls[len(ls) // 2]
            sat = max(c[:3]) - min(c[:3])
            s = (L - med) + sat * 0.25
            if col: s += max(0, 60 - sum(abs(c[t] - col[t]) for t in range(3)) / 3)
            if L - med > 45: cands.append((x, y, s))
    grupos = []
    for (x, y, s) in sorted(cands, key=lambda t: -t[2]):
        g = next((g for g in grupos if any(abs(x - a) <= 1.5 * u + 0.5 and abs(y - b) <= 1.5 * u + 0.5 for a, b, _ in g)), None)
        (g.append((x, y, s)) if g else grupos.append([(x, y, s)]))
    gs = [(sum(a for a, _, _ in g) / len(g) + 0.5, sum(b for _, b, _ in g) / len(g) + 0.5, max(s for _, _, s in g), len(g)) for g in grupos if len(g) <= 10 * u * u]
    mejor, puntos = None, -1
    for i in range(len(gs)):
        for j in range(i + 1, len(gs)):
            a, b = gs[i], gs[j]
            if abs(a[1] - b[1]) <= 1.5 * u and 3 * u <= abs(a[0] - b[0]) <= 14 * u:
                pt = a[2] + b[2] - abs(a[1] - b[1]) * 5
                if pt > puntos: mejor, puntos = [a, b], pt
    if mejor is None and gs: mejor = [max(gs, key=lambda g: g[2])]
    return [[round(g[0], 1), round(g[1], 1)] for g in (mejor or [])]

def todos(facs=None):
    out = {}
    for fac in sorted(os.listdir(RET)):
        d = os.path.join(RET, fac)
        if not os.path.isdir(d) or fac == "originales" or (facs and fac not in facs): continue
        for f in sorted(os.listdir(d)):
            if not f.endswith(".png"): continue
            k = fac + "/" + f[:-4]; col = OJO_PNG.get(k)
            out[k] = AJUSTES[k] if k in AJUSTES else buscar(Image.open(os.path.join(d, f)), tuple(int(col[i:i + 2], 16) for i in (0, 2, 4)) if col else None)
    return out

def hojas(out):
    porfac = {}
    for k, v in out.items(): porfac.setdefault(k.split("/")[0], []).append((k.split("/")[1], v))
    for fac, lista in porfac.items():
        E = 4; cols = 8; filas = (len(lista) + cols - 1) // cols
        S = Image.new("RGBA", (cols * (60 * E + 10), filas * (76 * E + 26)), (70, 84, 66, 255)); dr = ImageDraw.Draw(S)
        for i, (k, v) in enumerate(lista):
            im = Image.open(os.path.join(RET, fac, k + ".png")).convert("RGBA"); W, H = im.size
            x0, y0 = (i % cols) * (60 * E + 10), (i // cols) * (76 * E + 26)
            S.alpha_composite(im.resize((60 * E, 76 * E), Image.NEAREST), (x0, y0)); ex, ey = 60 * E / W, 76 * E / H
            for (x, y) in v: dr.ellipse([x0 + x * ex - 8, y0 + y * ey - 8, x0 + x * ex + 8, y0 + y * ey + 8], outline=(255, 40, 40), width=2)
            aj = (fac + "/" + k) in AJUSTES
            dr.text((x0 + 2, y0 + 76 * E + 4), "%s %d%s" % (k, len(v), " (a mano)" if aj else ""), fill=(236, 232, 220))
        S.save(os.path.join(AQUI, "hojas", "ojos2_%s.png" % fac))

if __name__ == "__main__":
    facs = [a for a in sys.argv[1:] if not a.startswith("-")]
    out = todos(facs or None); hojas(out)
    json.dump(out, open(os.path.join(AQUI, "ojos_mano.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    if "--js" in sys.argv:
        linea = "  const OJOS_MANO = " + json.dumps(todos(), ensure_ascii=False, separators=(",", ":")) + ";"
        if "const OJOS_MANO" in js: js2 = re.sub(r"  const OJOS_MANO = .*?;\n", lambda m: linea + "\n", js, count=1)
        else: js2 = js.replace("  const VER_MANO", linea + "\n  const VER_MANO", 1)
        open(JS, "w", encoding="utf-8").write(js2); print("escrito en js")
    print(len(out), "retratos")
