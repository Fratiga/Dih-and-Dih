"""Retrato de Rykerd desde el dibujo del usuario (26-dic-2026). Está dibujado a 156×200 píxeles (2,6 veces un retrato
de 60×76) y llega ampliado unas 5,85 veces y suavizado: se vuelve a 156×200 tomando en cada celda la mediana de su parte
central (sin los bordes, donde se mezclan colores). El juego lo trata como pixel art a su tamaño (alto <= 200).
Uso: python rykerd_desde_dibujo.py <imagen>"""
import sys, os, statistics
from PIL import Image
src = Image.open(sys.argv[1]).convert("RGB"); W, H = src.size; px = src.load()
AW, AH = 156, 200
out = Image.new("RGBA", (AW, AH)); po = out.load()
for j in range(AH):
    for i in range(AW):
        x0, x1 = i * W / AW, (i + 1) * W / AW; y0, y1 = j * H / AH, (j + 1) * H / AH
        m = 0.3
        xs = range(int(x0 + (x1 - x0) * m), int(x1 - (x1 - x0) * m) + 1); ys = range(int(y0 + (y1 - y0) * m), int(y1 - (y1 - y0) * m) + 1)
        cols = [px[min(x, W - 1), min(y, H - 1)] for y in ys for x in xs]
        po[i, j] = tuple(int(statistics.median(c[k] for c in cols)) for k in range(3)) + (255,)
aqui = os.path.dirname(os.path.abspath(__file__))
dest = os.path.join(aqui, "..", "..", "assets", "fractura", "retratos", "heroes", "rykerd.png")
ver = os.path.join(aqui, "versiones", "heroes", "rykerd"); os.makedirs(ver, exist_ok=True)
n = len([f for f in os.listdir(ver) if f.endswith(".png")])
out.save(os.path.join(ver, "%02d_dibujo_usuario_26dic.png" % n)); out.save(dest)
src.save(os.path.join(ver, "dibujo_usuario_26dic_original.png"))
print("ok", dest)
