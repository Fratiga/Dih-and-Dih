"""Los 8 fotogramas del ataque de Adam sacados de las maquetas del usuario (27-dic-2026), píxel a píxel.

El usuario pidió que el ataque fuera «FRAME POR FRAME IGUAL» a dos imágenes suyas: de la primera, los cuatro fotogramas de
arriba (reposo, espada al hombro, espada en alto, el tajo que baja); de la segunda, los cuatro de abajo (extensión, contacto
en zancada baja con la capa al viento, frenado, guardia). Las maquetas son el sprite ampliado ~5× y retocado: aquí se mide
en cada celda el tamaño y la fase del píxel, se toma el color del centro de cada píxel, se quita el fondo, se ajusta a la
paleta de Adam (la estela translúcida queda translúcida) y se coloca en el lienzo del héroe con los pies en el suelo.
Salida: heroes_mano/adam/<fotograma>.png, que heroe_adam.fotos usa en lugar de dibujarlos.
Uso: python adam_desde_maqueta.py"""
import os, sys
import numpy as np
from PIL import Image
sys.argv = sys.argv[:1]
import tablero_heroes as TH
import heroe_adam as M
from efectos import MARGEN_IZQ, MARGEN_ARR

AQUI = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(AQUI, "retoques-de-una-vez", "heroes", "adam")
SAL = os.path.join(AQUI, "heroes_mano", "adam")
CELDA_W = 344
# (imagen, columna, fila) de cada fotograma: fila 0 = arriba, fila 1 = abajo
FOTOGRAMAS = {"idle": (1, 0, 0), "ap": (1, 1, 0), "a0": (1, 2, 0), "a1a": (1, 3, 0),
              "a1": (2, 0, 1), "a2": (2, 1, 1), "a3": (2, 2, 1), "a4": (2, 3, 1)}
FILAS = [(20, 384), (400, 768)]

def paso_y_fase(g, lo=4.6, hi=5.4):
    best = None
    for p in np.arange(lo, hi, 0.005):
        for ph in np.arange(0, p, 0.2):
            idx = np.round(np.arange(ph, len(g) - 1, p)).astype(int); idx = idx[idx < len(g)]
            sc = g[idx].mean()
            if best is None or sc > best[0]: best = (sc, p, ph)
    return best[1], best[2]

def paleta():
    """los colores de Adam: los de sus piezas, el contorno y los oscurecidos de las piezas de atrás"""
    fo = M.fotos(TH, solo=["idle", "a1", "a2", "a0"])
    cols = set()
    for im in fo.values():
        for (r, g, b, a) in im.getdata():
            if a == 255: cols.add((r, g, b))
    return np.array(sorted(cols))

ANTES, DESPUES = 40, 130            # la celda se recorta más ancha: las espadas y la estela se salen hacia la siguiente
def celda(n, col, fila):
    im = Image.open(os.path.join(DIR, "maqueta_ataque_%d.webp" % n)).convert("RGB")
    y0, y1 = FILAS[fila]
    x0 = max(0, col * CELDA_W - ANTES); x1 = min(im.width, (col + 1) * CELDA_W + DESPUES)
    return np.asarray(im.crop((x0, y0, x1, y1))).astype(float), col * CELDA_W - x0

