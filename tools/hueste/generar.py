"""Genera las figuras de La Hueste de los Dados.
  python tools/hueste/generar.py            hoja de revisión ampliada (tools/hueste/hojas/)
  python tools/hueste/generar.py --exportar atlas para el juego: assets/hueste/figuras.png + figuras.json
Cada figura se exporta con su caja; el juego las ancla por el centro de la base."""
import os, sys, json
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from PIL import Image, ImageDraw
import comun
comun.PAL.update({"K": (150, 82, 54), "M": (96, 52, 36), "J": (176, 96, 64)})
from figuras_hueste import FIGURAS as F1
try:
    from figuras_enemigos import FIGURAS as F2
except ImportError:
    F2 = {}
FIGURAS = {**F1, **F2}
RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))


def hoja(nombres, archivo, E=5, cols=9):
    ims = [(n, FIGURAS[n]().imagen()) for n in nombres]
    cw = max(i.width for _, i in ims) * E + 12
    ch = max(i.height for _, i in ims) * E + 26
    filas = (len(ims) + cols - 1) // cols
    H = Image.new("RGBA", (cw * cols, ch * filas), (42, 40, 56, 255))
    d = ImageDraw.Draw(H)
    for k, (n, im) in enumerate(ims):
        x0, y0 = (k % cols) * cw + 6, (k // cols) * ch + 4
        d.text((x0, y0), n, fill=(233, 226, 207, 255))
        b = im.resize((im.width * E, im.height * E), Image.Resampling.NEAREST)
        d.ellipse((x0 + b.width // 2 - 9 * E // 2, y0 + 16 + ch - 30 - 3 * E // 2 + 2, x0 + b.width // 2 + 9 * E // 2, y0 + 16 + ch - 30 + 3 * E // 2 + 2), fill=(24, 22, 32, 255))
        H.alpha_composite(b, (x0, y0 + 16 + (ch - 30 - b.height)))
    os.makedirs(os.path.join(AQUI, "hojas"), exist_ok=True)
    H.save(os.path.join(AQUI, "hojas", archivo))
    print("hoja", archivo, H.size)


def exportar():
    ims = {n: f().imagen() for n, f in FIGURAS.items()}
    # estantería simple: filas de altura fija
    ancho = 1024
    x = y = 0
    fila_h = 0
    pos = {}
    for n in sorted(ims, key=lambda k: -ims[k].height):
        im = ims[n]
        if x + im.width + 2 > ancho:
            x = 0; y += fila_h + 2; fila_h = 0
        pos[n] = (x, y, im.width, im.height)
        x += im.width + 2
        fila_h = max(fila_h, im.height)
    atlas = Image.new("RGBA", (ancho, y + fila_h), (0, 0, 0, 0))
    for n, (px, py, w, h) in pos.items(): atlas.alpha_composite(ims[n], (px, py))
    dest = os.path.join(RAIZ, "assets", "hueste")
    os.makedirs(dest, exist_ok=True)
    atlas.save(os.path.join(dest, "figuras.png"), optimize=True)
    with open(os.path.join(dest, "figuras.json"), "w", encoding="utf-8") as f:
        json.dump({n: list(v) for n, v in sorted(pos.items())}, f, separators=(",", ":"))
    print("atlas", atlas.size, len(pos), "figuras")


if __name__ == "__main__":
    if "--exportar" in sys.argv:
        exportar()
    else:
        pedidas = [a for a in sys.argv[1:] if not a.startswith("-")]
        if pedidas: hoja(pedidas, "prueba.png", E=8, cols=6)
        else:
            hoja(list(F1), "hueste.png")
            if F2: hoja(list(F2), "enemigos.png")
