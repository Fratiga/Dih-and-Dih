import os
from PIL import Image, ImageDraw
SP = os.path.dirname(os.path.abspath(__file__))
D = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio\assets\fractura\retratos\caballeros-del-reino"
W, H = 60, 76
MANO = ["guerrero", "cazador", "arcanista", "paladin", "picaro", "caballero", "heraldo", "capellan", "lider", "piquero", "jinete", "jinete_alado", "eco"]
def recorte(arch, i, esc, paso):
    im = Image.open(os.path.join(SP, arch)).convert("RGBA")
    return im.crop((i * paso * esc, 0, i * paso * esc + W * esc, H * esc)).resize((W, H), Image.Resampling.NEAREST)
mio = {cl: recorte("brurland_pixel_x4.png", i, 4, 60) for i, cl in enumerate(MANO)}
mio["cazador"] = recorte("cazador_arco_x6.png", 0, 6, 60)
for i, cl in enumerate(["heraldo", "lider", "caballero", "jinete_alado", "paladin"]): mio[cl] = recorte("con_brazos.png", i, 5, 68)
for i, cl in enumerate(["caballero", "jinete_alado", "paladin"]): mio[cl] = recorte("con_cuello.png", i, 6, 68)
mio["paladin"] = recorte("paladin_oro_x6.png", 0, 6, 60)
mio["jinete"] = recorte("jinete_x6.png", 0, 6, 60)
mio["jinete_alado"] = recorte("grifo_x6.png", 0, 6, 60)
# el fondo de las vistas previas compuestas no es transparente: lo que tiene ese color se toma como vacío
for cl, im in mio.items():
    px = im.load()
    for y in range(H):
        for x in range(W):
            if px[x, y][:3] == (40, 36, 48): px[x, y] = (0, 0, 0, 0)
E = 5
fondo = (40, 36, 48, 255)
hoja = Image.new("RGBA", (3 * (W * E + 10), len(MANO) * (H * E + 30)), (24, 20, 28, 255))
dr = ImageDraw.Draw(hoja)
resumen = []
for f, cl in enumerate(MANO):
    a = mio[cl]; b = Image.open(os.path.join(D, f"{cl}.png")).convert("RGBA")
    pa, pb = a.load(), b.load()
    dif = Image.new("RGBA", (W, H), fondo); pd = dif.load(); n = 0
    for y in range(H):
        for x in range(W):
            ca, cb = pa[x, y], pb[x, y]
            va = ca[3] > 0; vb = cb[3] > 0
            igual = (not va and not vb) or (va and vb and sum(abs(ca[i] - cb[i]) for i in range(3)) < 12)
            if igual: pd[x, y] = (cb[0] // 3, cb[1] // 3, cb[2] // 3, 255) if vb else fondo
            else: n += 1; pd[x, y] = (255, 60, 60, 255) if not vb else (60, 255, 120, 255) if not va else (255, 220, 60, 255)
    resumen.append((cl, n))
    for k, img in enumerate((a, b, dif)):
        base = Image.new("RGBA", (W, H), fondo); base.alpha_composite(img)
        hoja.paste(base.resize((W * E, H * E), Image.Resampling.NEAREST), (k * (W * E + 10), f * (H * E + 30) + 24))
    dr.text((4, f * (H * E + 30) + 4), f"{cl}: {n} pixeles distintos  (izq: mio, centro: tuyo, der: rojo=borrado, verde=nuevo, amarillo=recoloreado)", fill=(233, 226, 207, 255))
hoja.save(os.path.join(SP, "cambios_usuario.png"))
for cl, n in resumen: print(cl, n)