def solo_su_figura(g, borde_px, paso):
    """de lo convertido, solo lo que es de este fotograma: los trozos unidos cuyo centro cae en su celda (la figura con su
    espada y su estela), y los trocitos sueltos (chispas) que quedan pegados a ellos"""
    from collections import deque
    A = g[:, :, 3] > 0; H, W = A.shape; lab = -np.ones((H, W), int); comps = []
    for y in range(H):
        for x in range(W):
            if A[y, x] and lab[y, x] < 0:
                q = deque([(y, x)]); lab[y, x] = len(comps); pts = []
                while q:
                    cy, cx = q.popleft(); pts.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < H and 0 <= nx < W and A[ny, nx] and lab[ny, nx] < 0: lab[ny, nx] = len(comps); q.append((ny, nx))
                comps.append(pts)
    # la figura es el trozo más grande con el centro en su celda; luego se le suman los trozos que la tocan (a 3 px o
    # menos: la estela, las chispas), una y otra vez; lo que queda lejos es de la figura vecina
    x0 = borde_px / paso; x1 = (borde_px + CELDA_W) / paso
    cand = [k for k, p in enumerate(comps) if x0 - 2 <= np.mean([c[1] for c in p]) <= x1]
    base = max(cand, key=lambda k: len(comps[k]))
    keep = np.zeros_like(A)
    for (y, x) in comps[base]: keep[y, x] = True
    pendientes = set(range(len(comps))) - {base}; cambio = True
    while cambio:
        cambio = False
        ys, xs = np.where(keep)
        for k in list(pendientes):
            p = np.array(comps[k])
            if min(np.min(np.abs(ys - y) + np.abs(xs - x)) for (y, x) in p[:: max(1, len(p) // 8)]) <= 3:
                for (y, x) in comps[k]: keep[y, x] = True
                pendientes.discard(k); cambio = True
    g = g.copy(); g[~keep] = 0
    return g

def convertir(a, PAL, bg, corr=None):
    gx = np.abs(np.diff(a, axis=1)).sum(2).sum(0); gy = np.abs(np.diff(a, axis=0)).sum(2).sum(1)
    px, fx = paso_y_fase(gx); py, fy = paso_y_fase(gy)
    W = int((a.shape[1] - fx) / px); H = int((a.shape[0] - fy) / py)
    out = np.zeros((H, W, 4), np.uint8); crudo = np.zeros((H, W, 4))
    for j in range(H):
        for i in range(W):
            x0, y0 = fx + i * px, fy + j * py
            blk = a[int(y0 + py * 0.3):int(y0 + py * 0.7) + 1, int(x0 + px * 0.3):int(x0 + px * 0.7) + 1].reshape(-1, 3)
            c = np.median(blk, 0)
            dbg = np.abs(c - bg).sum()
            if dbg < 30: continue                                   # fondo
            crudo[j, i] = list(c) + [1]
            if corr is not None: c = np.clip(np.append(c, 1) @ corr, 0, 255)
            d = np.abs(PAL - c).sum(1); k = d.argmin()
            # la estela translúcida: entre el fondo y el blanco azulado, lejos de cualquier color de la paleta
            blanco = np.array([236, 244, 250.])
            t = np.clip(np.dot(c - bg, blanco - bg) / np.dot(blanco - bg, blanco - bg), 0, 1)
            mezcla = bg + (blanco - bg) * t
            if d[k] > 60 and np.abs(c - mezcla).sum() < 40 and t < 0.85:
                out[j, i] = list(blanco.astype(int)) + [int(40 + 200 * t)]
            else:
                out[j, i] = list(PAL[k]) + [255]
    convertir.crudo = crudo
    return out, (px, py)

def main():
    os.makedirs(SAL, exist_ok=True)
    PAL = paleta()
    ref = M.fotos(TH, solo=["idle"])["idle"]; RA = np.asarray(ref)[:, :, 3] > 0
    salida = {}
    # la maqueta tiene los colores algo cambiados (más oscuros y apagados): se mide con el reposo, que es el mismo dibujo que
    # el del generador, una corrección lineal de color (cada color de la maqueta -> el del dibujo) y se aplica a todos
    def medir(n):                                             # cada maqueta trae su reposo arriba a la izquierda
        a, borde = celda(n, 0, 0); bg = np.median(a[:8, -8:].reshape(-1, 3), 0)
        convertir(a, PAL, bg); crudo = convertir.crudo
        R = np.asarray(ref).astype(float); best = None
        ys0, xs0 = np.where(crudo[:, :, 3] > 0)
        for dy in range(-30, 30):
            for dx in range(-30, 30):
                X, Y = xs0 + dx, ys0 + dy
                ok = (X >= 0) & (X < R.shape[1]) & (Y >= 0) & (Y < R.shape[0])
                sc = (R[Y[ok], X[ok], 3] > 0).sum()
                if best is None or sc > best[0]: best = (sc, dx, dy)
        _, ddx, ddy = best
        X, Y = xs0 + ddx, ys0 + ddy
        ok = (X >= 0) & (X < R.shape[1]) & (Y >= 0) & (Y < R.shape[0])
        ys, xs, X, Y = ys0[ok], xs0[ok], X[ok], Y[ok]
        m = (R[Y, X, 3] > 0) & (R[Y, X, :3].sum(1) > 120)        # sin el contorno negro
        corr = np.linalg.lstsq(crudo[ys[m], xs[m]], R[Y[m], X[m], :3], rcond=None)[0]
        print("corrección de color de la maqueta", n, "medida con", m.sum(), "píxeles")
        return corr
    CORR = {1: medir(1), 2: medir(2)}
    for f, (n, col, fila) in FOTOGRAMAS.items():
        a, borde = celda(n, col, fila); bg = np.median(a[:8, -8:].reshape(-1, 3), 0)
        g, paso = convertir(a, PAL, bg, CORR[n]); g = solo_su_figura(g, borde, paso[0])
        # recorta a la celda propia ampliada, con el origen donde empieza la celda (para que todas se registren igual)
        o = int(round(borde / paso[0])); g = g[:, o:]
        salida[f] = (g, fila)
        print(f, "paso %.3f × %.3f" % paso, g.shape)
    # el desplazamiento: el reposo de la maqueta sobre el reposo dibujado (los pies en el suelo, el cuerpo encima)
    gI = salida["idle"][0][:, :, 3] > 0
    W, H = ref.size
    best = None
    for dy in range(-40, 40):
        for dx in range(-40, 40):
            sc = 0
            ys, xs = np.where(gI); X, Y = xs + dx, ys + dy
            ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H)
            sc = RA[Y[ok], X[ok]].sum() - 0.5 * (~ok).sum()
            if best is None or sc > best[0]: best = (sc, dx, dy)
    _, dx, dy = best; print("desplazamiento del reposo", dx, dy)
    # cada fila de la maqueta tiene su suelo: el de abajo se alinea por los pies con el de arriba
    pie = lambda g: max(np.where(g[:, :, 3] > 0)[0])
    suelo0 = pie(salida["idle"][0])
    for f, (g, fila) in salida.items():
        ddy = dy + (suelo0 - pie(g)) if fila == 1 else dy
        lienzo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        lienzo.alpha_composite(Image.fromarray(g, "RGBA"), (dx, ddy) if dx >= 0 and ddy >= 0 else (0, 0)) if dx >= 0 and ddy >= 0 else None
        if dx < 0 or ddy < 0:
            tmp = Image.fromarray(g, "RGBA"); lienzo.paste(tmp, (dx, ddy), tmp)
        lienzo.save(os.path.join(SAL, f + ".png"))
    # en la maqueta la figura no está en el mismo sitio de cada celda: se registra por la anatomía. El pie de atrás queda
    # plantado en la misma x en todos los fotogramas (en la zancada avanza el de delante) y los pies tocan el mismo suelo
    def pie_atras(a):
        op = a[:, :, 3] == 255; ys, xs = np.where(op); fondo = ys.max()
        gris = (np.abs(a[:, :, 0] - a[:, :, 1]) < 14) & (np.abs(a[:, :, 1] - a[:, :, 2]) < 18) & (a[:, :, :3].sum(2) > 150) & op
        yy, xx = np.where(gris[fondo - 4:fondo + 1]); return xx.min(), fondo
    ruta = lambda f: os.path.join(SAL, f + ".png")
    x_ref, suelo_ref = pie_atras(np.asarray(Image.open(ruta("idle"))).astype(int))
    for f in salida:
        im = Image.open(ruta(f)); x, fondo = pie_atras(np.asarray(im).astype(int))
        nuevo = Image.new("RGBA", im.size, (0, 0, 0, 0)); nuevo.paste(im, (x_ref - x, suelo_ref - fondo), im); nuevo.save(ruta(f))
        print(" ", f, "movido", x_ref - x, suelo_ref - fondo)
    # el reposo de la maqueta es el mismo dibujo que el del generador: se guarda aparte para que el reposo, el paso y las
    # habilidades usen todos el mismo fotograma (si no, parpadea entre el acabado de la maqueta y el del generador)
    os.replace(ruta("idle"), ruta("idle_maqueta"))
    print("hecho:", sorted(salida))

if __name__ == "__main__":
    main()
