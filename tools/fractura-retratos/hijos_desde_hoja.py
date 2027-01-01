"""Pasa la hoja retocada por el usuario de los Hijos del Acero (retoques-de-una-vez/hijos-del-acero/hoja_retocada_usuario.webp:
dos filas de seis retratos ampliados con el nombre debajo) a los doce PNG de 60 x 76 del juego, con el mismo método que
la Compañía (compania_desde_hoja.py): el píxel y su fase se miden, cada celda toma la mediana de su centro, el fondo se
calcula a resolución completa (el contorno casi negro lo frena) y la ventana de 60 se elige por parecido con el retrato
anterior. Luego:
  - el Alanceador de caza va en espejo (pedido del usuario: que mire hacia el otro lado y no se parezca al Curandero);
  - los ojos de brillo, nítidos y del color exacto de la tropa (es el que brilla en el juego).
Uso: python hijos_desde_hoja.py [clase ...]   (escribe en assets/fractura/retratos/hijos-del-acero/, o en DEST_RETRATOS)"""
import os, sys
import numpy as np
from PIL import Image, ImageOps
os.environ.setdefault("PX_MIN", "3")
from compania_desde_hoja import columnas, celdas, mejor_ventana, W, H

AQUI = os.path.dirname(os.path.abspath(__file__))
HOJA = os.environ.get("HOJA", os.path.join(AQUI, "retoques-de-una-vez", "hijos-del-acero", "hoja_retocada_usuario.webp"))
DEST = os.environ.get("DEST_RETRATOS", os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos"))
CARPETA = "hijos-del-acero"
ORDEN = [["arcanista", "ballestero", "cazador", "curandero", "guerrero", "halconero"],
         ["hostigador", "jinete", "lider", "paladin", "picaro", "piquero"]]
OJO = {k: (255, 210, 122) for k in sum(ORDEN, [])}; OJO["arcanista"] = (154, 242, 122)
ESPEJO = {"guerrero"}
SIN_OJOS = {"arcanista"}                                  # el Alquimista conserva sus anteojos de filtros
FUERA = {"halconero": 20}                                 # los ojos, a la derecha de esta x (el halcón y el guante no)
ES_OJO = lambda c: c[0] > 170 and c[1] > 140 and c[0] - c[2] > 50
HUECOS = set()
CENTRAR = False
HUECO_TOL, HUECO_MIN = 10, 25                             # lo que cuenta como fondo encerrado (más estricto si la ropa es oscura)                                            # retratos con fondo encerrado (dentro de un arco): se vacía
OJOS_A_MANO = {}                                          # clave -> [(x, y)]: ojos puestos a mano (además de los detectados)

def bandas(m):
    """las filas de retratos: los tramos con contenido más altos que el texto de los nombres"""
    filas = m.any(1); runs = []; s = None
    for y, v in enumerate(filas):
        if v and s is None: s = y
        if not v and s is not None: runs.append((s, y - 1)); s = None
    if s is not None: runs.append((s, len(filas) - 1))
    return [r for r in runs if r[1] - r[0] > 80]

MASCARA_CELDAS = False
RELLENAR = {}; CLAVE_ACTUAL = [None]; TOL_FONDO = {}; MOTA_MIN = {}   # por clase: desde cuántos píxeles unidos no es mota
HUECO_GRANDE = 24                                         # desde cuántos píxeles una mancha de fondo encerrada es hueco
def mascara_celdas(out, cel, dx, bg):
    """Para hojas pequeñas y borrosas con ropa oscura sobre fondo oscuro: rehace la transparencia desde las celdas.
    Es fondo solo lo gris neutro casi igual al fondo que toca el borde (o una mancha encerrada grande, como el hueco del
    arco); lo demás se queda entero (así no le faltan trozos a la ropa oscura). Las motas sueltas se quitan y las dos
    últimas filas siguen hasta el borde del cuadro."""
    from collections import deque
    h, w = cel.shape[:2]; o = out.load()
    def col(i, j):
        cj, ci = h - H + j, i + dx
        return tuple(int(v) for v in cel[cj, ci]) if 0 <= cj < h and 0 <= ci < w else None
    def es_fondo(c):
        return c is None or (max(abs(c[t] - bg[t]) for t in range(3)) <= TOL_FONDO.get(CLAVE_ACTUAL[0], 8) and max(c) - min(c) <= 6)
    F = [[es_fondo(col(i, j)) for i in range(W)] for j in range(H)]
    fuera = [[False] * W for _ in range(H)]; cola = deque()
    for i in range(W):
        for j in (0,):
            if F[j][i]: cola.append((i, j))
    for j in range(H):
        for i in (0, W - 1):
            if F[j][i]: cola.append((i, j))
    while cola:
        i, j = cola.popleft()
        if not (0 <= i < W and 0 <= j < H) or fuera[j][i] or not F[j][i]: continue
        fuera[j][i] = True; cola.extend(((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)))
    # manchas de fondo encerradas: las grandes son hueco de verdad
    visto = [[False] * W for _ in range(H)]
    for j0 in range(H):
        for i0 in range(W):
            if not F[j0][i0] or fuera[j0][i0] or visto[j0][i0]: continue
            comp = []; cola = deque([(i0, j0)])
            while cola:
                i, j = cola.popleft()
                if not (0 <= i < W and 0 <= j < H) or visto[j][i] or not F[j][i] or fuera[j][i]: continue
                visto[j][i] = True; comp.append((i, j)); cola.extend(((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)))
            if len(comp) >= HUECO_GRANDE:
                for (i, j) in comp: fuera[j][i] = True
    for j in range(H):
        for i in range(W):
            c = col(i, j)
            o[i, j] = (0, 0, 0, 0) if fuera[j][i] or c is None else c + (255,)
    # el borde de abajo del cuadro: las dos últimas filas siguen a la de encima
    for j in (H - 2, H - 1):
        for i in range(W):
            if not o[i, j][3] and o[i, j - 1][3]: o[i, j] = o[i, j - 1]
    # la última fila no asoma sola donde la de encima está vacía (restos del borde borroso de la hoja)
    for i in range(W):
        if o[i, H - 1][3] and not o[i, H - 2][3] and not o[i, H - 3][3]: o[i, H - 1] = (0, 0, 0, 0)
    # cajas donde lo oscuro es ropa en sombra y no fondo: se rellena lo que queda entre partes de la figura en la fila
    for (x0, x1, y0, y1) in RELLENAR.get(CLAVE_ACTUAL[0], []):
        for j in range(y0, y1 + 1):
            for i in range(x0, x1 + 1):
                if not o[i, j][3] and any(o[ii, j][3] for ii in range(x0 - 1, i)) and any(o[ii, j][3] for ii in range(i + 1, min(W, x1 + 3))):
                    c = col(i, j); o[i, j] = c + (255,)
    # las motas sueltas (menos de 4 píxeles unidos) fuera
    visto = [[False] * W for _ in range(H)]
    for j0 in range(H):
        for i0 in range(W):
            if visto[j0][i0] or not o[i0, j0][3]: continue
            comp = []; cola = deque([(i0, j0)])
            while cola:
                i, j = cola.popleft()
                if not (0 <= i < W and 0 <= j < H) or visto[j][i] or not o[i, j][3]: continue
                visto[j][i] = True; comp.append((i, j)); cola.extend(((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)))
            if len(comp) < MOTA_MIN.get(CLAVE_ACTUAL[0], 4):
                for q in comp: o[q] = (0, 0, 0, 0)
    return out

def pasar(pedidos=None):
    a = np.asarray(Image.open(HOJA).convert("RGB")).astype(int)
    bg = tuple(int(v) for v in np.median(a[:4].reshape(-1, 3), 0))
    m = np.abs(a - np.array(bg)).max(2) > 18
    for fila, (y0, y1) in enumerate(bandas(m)[:len(ORDEN)]):
        cols_ = columnas(m[y0:y1 + 1])
        def fondo_de(x0, x1):
            fr = m[y0:y1 + 1, x0:x1 + 1].any(1); tramos = []; s_ = None; hueco = 0; fin = 0
            for yy, v in enumerate(fr):
                if v:
                    if s_ is None: s_ = yy
                    hueco = 0; fin = yy
                elif s_ is not None:
                    hueco += 1
                    if hueco >= 1: tramos.append((s_, fin)); s_ = None
            if s_ is not None: tramos.append((s_, fin))
            return max(tramos, key=lambda t: t[1] - t[0])[1]
        # todos los retratos de una fila acaban a la misma altura (el borde del cuadro): si alguno sale más bajo, es que
        # el nombre de debajo se le ha pegado, y se corta a la mediana de la fila
        bajos = sorted(fondo_de(x0, x1) for (x0, x1) in cols_); mediana = bajos[len(bajos) // 2]
        for k, (x0, x1) in enumerate(cols_):
            clave = ORDEN[fila][k]
            if pedidos and clave not in pedidos: continue
            # el retrato es el tramo de filas con contenido más alto (debajo puede asomar el nombre)
            fr = m[y0:y1 + 1, x0:x1 + 1].any(1); tramos = []; s_ = None; hueco = 0
            for yy, v in enumerate(fr):
                if v:
                    if s_ is None: s_ = yy
                    hueco = 0; fin = yy
                elif s_ is not None:
                    hueco += 1
                    if hueco >= 1: tramos.append((s_, fin)); s_ = None
            if s_ is not None: tramos.append((s_, fin))
            t0, t1 = max(tramos, key=lambda t: t[1] - t[0]); yb = y0 + min(t1, mediana)
            cel, fon, px, py = celdas(a, x0, x1, max(y0, yb - int(80 * 3.9)), yb, bg)
            ref = Image.open(os.path.join(AQUI, "versiones", CARPETA, clave, "00_antes_hoja_usuario.png"))
            dx, e = mejor_ventana(cel, ref, bg)
            if CENTRAR: dx = (cel.shape[1] - W) // 2           # la figura centrada en el cuadro (el retrato anterior no se parece)
            out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); o = out.load(); h, w = cel.shape[:2]
            for j in range(H):
                for i in range(W):
                    cj, ci = h - H + j, i + dx
                    if 0 <= cj < h and 0 <= ci < w and not fon[cj, ci]: o[i, j] = tuple(int(v) for v in cel[cj, ci]) + (255,)
            CLAVE_ACTUAL[0] = clave
            if MASCARA_CELDAS: out = mascara_celdas(out, cel, dx, bg)
            if clave in HUECOS:                       # el fondo encerrado: manchas grandes del color del fondo
                from collections import deque
                o = out.load(); visto = set()
                for j0 in range(H):
                    for i0 in range(W):
                        if (i0, j0) in visto or not o[i0, j0][3] or max(abs(o[i0, j0][t] - bg[t]) for t in range(3)) > HUECO_TOL: continue
                        comp = []; cola = deque([(i0, j0)])
                        while cola:
                            q = cola.popleft()
                            if q in visto or not (0 <= q[0] < W and 0 <= q[1] < H): continue
                            c_ = o[q]
                            if not c_[3] or max(abs(c_[t] - bg[t]) for t in range(3)) > HUECO_TOL: continue
                            visto.add(q); comp.append(q); cola.extend(((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)))
                        if len(comp) >= HUECO_MIN:
                            for q in comp: o[q] = (0, 0, 0, 0)
            if clave in ESPEJO: out = ImageOps.mirror(out)
            # los ojos amarillos de la hoja, del color exacto de la tropa (el que brilla en el juego); solo a la altura de la
            # cara y fuera del halcón y del guante del Halconero. El Alquimista conserva sus anteojos de filtros como los pintó
            o = out.load(); oc = OJO[clave]; n = 0
            if clave not in SIN_OJOS:
                for y in range(20, 40):
                    for x in range(60):
                        c = o[x, y]
                        if x < FUERA.get(clave, 0): continue
                        if c[3] and ES_OJO(c): o[x, y] = oc + (255,); n += 1
            for (x, y) in OJOS_A_MANO.get(clave, []): o[x, y] = oc + (255,); n += 1
            ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
            out.save(ruta)
            print("%-11s píxel %.2f x %.2f, %d x %d celdas, ventana dx=%d (dif %.1f), ojos %d%s" % (clave, px, py, w, h, dx, e, n, ", en espejo" if clave in ESPEJO else ""))

if __name__ == "__main__":
    pasar([x for x in sys.argv[1:] if not x.startswith("-")])
