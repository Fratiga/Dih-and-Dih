"""Pasa a pixel art de 60 × 76 las figuras de una facción (y sus héroes).
Uso: python pixelar_faccion.py <facción> <figuras.json> [nombre de la hoja]
- Paleta común de 30 colores para toda la tanda, contraste algo más alto, contorno oscuro.
- Ojos con el color exacto de cada tropa (el juego los hace brillar).
- Brazos si la hombrera acaba en el aire; cuello si la cabeza flota.
Escribe en assets/fractura/retratos/<facción>/<clase>.png y assets/fractura/retratos/heroes/<id>.png"""
import json, base64, io, os, sys
from collections import Counter
from PIL import Image, ImageEnhance, ImageDraw
SP = os.path.dirname(os.path.abspath(__file__))
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
fac, arch = sys.argv[1], sys.argv[2]
hoja_nombre = sys.argv[3] if len(sys.argv) > 3 else f"{fac}_pixel.png"
W, H = 60, 76
CONTORNO = (20, 15, 20, 255)
def hexrgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def aj(c, d): return tuple(max(0, min(255, v + d)) for v in c[:3]) + (255,)
def cerca(c, o, t=48): return sum(abs(c[i] - o[i]) for i in range(3)) < t

datos = json.load(open(arch))
piezas = {}
for k, d in datos.items():
    im = Image.open(io.BytesIO(base64.b64decode(d["png"].split(",")[1]))).convert("RGBA")
    a = im.getchannel("A")
    rgb = ImageEnhance.Contrast(im.convert("RGB")).enhance(1.28)
    rgb = ImageEnhance.Color(rgb).enhance(1.1)
    rgb = Image.eval(rgb, lambda v: int(255 * (v / 255) ** 1.12))       # sombras algo más hondas
    im = rgb.convert("RGBA"); im.putalpha(a)
    pq = im.resize((W, H), Image.Resampling.BOX)
    ojos = [(e["x"] / 5, e["y"] / 5, max(1, round(e["rx"] * 0.62 * 2 / 5))) for e in d["ojos"]]
    col = hexrgb(d["ojos"][0]["col"]) if d["ojos"] else (255, 207, 106)
    piezas[k] = [pq, ojos, col]
# alfa duro
for k, (im, _, _o) in piezas.items():
    px = im.load(); n = sum(1 for y in range(H) for x in range(W) if px[x, y][3] >= 110)
    tope = 110 if n > 600 else 35
    for y in range(H):
        for x in range(W):
            r, g, b, al = px[x, y]
            px[x, y] = (r, g, b, 255) if al >= tope else (0, 0, 0, 0)
# paleta común
todos = [p[:3] for im, _, _o in piezas.values() for p in im.get_flattened_data() if p[3]]
tira = Image.new("RGB", (len(todos), 1)); tira.putdata(todos)
paleta = tira.quantize(colors=30, method=Image.Quantize.MEDIANCUT)

