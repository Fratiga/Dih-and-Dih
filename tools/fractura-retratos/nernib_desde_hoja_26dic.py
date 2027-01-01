"""Las hojas de Nernib del usuario (26-dic-2026, retoques-de-una-vez/nernib/hoja_usuario_26dic_<n>.webp): tres filas,
cinco, cinco y tres, con el nombre debajo y el título arriba. Por pedido del usuario: de la hoja 1, todos menos el
Espectro de éter (se queda el que había), el Artificiero gnomo (de la hoja 3, el del cañón) y el Forjado (de la hoja 2).
Se pasan a PNG de 60 x 76 y se limpian como Seosan y Balutia (seosan_desde_hoja_26dic.py), con los ojos del color
exacto de cada tropa.
Uso: python nernib_desde_hoja_26dic.py [clase ...] [--assets]   (sin --assets escribe en retoques-de-una-vez/nernib/dibujo_26dic/)"""
import os, sys, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import seosan_desde_hoja_26dic as S
import numpy as np
from PIL import Image
A_ASSETS = "--assets" in sys.argv
TRABAJO = os.path.join(AQUI, "retoques-de-una-vez", "nernib", "dibujo_26dic")
HOJA = lambda n: os.path.join(AQUI, "retoques-de-una-vez", "nernib", "hoja_usuario_26dic_%d.webp" % n)
ORDEN = [["arcanista", "automata", "carro", "cazador", "eco"],
         ["guerrero", "jinete", "lider", "mecanico", "paladin"],
         ["picaro", "piquero", "volador"]]
DE_HOJA = {k: 1 for k in sum(ORDEN, [])}; DE_HOJA.update({"paladin": 2, "arcanista": 3}); del DE_HOJA["eco"]
BORDE_ABAJO = [272, 573, 861]
TOPE_ARRIBA = [0, 300, 600]
BORRAR_TEXTO = [(0, 30, 0, 230), (274, 303, 0, 1200), (575, 604, 0, 1200)]   # el título y los nombres: (y0, y1, x0, x1)
TODAS = list(DE_HOJA)
S.OJO = {k: (159, 226, 255) for k in TODAS}; S.OJO.update({"automata": (255, 210, 122), "carro": (255, 176, 96)})
S.OJOS = {k: [] for k in TODAS}            # las lentes de las gafas (en el retrato pequeño quedan grisáceas): del color que brilla
S.OJOS.update({"arcanista": [(29, 33), (30, 34), (38, 33), (39, 34)], "automata": [(23, 28), (24, 28), (33, 29), (34, 29)],
               "carro": [(27, 37), (28, 37), (32, 37), (33, 37)], "cazador": [(23, 34), (24, 33), (31, 34), (32, 34)],
               "guerrero": [(32, 30), (32, 31)], "jinete": [(21, 28), (22, 28), (29, 28), (30, 28)], "lider": [(33, 35), (34, 35)],
               "mecanico": [(26, 32), (26, 33), (34, 32), (35, 32)], "paladin": [(29, 29), (30, 29)],
               "piquero": [(22, 34), (23, 34), (22, 35), (23, 35)], "volador": [(26, 35), (27, 35), (35, 35), (36, 35)]})
# el Explorador mecánico conserva su ojo grande como lo pintó
S.TOL_BG = {k: -1 for k in TODAS}
S.HUECO_MIN = {k: 6 for k in ("picaro", "volador", "arcanista", "carro")}   # el fondo atrapado entre patas, alas, bobinas y ruedas
S.TOL_HUECO = {"picaro": 12, "volador": 12, "arcanista": 6, "carro": 6}
S.TOL_HALO = {k: 12 for k in TODAS}; S.BG_FIJO = (62, 74, 61)

def pasar(pedidos):
    from compania_desde_hoja import celdas, W as W_, H as H_
    from scipy import ndimage
    hojas = {}
    for fila, claves in enumerate(ORDEN):
        for k, clave in enumerate(claves):
            if clave not in DE_HOJA or (pedidos and clave not in pedidos): continue
            n = DE_HOJA[clave]
            if n not in hojas:
                a = np.asarray(Image.open(HOJA(n)).convert("RGB")).astype(int).copy()
                bg = tuple(int(v) for v in np.median(a[-4:].reshape(-1, 3), 0))
                for (y0, y1, x0, x1) in BORRAR_TEXTO:
                    caja = a[y0:y1, x0:x1]; claro = (caja.max(2) > 120) & (caja.max(2) - caja.min(2) < 45)
                    caja[ndimage.binary_dilation(claro, iterations=2)] = bg
                hojas[n] = (a, bg, np.abs(a - np.array(bg)).max(2) > 18)
            a, bg, m = hojas[n]
            xc = 125 + 237.5 * k; x0, x1 = int(xc - 116), int(xc + 116)
            yb = BORDE_ABAJO[fila]; yt = TOPE_ARRIBA[fila]
            cols = np.where(m[yt:yb + 1, x0:x1 + 1].any(0))[0]; xa, xb = x0 + int(cols[0]), x0 + int(cols[-1])
            cel, fon, px, py = celdas(a, xa, xb, max(yt, yb - int(77 * 3.8)), yb, bg)
            if abs(py - px) / px > 0.08:              # el periodo vertical salió mal (el píxel es cuadrado): se repite con el horizontal
                os.environ["PX_FIJO"] = "%.3f" % px
                try: cel, fon, px, py = celdas(a, xa, xb, max(yt, yb - int(77 * 3.8)), yb, bg)
                finally: del os.environ["PX_FIJO"]
            out = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); o = out.load(); h, w = cel.shape[:2]; dx = (w - W_) // 2
            for j in range(H_):
                for i in range(W_):
                    cj, ci = h - H_ + j, i + dx
                    if 0 <= cj < h and 0 <= ci < w and not fon[cj, ci]: o[i, j] = tuple(int(v) for v in cel[cj, ci]) + (255,)
            ruta = os.path.join(TRABAJO, "nernib", clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True); out.save(ruta)
            print("%-11s hoja %d, píxel %.2f x %.2f, %d x %d celdas" % (clave, n, px, py, w, h))

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")]
    pasar(pedidos)
    for clave in TODAS:
        if pedidos and clave not in pedidos: continue
        ruta = os.path.join(TRABAJO, "nernib", clave + ".png")
        c, n = S.limpiar(ruta, clave); print("  %-11s %d píxeles sueltos de dentro corregidos, %d de ojos" % (clave, c, n))
        if A_ASSETS:
            ver = os.path.join(AQUI, "versiones", "nernib", clave); os.makedirs(ver, exist_ok=True)
            dest = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "nernib", clave + ".png")
            shutil.copy(ruta, os.path.join(ver, "01_hoja_usuario_26dic.png")); shutil.copy(ruta, dest)
