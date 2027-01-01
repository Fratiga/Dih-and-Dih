"""Retoques sobre la hoja 2 del usuario (las caras embozadas de la Compañía Dorada), antes de compania_estilo.py:
  - cada embozo con su material, para que no sean todos el mismo paño gris: el Alabardero, paño negro a franjas de su
    jubón (con el ribete rojo); el Escudero de Oro, babera de latón con remaches; el Capitán, terciopelo granate con ribete
    de oro. El Mercenario (rojo), el Pistolero (cuero), la Lanza y el Barbero (lino) se quedan;
  - el Cobrador se baja el embozo al cuello y enseña la sonrisa de dientes de oro (su seña), sin barba ni bigote, para
    que la cara siga sin decir si es hombre o mujer.
El embozo se encuentra por inundación desde un punto de dentro, con tolerancia de color, sin salir de su caja.
Uso: python compania_embozos.py [clase ...]   (lee y escribe assets/fractura/retratos/compania-dorada/, o DEST_RETRATOS)"""
import os, sys
from collections import deque
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.environ.get("DEST_RETRATOS", os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos"))

def lum(c): return (int(c[0]) * 3 + int(c[1]) * 4 + int(c[2])) / 8.0

def embozo(a, semilla, caja, tol=40):
    """los píxeles del embozo: inundación desde la semilla por colores poco saturados y parecidos, dentro de la caja"""
    x0, y0, x1, y1 = caja; s = a[semilla[1], semilla[0], :3]
    vistos = set(); cola = deque([semilla]); zona = []
    while cola:
        x, y = cola.popleft()
        if (x, y) in vistos or not (x0 <= x <= x1 and y0 <= y <= y1): continue
        vistos.add((x, y)); c = a[y, x]
        if not c[3]: continue
        sat = int(c[:3].max()) - int(c[:3].min())
        if abs(lum(c) - lum(s)) > tol or sat > 46 or lum(c) < 22: continue
        zona.append((x, y)); cola.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return zona

def rampa(a, zona, oscuro, medio, claro):
    """recolorea la zona según la luz que tenía: tres tonos del material nuevo"""
    Ls = [lum(a[y, x]) for (x, y) in zona]; lo, hi = min(Ls), max(Ls)
    for (x, y), L in zip(zona, Ls):
        t = (L - lo) / max(1.0, hi - lo)
        a[y, x, :3] = oscuro if t < 0.34 else (medio if t < 0.72 else claro)

def borde_sup(zona):
    """el primer píxel de arriba de cada columna del embozo"""
    tope = {}
    for (x, y) in zona: tope[x] = min(tope.get(x, 99), y)
    return tope

def caja_gris(a, caja, Lmin=55):
    """los píxeles grises (poco saturados) de una caja, sin el contorno oscuro"""
    x0, y0, x1, y1 = caja
    return [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)
            if a[y, x, 3] and int(a[y, x, :3].max()) - int(a[y, x, :3].min()) <= 46 and lum(a[y, x]) >= Lmin]

def retocar(clave, a):
    if clave == "guerrero":                       # paño negro con el ribete rojo del forro arriba
        z = embozo(a, (28, 35), (18, 29, 38, 42)); rampa(a, z, (30, 26, 30), (50, 44, 50), (72, 64, 70))
        top = borde_sup(z); filas = sorted(top.values()); fila = filas[len(filas) // 2]
        for x, y in top.items():
            if abs(y - fila) <= 1: a[fila, x, :3] = (176, 50, 44)
    elif clave == "paladin":                      # babera de latón con su filo de luz y tres remaches
        z = caja_gris(a, (17, 31, 38, 41)); top = borde_sup(z); xs = [x for x, _ in z]; xm = min(xs) + (max(xs) - min(xs)) * 0.62
        for (x, y) in z:                          # latón en planchas: luz arriba, sombra a la derecha y abajo
            d = y - top[x]
            a[y, x, :3] = (246, 216, 136) if d == 0 else ((224, 184, 92) if d <= 2 and x < xm else ((112, 80, 32) if d >= 8 or x >= xm + 3 else (176, 132, 50)))
        zs = set(z)
        for (x, y) in ((22, 36), (33, 36), (28, 39)):
            if (x, y) in zs: a[y, x, :3] = (84, 58, 22)
    elif clave == "lider":                        # terciopelo granate con ribete de oro
        z = embozo(a, (28, 37), (19, 31, 38, 43)); rampa(a, z, (72, 20, 30), (112, 32, 44), (146, 50, 60))
        for x, y in borde_sup(z).items(): a[y, x, :3] = (226, 178, 72)
    elif clave == "cobrador":                     # el embozo bajado a la barbilla y la sonrisa de oro, centrada bajo la nariz
        piel, piel_s = a[30, 24, :3].astype(int), a[31, 36, :3].astype(int)
        cx = 30                                   # el centro de la cara: entre los dos ojos (25,5 y 35,5)
        for y in range(32, 37):
            for x in range(21, 40):
                c = a[y, x]
                if c[3] and lum(c) < 75 and int(c[:3].max()) - int(c[:3].min()) <= 46 and not (x <= 21 or x >= 39):
                    a[y, x, :3] = piel if x < 33 else piel_s
        LAB = (74, 32, 30)                       # la sonrisa: las comisuras suben, el labio de abajo es más corto
        for x in range(cx - 3, cx + 4): a[33, x, :3] = LAB
        for x in range(cx - 2, cx + 3): a[35, x, :3] = LAB
        a[32, cx - 4, :3] = LAB; a[32, cx + 4, :3] = LAB; a[34, cx - 4, :3] = LAB; a[34, cx + 4, :3] = LAB
        for x in range(cx - 3, cx + 4): a[34, x, :3] = (255, 214, 96) if x % 2 else (206, 160, 56)
        a[31, cx, :3] = (piel * 0.8).astype(int); a[31, cx + 1, :3] = (piel_s * 0.75).astype(int)          # la punta de la nariz
        for x in range(22, 39):
            if a[37, x, 3]: a[37, x, :3] = (28, 24, 28)                                                   # el borde del embozo bajado
    return a

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")] or ["guerrero", "paladin", "lider"]   # el Cobrador, con la boca tapada (como en la hoja; pedido del usuario)
    for clave in pedidos:
        ruta = os.path.join(DEST, "compania-dorada", clave + ".png")
        a = np.asarray(Image.open(ruta).convert("RGBA")).astype(int).copy()
        Image.fromarray(retocar(clave, a).astype(np.uint8), "RGBA").save(ruta); print("ok", clave)