def brazos(px, notas):
    op = lambda x, y: px[x, y][3] > 0
    def tramo(y):
        a = b = W // 2
        if not op(a, y): return 0
        while a > 0 and op(a - 1, y): a -= 1
        while b < W - 1 and op(b + 1, y): b += 1
        return b - a + 1
    anchas = [y for y in range(30, H) if tramo(y) >= W * 0.8]
    if not anchas: return
    arriba = anchas[0]
    fila = [x for x in range(W) if op(x, H - 1)]
    if not fila: return
    # hombrera que acaba en el aire: arriba se llega al borde, abajo no hay nada a los lados
    if not (op(3, arriba + 4) and op(W - 4, arriba + 4) and not op(3, H - 1) and not op(W - 4, H - 1) and min(fila) > 6 and max(fila) < W - 7): return
    pie = arriba + 13
    for lado in (-1, 1):
        tx = min(fila) if lado < 0 else max(fila)
        xa, xb = (tx - 10, tx - 1) if lado < 0 else (tx + 1, tx + 10)
        fuera = (lambda x: x < tx) if lado < 0 else (lambda x: x > tx)
        cuenta = Counter(px[x, y] for y in range(arriba + 1, pie - 1) for x in range(xa, xb + 1) if px[x, y][3] and px[x, y][:3] != CONTORNO[:3])
        metal = cuenta.most_common(1)[0][0] if cuenta else (140, 150, 160, 255)
        luz, sombra, oscuro = aj(metal, 34), aj(metal, -30), aj(metal, -60)
        for y in range(pie, H):
            for x in range(W):
                if fuera(x): px[x, y] = (0, 0, 0, 0)
        nuevos = set()
        for y in range(pie, H):
            k = y - pie
            if k <= 9: a0, a1 = xa, xb
            elif k <= 14: a0, a1 = (xa - 1, xb) if lado < 0 else (xa, xb + 1)
            else: a0, a1 = (xa + 1, xb) if lado < 0 else (xa, xb - 1)
            for x in range(a0, a1 + 1):
                if not (0 <= x < W): continue
                i = x - a0; n = a1 - a0
                c = luz if i <= 1 else sombra if i >= n - 1 else metal
                if k <= 9 and k in (3, 7): c = sombra
                if 10 <= k <= 14: c = oscuro if k in (10, 14) else (luz if i <= n // 2 else metal)
                px[x, y] = c; nuevos.add((x, y))
        for (x, y) in list(nuevos):
            for dx, dy in ((1, 0), (-1, 0), (0, 1)):
                qx, qy = x + dx, y + dy
                if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONTORNO
        for y in range(pie, H):
            s = xb if lado < 0 else xa
            if 0 <= s < W: px[s, y] = CONTORNO
        for x in range(W):
            if fuera(x) and op(x, pie - 1): px[x, pie - 1] = CONTORNO
    notas.append("brazos")

def cuello(px, notas):
    op = lambda x, y: px[x, y][3] > 0
    y = 0
    while y < H and not op(30, y): y += 1
    while y < H and op(30, y): y += 1
    fin = y
    while y < H and not op(30, y): y += 1
    cuerpo = y
    if fin >= H or cuerpo >= H or cuerpo == fin: return
    cuenta = Counter(px[x, yy] for yy in range(max(0, fin - 8), fin) for x in range(22, 38) if px[x, yy][3] and px[x, yy][:3] != CONTORNO[:3])   # del mismo material que la cabeza
    base = cuenta.most_common(1)[0][0] if cuenta else (74, 78, 90, 255)
    c1, c2 = aj(base, -40), aj(base, -70)
    nuevos = set()
    for yy in range(fin - 9, cuerpo + 2):
        f = (yy - (fin - 9)) / max(1, cuerpo + 1 - (fin - 9)); m = 6 + f * 3
        for x in range(int(round(29.5 - m)), int(round(29.5 + m)) + 1):
            if 0 <= x < W and 0 <= yy < H and not op(x, yy):
                px[x, yy] = c1 if (x + yy) % 2 else c2; nuevos.add((x, yy))
    for (x, yy) in list(nuevos):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, yy + dy
            if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONTORNO
    notas.append("cuello")

salidas = []
for k, (im, ojos, OJO) in piezas.items():
    q = im.convert("RGB").quantize(palette=paleta, dither=Image.Dither.NONE).convert("RGB")
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); po = out.load(); pq = q.load(); pi = im.load()
    for y in range(H):
        for x in range(W):
            if pi[x, y][3]:
                c = pq[x, y]
                if cerca(c, OJO): c = tuple(max(0, v - 55) for v in c)
                po[x, y] = c + (255,)
    # píxeles sueltos: si un píxel está rodeado de otro color, toma ese (sin tocar el contorno)
    copia = out.copy(); pc = copia.load()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            c0 = pc[x, y]
            if not c0[3]: continue
            vec = [pc[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy]
            if sum(1 for v in vec if v == c0) <= 1:
                cnt = Counter(v for v in vec if v[3] and v[:3] != CONTORNO[:3])
                if cnt:
                    v, nn = cnt.most_common(1)[0]
                    if nn >= 5 and not cerca(v, OJO): po[x, y] = v
    borde = [(x, y) for y in range(H) for x in range(W) if po[x, y][3] == 0 and any(0 <= x + dx < W and 0 <= y + dy < H and po[x + dx, y + dy][3] and po[x + dx, y + dy][:3] != CONTORNO[:3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in borde: po[x, y] = CONTORNO
    notas = []
    cuello(po, notas)
    brazos(po, notas)
    medio = sum(e[0] for e in ojos) / len(ojos) if ojos else 30
    for ex, ey, an in ojos:
        y = int(ey); x0 = int(round(ex - an / 2))
        for x in range(x0, x0 + an):
            if 0 <= x < W and 0 <= y < H: po[x, y] = OJO + (255,)
        if len(ojos) >= 2:
            dentro = x0 + an if ex < medio else x0 - 1                 # el extremo de dentro baja un píxel
            if 0 <= dentro < W and 0 <= y + 1 < H: po[dentro, y + 1] = OJO + (255,)
            fuera = x0 - 1 if ex < medio else x0 + an                   # y encima del de fuera, la sombra del ceño
            if 0 <= fuera < W and 0 <= y - 1 < H and po[fuera, y - 1][3]: po[fuera, y - 1] = tuple(int(v * 0.5) for v in po[fuera, y - 1][:3]) + (255,)
    if k.startswith("heroe:"): dest = os.path.join(RAIZ, "assets", "fractura", "retratos", "heroes", k.split(":")[1] + ".png")
    else: dest = os.path.join(RAIZ, "assets", "fractura", "retratos", fac, k + ".png")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    out.save(dest); salidas.append((k, out)); print(k, "->", os.path.relpath(dest, RAIZ), " ".join(notas))
hoja = Image.new("RGBA", ((W + 8) * len(salidas), H + 14), (40, 36, 48, 255))
dr = ImageDraw.Draw(hoja)
for i, (k, im) in enumerate(salidas):
    hoja.paste(im, (i * (W + 8), 14), im); dr.text((i * (W + 8) + 1, 1), k.replace("heroe:", "")[:10], fill=(233, 226, 207, 255))
hoja.resize((hoja.width * 4, hoja.height * 4), Image.Resampling.NEAREST).save(os.path.join(SP, hoja_nombre))
