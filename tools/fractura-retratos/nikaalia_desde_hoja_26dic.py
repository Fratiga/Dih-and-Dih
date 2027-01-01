"""La hoja de Nikaalia del usuario (26-dic-2026, retoques-de-una-vez/nikaalia/hoja_usuario_26dic.webp): dos filas de seis
con el nombre debajo. Los de la fila de arriba vienen de cuerpo más entero y más altos que un retrato (pedido del usuario:
recortar donde haga falta para que se lean bien): se encuadran desde la cabeza y se recorta lo que sobra por abajo. Los
de abajo son bustos y se apoyan en el borde de abajo, como siempre. Luego se limpia igual que Seosan, Balutia y Nernib
(seosan_desde_hoja_26dic.py) y los ojos toman el color exacto de cada tropa.
Uso: python nikaalia_desde_hoja_26dic.py [clase ...] [--assets]   (sin --assets escribe en retoques-de-una-vez/nikaalia/dibujo_26dic/)"""
import os, sys, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import seosan_desde_hoja_26dic as S
import numpy as np
from PIL import Image
A_ASSETS = "--assets" in sys.argv
TRABAJO = os.path.join(AQUI, "retoques-de-una-vez", "nikaalia", "dibujo_26dic")
HOJA = os.path.join(AQUI, "retoques-de-una-vez", "nikaalia", "hoja_usuario_26dic.webp")
ORDEN = [["guerrero", "piquero", "paladin", "picaro", "cazador", "arcanista"],
         ["matasanos", "sicario", "capo", "lider", "jinete", "volador"]]
FRANJA = [(0, 350), (375, 730)]
ARRIBA_AIRE = {}
# los de arriba vienen con el final del dibujo (manos colgando, el maletín, las piernas del Sicario agachado): se cortan en
# recto a la altura del pecho o la cintura (y de la hoja) y el corte va al borde de abajo del retrato, como un busto
CORTE = {"guerrero": 296, "piquero": 300, "paladin": 296, "picaro": 265, "cazador": 300, "arcanista": 300}       # cuántas filas por encima de lo más alto empieza el cuadro (la vara sube mucho: se corta su punta)
TODAS = sum(ORDEN, [])
S.OJO = {k: (255, 154, 90) for k in TODAS}
S.OJO.update({"arcanista": (192, 138, 255), "capo": (255, 210, 122), "sicario": (255, 210, 122), "lider": (255, 210, 122), "matasanos": (155, 232, 255), "volador": (255, 74, 74)})
S.OJOS = {"guerrero": [(23, 19), (24, 19), (25, 19), (32, 19), (33, 19), (34, 19)], "piquero": [(24, 13), (24, 14), (32, 13), (32, 14)],
          "paladin": [(26, 14), (34, 14), (35, 14)], "picaro": [(26, 20), (27, 21), (28, 21), (34, 21), (35, 21)], "cazador": [(32, 18), (33, 18)],
          "arcanista": [(24, 17), (25, 17), (32, 17), (24, 18), (25, 18), (32, 18), (33, 18)], "matasanos": [(23, 25), (24, 25), (31, 25), (32, 25)],
          "sicario": [(25, 22), (26, 22), (27, 22), (36, 22)], "capo": [(24, 19), (25, 19), (26, 19), (35, 19)],
          "lider": [(25, 22), (26, 22), (27, 22), (35, 22), (36, 22), (37, 22)], "jinete": [(17, 18), (25, 18)],
          "volador": [(20, 33), (21, 33), (36, 33), (37, 33)]}
S.TOL_BG = {k: -1 for k in TODAS}; S.HUECO_MIN = {}; S.TOL_HUECO = {}
S.TOL_HALO = {k: 12 for k in TODAS}; S.BG_FIJO = (67, 79, 59)

OJOS_FIJOS = {"matasanos", "volador"}     # sus ojos no se distinguen por el color: van a mano
def ojos_por_color(ruta, oc):
    """los ojos de la hoja: los píxeles claros cercanos al color de ojo de la tropa, en la mitad de arriba"""
    p = Image.open(ruta).convert("RGBA").load()
    return [(x, y) for y in range(4, 50) for x in range(60) if p[x, y][3] and max(p[x, y][:3]) > 150 and sum(abs(p[x, y][t] - oc[t]) for t in range(3)) < 110]

def pasar(pedidos):
    from compania_desde_hoja import celdas, W as W_, H as H_
    a = np.asarray(Image.open(HOJA).convert("RGB")).astype(int)
    bg = tuple(int(v) for v in np.median(a[:4].reshape(-1, 3), 0)); m = np.abs(a - np.array(bg)).max(2) > 18
    for fila, claves in enumerate(ORDEN):
        ya, yz = FRANJA[fila]
        for k, clave in enumerate(claves):
            if pedidos and clave not in pedidos: continue
            xc = 119 + 227.2 * k; x0, x1 = int(xc - 112), int(xc + 112)
            filas = np.where(m[ya:yz, x0:x1 + 1].any(1))[0]; top, bot = ya + int(filas[0]), ya + int(filas[-1])
            if clave in CORTE: bot = CORTE[clave]                    # el corte recto del busto
            cols = np.where(m[ya:yz, x0:x1 + 1].any(0))[0]; xa, xb = x0 + int(cols[0]), x0 + int(cols[-1])
            cel, fon, px, py = celdas(a, xa, xb, top, bot, bg)
            if abs(py - px) / px > 0.08:
                os.environ["PX_FIJO"] = "%.3f" % px
                try: cel, fon, px, py = celdas(a, xa, xb, top, bot, bg)
                finally: del os.environ["PX_FIJO"]
            h, w = cel.shape[:2]; dx = (w - W_) // 2
            # más alto que el retrato: desde arriba, con una fila de aire, y se recorta lo de abajo; si cabe, apoyado abajo
            y0c = (h - H_) if clave in CORTE else (-ARRIBA_AIRE[clave] if clave in ARRIBA_AIRE else (-1 if h > H_ else h - H_))
            out = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); o = out.load()
            for j in range(H_):
                for i in range(W_):
                    cj, ci = y0c + j, i + dx
                    if 0 <= cj < h and 0 <= ci < w and not fon[cj, ci]: o[i, j] = tuple(int(v) for v in cel[cj, ci]) + (255,)
            ruta = os.path.join(TRABAJO, "nikaalia", clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True); out.save(ruta)
            print("%-10s píxel %.2f x %.2f, %d x %d celdas, cuadro desde la fila %d" % (clave, px, py, w, h, y0c))

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")]
    pasar(pedidos)
    for clave in TODAS:
        if pedidos and clave not in pedidos: continue
        ruta = os.path.join(TRABAJO, "nikaalia", clave + ".png")
        if clave not in OJOS_FIJOS: S.OJOS[clave] = ojos_por_color(ruta, S.OJO[clave])
        c, n = S.limpiar(ruta, clave); print("  %-10s %d píxeles sueltos de dentro corregidos, %d de ojos" % (clave, c, n))
        if A_ASSETS:
            ver = os.path.join(AQUI, "versiones", "nikaalia", clave); os.makedirs(ver, exist_ok=True)
            dest = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "nikaalia", clave + ".png")
            shutil.copy(ruta, os.path.join(ver, "01_hoja_usuario_26dic.png")); shutil.copy(ruta, dest)
