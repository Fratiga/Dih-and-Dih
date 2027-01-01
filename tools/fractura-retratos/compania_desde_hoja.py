"""Pasa la hoja retocada por el usuario de la Compañía Dorada (retoques-de-una-vez/compania-dorada/hoja_retocada_usuario.webp,
dos filas de siete retratos ampliados unas 3,5 veces) a los catorce PNG de 60 x 76 del juego:
  1. separa cada retrato por las columnas con contenido,
  2. mide el tamaño del píxel y su fase (desde_imagen.periodo) y toma la mediana del centro de cada celda,
  3. el borde de abajo del contenido es el borde de abajo del retrato; en horizontal, la ventana de 60 que mejor encaja
     con el retrato anterior (versiones/compania-dorada/<clase>/01_pintor_final.png),
  4. quita el fondo por inundación desde los bordes y pone los ojos del color exacto de la tropa.
Uso: python compania_desde_hoja.py [clase ...]   (escribe en assets/fractura/retratos/compania-dorada/ o en DEST_RETRATOS)"""
import os, sys
from collections import deque
import numpy as np
from PIL import Image
os.environ.setdefault("PX_MIN", "3")
from desde_imagen import periodo

AQUI = os.path.dirname(os.path.abspath(__file__))
# la última hoja del usuario: la 2 (21-dic-2026, con las caras embozadas); HOJA=... para otra
HOJA = os.environ.get("HOJA", os.path.join(AQUI, "retoques-de-una-vez", "compania-dorada", "hoja_retocada_usuario_2.webp"))
DEST = os.environ.get("DEST_RETRATOS", os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos"))
ORDEN = [["guerrero", "cazador", "arcanista", "paladin", "picaro", "mercenario", "cobrador"],
         ["barbero", "lider", "piquero", "jinete", "hostigador", "catafracto", "eco"]]
OJOS = {"arcanista": "#ffe08a", "eco": "#fff0c0"}
W, H = 60, 76
VENTANA = {"cazador": 10}
SOMBRERO = {"lider": (8, 7, 58, 24, (40, 34, 40)), "jinete": (0, 0, 32, 14, (40, 34, 40)), "guerrero": (0, 0, 30, 14, (40, 34, 40)),
            "hostigador": (10, 0, 50, 22, (78, 58, 44))}
FILAS = {"lider": [(15, 23, 9, 56, (40, 34, 40))], "guerrero": [(3, 11, 4, 30, (40, 34, 40)), (12, 16, 4, 14, (40, 34, 40)), (12, 16, 24, 38, (40, 34, 40))]}            # el retoque se sale del cuadro: la ventana que deja ver la ballesta y la cara

def columnas(m):
    col = m.any(0); runs = []; s = None
    for x, v in enumerate(col):
        if v and s is None: s = x
        if not v and s is not None: runs.append((s, x - 1)); s = None
    if s is not None: runs.append((s, len(col) - 1))
    return [r for r in runs if r[1] - r[0] > 20]

def fondo_hr(sub, bg, tol=9):
    """el fondo a resolución completa: inundación desde arriba y los lados por el gris del fondo. El contorno casi negro
    de las figuras la corta, así la ropa negra y los embozos oscuros (casi del color del fondo) se quedan"""
    hh, ww = sub.shape[:2]
    cerca = (np.abs(sub - np.array(bg)).max(2) <= tol)
    f = np.zeros((hh, ww), bool); cola = deque([(0, x) for x in range(ww)] + [(y, 0) for y in range(hh)] + [(y, ww - 1) for y in range(hh)])
    while cola:
        y, x = cola.popleft()
        if not (0 <= y < hh and 0 <= x < ww) or f[y, x] or not cerca[y, x]: continue
        f[y, x] = True
        cola.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    return f

def celdas(a, x0, x1, y0, y1, bg=(38, 38, 42)):
    sub = a[y0:y1 + 1, x0:x1 + 1]; L = sub.sum(2).astype(float); fhr = fondo_hr(sub, bg)
    px, fx = periodo(np.abs(np.diff(L, axis=1)).sum(0)); py, fy = periodo(np.abs(np.diff(L, axis=0)).sum(1))
    fx += 0.5; fy += 0.5
    if py > 1.5 * px or py < px / 1.5: py = px            # si el periodo vertical sale disparatado, el píxel es cuadrado
    if os.environ.get("PX_FIJO"):                         # hojas pequeñas y suavizadas: el píxel se da y la fase se busca
        px = py = float(os.environ["PX_FIJO"]); mejor = None
        for f0 in np.arange(0, px, 0.1):
            xs_ = np.arange(f0, sub.shape[1] - 1, px); var = 0.0
            for i in range(len(xs_) - 1):
                c0 = int(xs_[i] + px * 0.15); c1 = int(xs_[i + 1] - px * 0.15) + 1
                if c1 > c0: var += sub[:, c0:c1].var(axis=1).sum()
            if mejor is None or var < mejor[0]: mejor = (var, f0)
        fx = mejor[1]
    # el borde de abajo del retrato es el borde de abajo del contenido: la última celda acaba ahí
    ys = np.arange(y1 - y0 + 1, -py, -py)[::-1]; ys = ys[ys >= -0.01]
    xs = np.arange(fx - px if fx > px / 2 else fx, x1 - x0 + 1 + px, px)
    cel = np.zeros((len(ys) - 1, len(xs) - 1, 3), int); fon = np.zeros((len(ys) - 1, len(xs) - 1), bool)
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            a0, a1 = xs[i], xs[i + 1]; b0, b1 = ys[j], ys[j + 1]
            sl = (slice(int(max(0, b0 + (b1 - b0) * .3)), int(b0 + (b1 - b0) * .7) + 1), slice(int(max(0, a0 + (a1 - a0) * .3)), int(a0 + (a1 - a0) * .7) + 1))
            q = sub[sl].reshape(-1, 3)
            cel[j, i] = np.median(q, axis=0) if len(q) else bg
            fon[j, i] = fhr[sl].mean() >= 0.5 if fhr[sl].size else True
    return cel, fon, px, py

def mejor_ventana(cel, ref, bg):
    """la ventana de 60 x 76 (pegada abajo) que menos difiere del retrato anterior"""
    h, w = cel.shape[:2]
    a = np.asarray(ref.convert("RGBA")).astype(int); al = a[:, :, 3:4] / 255.0
    r = (a[:, :, :3] * al + np.array(bg) * (1 - al)).astype(int)
    mejor = None
    for dx in range(-(W - 1), w):
        x0, x1 = max(0, dx), min(w, dx + W)
        if x1 - x0 < 40: continue
        c = np.zeros((H, W, 3), int) + np.array(bg)
        rows = min(h, H)
        c[H - rows:, x0 - dx:x1 - dx] = cel[h - rows:, x0:x1]
        e = np.abs(c - r).sum(2).mean()
        if mejor is None or e < mejor[0]: mejor = (e, dx)
    return mejor[1], mejor[0]

def es_fondo(c, bg, tol=14):
    return max(abs(int(c[i]) - bg[i]) for i in range(3)) <= tol

def pasar(pedidos=None):
    a = np.asarray(Image.open(HOJA).convert("RGB")).astype(int)
    bg = tuple(int(v) for v in np.median(a[:4].reshape(-1, 3), 0))
    m = np.abs(a - np.array(bg)).max(2) > 18
    Hh = a.shape[0] // 2
    for fila, (y0, y1) in enumerate(((0, Hh - 1), (Hh, a.shape[0] - 1))):
        for k, (x0, x1) in enumerate(columnas(m[y0:y1 + 1])):
            clave = ORDEN[fila][k]
            if pedidos and clave not in pedidos: continue
            filas = np.where(m[y0:y1 + 1, x0:x1 + 1].any(1))[0]
            yb = y0 + filas.max()
            cel, fon, px, py = celdas(a, x0, x1, max(y0, yb - int(80 * 3.7)), yb, bg)
            ref = Image.open(os.path.join(AQUI, "versiones", "compania-dorada", clave, "03_estilo.png"))
            dx, e = mejor_ventana(cel, ref, bg)
            dx = VENTANA.get(clave, dx)
            out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); o = out.load(); h, w = cel.shape[:2]
            for j in range(H):
                for i in range(W):
                    cj, ci = h - H + j, i + dx
                    if 0 <= cj < h and 0 <= ci < w and not fon[cj, ci]: o[i, j] = tuple(int(v) for v in cel[cj, ci]) + (255,)
            # los sombreros de fieltro negro salen huecos (su color es casi el del fondo y el contorno tiene huecos): se
            # cierran los huecos del contorno y se rellena lo de dentro, solo en la caja del sombrero
            if clave in SOMBRERO:
                bx0, by0, bx1, by1, col = SOMBRERO[clave]
                op = np.array([[o[i, j][3] > 0 for i in range(W)] for j in range(H)])
                dil = op.copy()
                for dy_ in (-1, 0, 1):
                    for dx_ in (-1, 0, 1): dil |= np.roll(np.roll(op, dy_, 0), dx_, 1)
                ero = dil.copy()
                for dy_ in (-1, 0, 1):
                    for dx_ in (-1, 0, 1): ero &= np.roll(np.roll(dil, dy_, 0), dx_, 1)
                fuera = np.zeros_like(op); cola = deque([(0, i) for i in range(W)] + [(j, 0) for j in range(H)] + [(j, W - 1) for j in range(H)])
                while cola:
                    j, i = cola.popleft()
                    if not (0 <= j < H and 0 <= i < W) or fuera[j, i] or ero[j, i]: continue
                    fuera[j, i] = True; cola.extend(((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)))
                for j in range(by0, by1 + 1):
                    for i in range(bx0, bx1 + 1):
                        if not op[j, i] and not fuera[j, i]: o[i, j] = col + (255,)
            for (fy0, fy1, fx0, fx1, col) in FILAS.get(clave, []):        # las alas anchas, abiertas por el contorno
                for j in range(fy0, fy1 + 1):
                    xs_ = [i for i in range(fx0, fx1 + 1) if o[i, j][3]]
                    if len(xs_) >= 2:
                        for i in range(xs_[0], xs_[-1] + 1):
                            if not o[i, j][3]: o[i, j] = col + (255,)
            ojo = OJOS.get(clave, "#ffcf6a"); oc = tuple(int(ojo[i:i + 2], 16) for i in (1, 3, 5)); n = 0
            for j in range(10, 50):
                for i in range(W):
                    c = o[i, j]
                    if c[3] and sum(abs(c[t] - oc[t]) for t in range(3)) <= 45: o[i, j] = oc + (255,); n += 1
            ruta = os.path.join(DEST, "compania-dorada", clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
            out.save(ruta)
            print("%-11s píxel %.2f x %.2f, %d x %d celdas, ventana dx=%d (dif %.1f), ojos %d" % (clave, px, py, w, h, dx, e, n))

if __name__ == "__main__":
    pasar([a for a in sys.argv[1:] if not a.startswith("-")])
