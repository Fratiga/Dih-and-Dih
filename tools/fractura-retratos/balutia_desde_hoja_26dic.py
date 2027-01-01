"""La hoja de Balutia del usuario (26-dic-2026, retoques-de-una-vez/balutia/hoja_usuario_26dic.webp): tres filas, seis,
seis y uno, con el nombre debajo; ya viene coloreada por él. Se pasa a PNG de 60 x 76 y se limpia igual que la de Seosan
(seosan_desde_hoja_26dic.py: fondo verde fuera, motas, píxeles que sobresalen solos y píxeles aislados de dentro), con
los ojos del color exacto de cada tropa. Al Équite se le pone el caballo estándar (el de los Caballeros del Reino, como en
las demás facciones) con balutia_caballo.py.
Uso: python balutia_desde_hoja_26dic.py [clase ...] [--assets]   (sin --assets escribe en retoques-de-una-vez/balutia/dibujo_26dic/)"""
import os, sys, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import seosan_desde_hoja_26dic as S
H = S.H
A_ASSETS = "--assets" in sys.argv
TRABAJO = os.path.join(AQUI, "retoques-de-una-vez", "balutia", "dibujo_26dic")
H.DEST = TRABAJO
H.HOJA = os.path.join(AQUI, "retoques-de-una-vez", "balutia", "hoja_usuario_26dic.webp")
H.CARPETA = "balutia"
H.ORDEN = [["arcanista", "catafracto", "cazador", "condenado", "eco", "escorpion"],
           ["guerrero", "jinete", "lider", "medicus", "paladin", "picaro"],
           ["piquero"]]
TODAS = sum(H.ORDEN, [])
H.OJO = {k: (255, 208, 138) for k in TODAS}; H.SIN_OJOS = set(TODAS)
H.TOL_FONDO = {}; H.MOTA_MIN = {k: 25 for k in TODAS}
S.OJO = {k: (255, 208, 138) for k in TODAS}; S.OJO.update({"arcanista": (255, 176, 96), "eco": (255, 240, 192)})
S.OJOS = {k: [] for k in TODAS}
S.OJOS.update({"arcanista": [(25, 32), (26, 32), (32, 32), (33, 32)], "cazador": [(25, 37), (31, 37), (32, 37), (33, 37)],
               "condenado": [(31, 35), (32, 35)], "eco": [(26, 31), (32, 31)], "escorpion": [(26, 24), (27, 24), (34, 24), (35, 24)],
               "guerrero": [(25, 32), (26, 32), (33, 32), (34, 32)], "jinete": [(15, 32), (16, 32), (23, 32), (24, 32)],
               "lider": [(25, 32), (26, 32), (34, 32), (35, 32)], "medicus": [(25, 33), (36, 32), (36, 33)],
               "paladin": [(25, 34), (26, 34), (33, 34), (34, 34)], "picaro": [(26, 33), (27, 33), (27, 34), (34, 34), (35, 33)],
               "piquero": [(24, 42), (25, 42), (26, 42), (33, 42), (34, 42)]})   # el Catafracto lleva máscara, sin ojos que brillen
S.TOL_BG = {k: -1 for k in TODAS}         # el fondo ya lo quita la conversión: este verde oscuro se parece a los marrones
S.HUECO_MIN = {"cazador": 6}; S.TOL_HUECO = {"cazador": 12}   # el fondo entre el brazo alzado y la cabeza del Auxiliar
VERDOSO = {"eco"}                          # sin nada verde: los píxeles verdosos del borde son mezcla con el fondo
S.TOL_HALO = {k: 12 for k in TODAS}
S.BG_FIJO = (60, 73, 50)                    # el verde del fondo de la hoja        # los puntitos verdes del halo del fondo en los bordes

