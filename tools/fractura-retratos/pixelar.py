import json, base64, io, os, shutil
from PIL import Image
SP = os.path.dirname(os.path.abspath(__file__))
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
DEST = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino")
ORIG = os.path.join(RAIZ, "assets", "fractura", "retratos", "originales")
os.makedirs(DEST, exist_ok=True); os.makedirs(ORIG, exist_ok=True)
W, H = 60, 76
OJO = (255, 207, 106)
CONTORNO = (20, 15, 20)

datos = json.load(open(os.path.join(SP, "figuras.json")))
piezas = {}   # clase -> (imagen RGBA 60x76, ojos [(x, y, ancho)])
for cl, d in datos.items():
    im = Image.open(io.BytesIO(base64.b64decode(d["png"].split(",")[1]))).convert("RGBA")
    pq = im.resize((W, H), Image.Resampling.BOX)
    ojos = [(e["x"] / 5, e["y"] / 5, max(1, round(e["rx"] * 0.62 * 2 / 5))) for e in d["ojos"]]
    piezas[cl] = (pq, ojos)

# El miliciano dibujado por el usuario: se guarda el original aparte y se pasa a 60 × 76
mil = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino-guerrero.png")
if os.path.exists(mil):
    shutil.move(mil, os.path.join(ORIG, "caballeros-del-reino-guerrero.png"))
om = Image.open(os.path.join(ORIG, "caballeros-del-reino-guerrero.png")).convert("RGBA")
k = H / om.height; nw = round(om.width * k)
pm = Image.new("RGBA", (W, H), (0, 0, 0, 0)); pm.paste(om.resize((nw, H), Image.Resampling.BOX), ((W - nw) // 2, 0))
piezas["guerrero"] = (pm, [((W - nw) // 2 + 267 * k, 314 * k, 1), ((W - nw) // 2 + 323 * k, 314 * k, 1)])

# Alfa duro: cada píxel o se ve entero o no se ve
for cl, (im, _) in piezas.items():
    px = im.load(); n = sum(1 for y in range(H) for x in range(W) if px[x, y][3] >= 110)
    tope = 110 if n > 600 else 35   # el Eco es medio transparente: se le baja el umbral
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255) if a >= tope else (0, 0, 0, 0)

# Una paleta común para todo Brurland
todos = [p[:3] for im, _ in piezas.values() for p in im.getdata() if p[3]]
tira = Image.new("RGB", (len(todos), 1)); tira.putdata(todos)
paleta = tira.quantize(colors=30, method=Image.Quantize.MEDIANCUT)

def cerca_ojo(c): return abs(c[0] - OJO[0]) + abs(c[1] - OJO[1]) + abs(c[2] - OJO[2]) < 48

hoja = Image.new("RGBA", (W * len(piezas), H), (0, 0, 0, 0))
for i, (cl, (im, ojos)) in enumerate(piezas.items()):
    q = im.convert("RGB").quantize(palette=paleta, dither=Image.Dither.NONE).convert("RGB")
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); po = out.load(); pq = q.load(); pi = im.load()
    for y in range(H):
        for x in range(W):
            if pi[x, y][3]:
                c = pq[x, y]
                if cerca_ojo(c): c = (c[0] - 60, c[1] - 50, c[2] - 30)   # nada que no sea ojo puede parecer un ojo
                po[x, y] = c + (255,)
    # contorno oscuro alrededor de la silueta
    borde = [(x, y) for y in range(H) for x in range(W) if po[x, y][3] == 0 and any(0 <= x + dx < W and 0 <= y + dy < H and po[x + dx, y + dy][3] and po[x + dx, y + dy][:3] != CONTORNO for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in borde: po[x, y] = CONTORNO + (255,)
    # ojos: el color que el juego reconoce
    for ex, ey, an in ojos:
        y = int(ey); x0 = int(round(ex - an / 2))
        for x in range(x0, x0 + an):
            if 0 <= x < W and 0 <= y < H: po[x, y] = OJO + (255,)
    out.save(os.path.join(DEST, f"{cl}.png"))
    hoja.paste(out, (i * W, 0))
hoja.resize((hoja.width * 4, H * 4), Image.Resampling.NEAREST).save(os.path.join(SP, "brurland_pixel_x4.png"))
print("hecho", len(piezas))
