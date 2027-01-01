"""Sombreado de los retratos redibujados de Seosan al estilo de las demás facciones (24-dic-2026). El usuario pidió que el
coloreado se pareciera al de las otras tropas: allí el negro va solo por el contorno de la silueta (dentro no hay rayas
negras: los pliegues y las juntas son un tono más oscuro de la propia tela o metal), cada pieza tiene volumen con la luz
de arriba a la izquierda (un lado claro y el otro en sombra, con paso suave) y el color es natural, sin avivar.

Parte del dibujo del usuario (retoques-de-una-vez/seosan/dibujo/seosan/<clase>.png):
  1. las rayas negras de dentro pasan a un tono oscuro del material que tienen al lado;
  2. el negro queda solo en el borde de la silueta;
  3. cada pieza (zona del mismo color) se ilumina por su borde de arriba a la izquierda y se oscurece por el de abajo a
     la derecha, con un degradado suave hacia dentro, y la figura entera lleva un degradado de luz muy leve;
  4. los ojos se pintan del color que busca el juego (OJO y OJOS de seosan_recolor.py).
Escribe assets/fractura/retratos/seosan/<clase>.png y versiones/seosan/<clase>/02_sombreado_facciones.png.
Uso: python seosan_sombreado.py [clase ...] [--prueba]   (--prueba escribe en retoques-de-una-vez/seosan/sombreado/)"""
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import seosan_recolor as R
PRUEBA = os.path.join(AQUI, "retoques-de-una-vez", "seosan", "sombreado")
K = np.array([22, 18, 24])                       # el negro del contorno

def limpiar(a, clave):
    """quita los trozos de texto de la hoja (las mismas cajas que seosan_recolor)"""
    H, W = a.shape[:2]
    for (x0, y0, x1, y1) in R.BORRAR.get(clave, []):
        vis = np.zeros((H, W), bool)
        for y in range(y0, min(H, y1 + 1)):
            for x in range(x0, min(W, x1 + 1)):
                if vis[y, x] or a[y, x, 3] < 128: continue
                pila, comp = [(x, y)], []
                while pila:
                    i, j = pila.pop()
                    if not (0 <= i < W and 0 <= j < H) or vis[j, i] or a[j, i, 3] < 128: continue
                    vis[j, i] = True; comp.append((i, j)); pila += [(i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)]
                if all(x0 <= i <= x1 and y0 <= j <= y1 for i, j in comp):
                    for i, j in comp: a[j, i] = 0
    return a

def sombrear(clave):
    a = limpiar(np.asarray(Image.open(os.path.join(R.DIB, clave + ".png")).convert("RGBA")).copy(), clave)
    H, W = a.shape[:2]
    op = a[..., 3] >= 128
    fuera = lambda x, y: not (0 <= x < W and 0 <= y < H) or not op[y, x]
    borde = np.array([[op[y, x] and any(fuera(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) for x in range(W)] for y in range(H)])
    Lab = R.lab(a[..., :3])
    # una raya negra es un píxel oscuro y bastante más oscuro que lo que tiene alrededor (la ropa negra no lo es)
    L0 = Lab[..., 0]; negro = np.zeros((H, W), bool)
    for y in range(H):
        for x in range(W):
            if not op[y, x] or L0[y, x] >= 18: continue
            v = [L0[j, i] for j in range(max(0, y - 2), min(H, y + 3)) for i in range(max(0, x - 2), min(W, x + 3)) if op[j, i]]
            negro[y, x] = np.percentile(v, 75) - L0[y, x] > 9
    rgb = a[..., :3].astype(float)
    # 1. las rayas negras de dentro: un tono oscuro del material de al lado (el más claro de sus vecinos, oscurecido)
    for _ in range(3):
        nuevo = rgb.copy(); quedan = negro.copy()
        for y in range(H):
            for x in range(W):
                if not negro[y, x] or borde[y, x]: continue
                v = [rgb[j, i] for j in range(max(0, y - 1), min(H, y + 2)) for i in range(max(0, x - 1), min(W, x + 2))
                     if op[j, i] and not negro[j, i]]
                if v:
                    v = sorted(v, key=lambda c: c[0] * 3 + c[1] * 6 + c[2])
                    nuevo[y, x] = v[len(v) // 2] * 0.62; quedan[y, x] = False
        rgb, negro = nuevo, quedan
    # 2. las piezas: zonas del mismo color (agrupado), unidas
    ys, xs = np.nonzero(op & ~borde)
    X = R.lab(rgb[ys, xs].clip(0, 255))
    X = np.stack([X[:, 1], X[:, 2], X[:, 0] * 0.5], -1)
    g, _ = R.kmedias(X, min(len(X), 12), it=25)
    grupo = -np.ones((H, W), int); grupo[ys, xs] = g
    # 3. la luz: por cada pieza, más clara junto a su borde de arriba a la izquierda y más oscura junto al de abajo a la
    # derecha, con el efecto que se apaga hacia dentro
    otra = lambda x, y, gr: not (0 <= x < W and 0 <= y < H) or grupo[y, x] != gr
    luz = np.zeros((H, W))
    for y, x in zip(ys, xs):
        gr = grupo[y, x]; s = 0.0
        for k, w in ((1, 0.55), (2, 0.3), (3, 0.15)):
            if otra(x - k, y - k, gr) or otra(x, y - k, gr): s += w
            if otra(x + k, y + k, gr) or otra(x + k, y, gr): s -= w * 1.15
        luz[y, x] = s
    # suavizado de la luz (que no salte de un píxel a otro)
    suave = luz.copy()
    for y, x in zip(ys, xs):
        v = [luz[j, i] for j in range(max(0, y - 1), min(H, y + 2)) for i in range(max(0, x - 1), min(W, x + 2)) if grupo[j, i] == grupo[y, x]]
        suave[y, x] = np.mean(v)
    # y un degradado muy leve de toda la figura: arriba a la izquierda algo más claro
    gy, gx = np.mgrid[0:H, 0:W]
    general = ((W - gx) / W * 0.4 + (H - gy) / H * 0.6 - 0.5) * 2
    f = 1 + 0.22 * suave + 0.08 * general
    out = np.zeros_like(a)
    out[op, :3] = (rgb[op] * f[op][:, None]).clip(0, 255).astype(np.uint8)
    out[borde | negro, :3] = K
    out[op, 3] = 255
    for (x, y) in R.OJOS.get(clave, []): out[y, x, :3] = R.OJO[clave]; out[y, x, 3] = 255
    return Image.fromarray(out)

if __name__ == "__main__":
    # desde el 26-dic-2026 los retratos de Seosan son la hoja nueva del usuario (seosan_desde_hoja_26dic.py): este
    # sombreado era para la hoja anterior y los pisaría
    if "--forzar" not in sys.argv:
        sys.exit("Seosan usa la hoja nueva del usuario (seosan_desde_hoja_26dic.py). Este script la pisaría: usa --forzar si de verdad quieres.")
    prueba = "--prueba" in sys.argv
    for k in [x for x in sys.argv[1:] if not x.startswith("-")] or R.CLASES:
        im = sombrear(k)
        if k == "hostigador":                   # el caballo, puesto como en las demás tropas (seosan_caballo.py)
            import seosan_caballo; im = seosan_caballo.poner_caballo(im)
        if prueba:
            os.makedirs(PRUEBA, exist_ok=True); im.save(os.path.join(PRUEBA, k + ".png"))
        else:
            im.save(os.path.join(R.RET, k + ".png")); im.save(os.path.join(R.VER, k, "02_sombreado_facciones.png"))
        print("ok", k)
