"""Rykerd sacado píxel a píxel de la maqueta del usuario (31-dic-2026).

El usuario mandó una hoja de 3×3 poses de Rykerd («a nivel de diseño de personaje se parece más, intenta imitarlo») y, tras
la versión dibujada a mano, dijo «no se parece». Como con el ataque de Reinhardt, aquí se mide el píxel de la maqueta
(2,88 px de pantalla por píxel), se toma el color del centro de cada píxel, se quita el fondo verde, se limpian los colores
(paleta común de 40) y se coloca cada pose en el lienzo del gigante con el suelo a la altura del suelo y los pies en el
sitio del reposo. Salida: heroes_mano/rykerd/<fotograma>.png; heroe_rykerd.fotos usa esas poses y saca de ellas los
fotogramas intermedios (respiración, balanceo de los dedos de las alas, pasos).
Uso: python rykerd_desde_maqueta.py"""
import os, sys
import numpy as np
from PIL import Image
sys.argv = sys.argv[:1]

AQUI = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(AQUI, "..", "..", "retoques-de-una-vez", "heroes", "rykerd", "maqueta_31dic.webp")
SAL = os.path.join(AQUI, "heroes_mano", "rykerd")
FONDO = np.array([68, 82, 64.0])
COLS = ((0, 357), (371, 697), (716, 1088)); FILAS = ((0, 316), (316, 644), (644, 976))
POSES = {(0, 0): "idle", (0, 1): "w1", (0, 2): "h1a",
         (1, 0): "a1", (1, 1): "a1b", (1, 2): "h1c",
         (2, 0): "h2p", (2, 1): "h2b", (2, 2): "h2d"}
LIENZO = (126, 114)
SUELO = 106                 # la fila del suelo en el lienzo del gigante (GS + GDY + margen de arriba)
PIE_X = 58                  # dónde caen los pies: el centro de las dos casillas

def paso_y_fase(g, lo=2.84, hi=2.92):
    best = None
    for p in np.arange(lo, hi, 0.002):
        for ph in np.arange(0, p, 0.1):
            idx = np.round(np.arange(ph, len(g) - 1, p)).astype(int); idx = idx[idx < len(g)]
            sc = g[idx].mean()
            if best is None or sc > best[0]: best = (sc, p, ph)
    return best[1], best[2]

def muestrea(a):
    gx = np.abs(np.diff(a, axis=1)).sum(2).sum(0); gy = np.abs(np.diff(a, axis=0)).sum(2).sum(1)
    px, fx = paso_y_fase(gx); py, fy = paso_y_fase(gy)
    nx = int((a.shape[1] - fx) / px) - 1; ny = int((a.shape[0] - fy) / py) - 1
    out = np.zeros((ny, nx, 4), np.uint8)
    for j in range(ny):
        for i in range(nx):
            cx = int(round(fx + (i + 0.5) * px)); cy = int(round(fy + (j + 0.5) * py))
            bloque = a[max(0, cy - 1):cy + 2, max(0, cx - 1):cx + 2].reshape(-1, 3)
            col = np.median(bloque, axis=0)
            if np.abs(col - FONDO).sum() < 40: continue
            out[j, i, :3] = col; out[j, i, 3] = 255
    return out

def principal():
    im = np.asarray(Image.open(REF).convert("RGB")).astype(float)
    crudos = {}
    for (fi, ci), nombre in POSES.items():
        (x0, x1), (y0, y1) = COLS[ci], FILAS[fi]
        crudos[nombre] = muestrea(im[y0:y1, x0:x1])
    # una paleta común de 40 colores para quitar el ruido de la compresión
    todo = np.concatenate([c[c[:, :, 3] > 0][:, :3] for c in crudos.values()])
    tira = Image.fromarray(todo.reshape(1, -1, 3).astype(np.uint8)).quantize(40, method=Image.Quantize.MEDIANCUT)
    pal = np.array(tira.getpalette()[:120]).reshape(-1, 3)
    os.makedirs(SAL, exist_ok=True)
    for nombre, c in crudos.items():
        op = c[:, :, 3] > 0
        q = c[:, :, :3].astype(int)                                     # sin cuantizar: la mediana ya limpia, y así no se pierden el rojo ni el lila
        # el suelo: la fila más baja con algo; los pies: lo lila de las 10 filas de abajo del cuerpo
        filas = np.where(op.sum(1) >= 3)[0]; suelo = filas.max()
        lila = (q[:, :, 2] > q[:, :, 1] + 12) & op
        ys, xs = np.where(lila[max(0, suelo - 14):suelo + 1]); pie_x = xs.mean() if len(xs) else c.shape[1] / 2
        xs_op = np.where(op.any(0))[0]
        dx = int(round(PIE_X - pie_x)); dy = SUELO - suelo                # todas con los pies en el mismo sitio
        print(nombre, "se sale", max(0, -(xs_op.min() + dx)), "por la izquierda y", max(0, xs_op.max() + dx - LIENZO[0] + 1), "por la derecha")
        out = np.zeros((LIENZO[1], LIENZO[0], 4), np.uint8)
        for j in range(c.shape[0]):
            for i in range(c.shape[1]):
                if not op[j, i]: continue
                X, Y = i + dx, j + dy
                if 0 <= X < LIENZO[0] and 0 <= Y < LIENZO[1]: out[Y, X, :3] = q[j, i]; out[Y, X, 3] = 255
        Image.fromarray(out).save(os.path.join(SAL, nombre + ".png"))
        print(nombre, "cuadro", c.shape[1], "x", c.shape[0], "desplazado", dx, dy)

if __name__ == "__main__":
    principal()