# En esta hoja las filas y las columnas se tocan (la antorcha con el estandarte, los nombres con la fila de abajo), así
# que cada retrato se corta en una caja fija: seis columnas a paso de 217,7 px y tres franjas de filas
FRANJAS = [(0, 274), (274, 546), (546, 816)]
BORDE_ABAJO = [270, 540, 786]                # el borde recto de abajo de los retratos de cada fila (debajo va el nombre)
TOPE_ARRIBA = [0, 274, 546]
# los nombres de las filas de arriba se borran antes (el texto claro dentro de su recuadro): el penacho y la lanza del
# Pretoriano suben hasta la altura del nombre del Eco. (fila de debajo, columna) -> filas del nombre; el del Condenado,
# a dos líneas
NOMBRES = {1: (272, 300), 2: (543, 570)}
NOMBRE_ALTO = {(1, 3): (272, 322)}
TOPE_CELDA = {}
RESPETAR = [(1, 1052, 1076), (2, 174, 200)]   # (fila, x0, x1): la lanza del Pretoriano y la del Triario
def pasar(pedidos):
    import numpy as np
    from PIL import Image
    from compania_desde_hoja import celdas, W as W_, H as H_
    a = np.asarray(Image.open(H.HOJA).convert("RGB")).astype(int)
    bg = tuple(int(v) for v in np.median(a[:4].reshape(-1, 3), 0))
    from scipy import ndimage
    for fila_abajo, (y0n, y1n) in NOMBRES.items():
        for k in range(6):
            y0k, y1k = NOMBRE_ALTO.get((fila_abajo, k), (y0n, y1n)); xa_, xb_ = int(112 + 217.7 * (k - 0.5)), int(112 + 217.7 * (k + 0.5))
            caja = a[y0k:y1k, max(0, xa_):xb_]
            claro = (caja.max(2) > 120) & (caja.max(2) - caja.min(2) < 45)
            borrar = ndimage.binary_dilation(claro, iterations=2)
            for (fa, x0r, x1r) in RESPETAR:                     # las puntas de lanza que suben hasta el nombre
                if fa == fila_abajo: borrar[:, max(0, x0r - max(0, xa_)):max(0, x1r - max(0, xa_))] = False
            caja[borrar] = bg
    m = np.abs(a - np.array(bg)).max(2) > 18
    for fila, claves in enumerate(H.ORDEN):
        ya, yz = FRANJAS[fila]
        for k, clave in enumerate(claves):
            if pedidos and clave not in pedidos: continue
            xc = 112 + 217.7 * k; x0, x1 = int(xc - 108), int(xc + 108)
            yb = BORDE_ABAJO[fila]; yt = TOPE_CELDA.get(clave, TOPE_ARRIBA[fila])
            cols = np.where(m[yt:yb + 1, x0:x1 + 1].any(0))[0]; xa, xb = x0 + int(cols[0]), x0 + int(cols[-1])
            cel, fon, px, py = celdas(a, xa, xb, max(yt, yb - int(77 * 3.5)), yb, bg)
            out = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); o = out.load(); h, w = cel.shape[:2]; dx = (w - W_) // 2
            for j in range(H_):
                for i in range(W_):
                    cj, ci = h - H_ + j, i + dx
                    if 0 <= cj < h and 0 <= ci < w and not fon[cj, ci]: o[i, j] = tuple(int(v) for v in cel[cj, ci]) + (255,)
            ruta = os.path.join(TRABAJO, "balutia", clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True); out.save(ruta)
            print("%-11s píxel %.2f x %.2f, %d x %d celdas" % (clave, px, py, w, h))

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")]
    pasar(pedidos)
    for clave in TODAS:
        if pedidos and clave not in pedidos: continue
        ruta = os.path.join(TRABAJO, "balutia", clave + ".png")
        c, n = S.limpiar(ruta, clave); print("  %-11s %d píxeles sueltos de dentro corregidos, %d de ojos" % (clave, c, n))
        if clave in VERDOSO:
            from PIL import Image
            im = Image.open(ruta).convert("RGBA"); p = im.load(); W_, H_ = im.size
            op = lambda x, y: 0 <= x < W_ and 0 <= y < H_ and p[x, y][3] > 0
            for _ in range(2):                   # los picos del borde (restos de las chispitas que flotan a su alrededor)
                fuera = [(x, y) for y in range(H_ - 1) for x in range(W_) if op(x, y) and sum(op(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy) <= 2]
                for q in fuera: p[q] = (0, 0, 0, 0)
            for _ in range(2):
                fuera = [(x, y) for y in range(H_) for x in range(W_) if op(x, y) and p[x, y][1] - p[x, y][0] >= 6 and p[x, y][1] - p[x, y][2] >= 6
                         and any(not op(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
                for q in fuera: p[q] = (0, 0, 0, 0)
            im.save(ruta)
        if clave == "jinete" and os.path.exists(os.path.join(AQUI, "balutia_caballo.py")):
            import balutia_caballo
            from PIL import Image
            balutia_caballo.poner(Image.open(ruta).convert("RGBA")).save(ruta)
        if A_ASSETS:
            ver = os.path.join(AQUI, "versiones", "balutia", clave); os.makedirs(ver, exist_ok=True)
            dest = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "balutia", clave + ".png")
            shutil.copy(ruta, os.path.join(ver, "01_hoja_usuario_26dic.png")); shutil.copy(ruta, dest)
