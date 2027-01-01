"""Recoloreado de los retratos redibujados de Seosan (24-dic-2026). Al usuario le gustaron los dibujos nuevos pero no el
coloreado (apagado, sombreado suave con muchos tonos intermedios); pidió quedarse con el dibujo y ponerle los colores y
los ojos de los retratos de antes, con el sombreado en 3 o 4 tonos por material y cortes limpios.

Para cada tropa:
  1. la paleta de antes (versiones/seosan/<clase>/00_antes_hoja_usuario.png) se agrupa por materiales (colores del mismo
     matiz) y cada material se queda en 3 o 4 tonos;
  2. el dibujo nuevo (retoques-de-una-vez/seosan/dibujo/seosan/<clase>.png) se agrupa igual, y cada grupo se empareja
     con el material de antes que ocupa el mismo sitio del retrato y tiene el color más parecido;
  3. dentro de cada material, los píxeles se reparten entre los tonos de antes por luminosidad, en la misma proporción
     que tenían antes (de ahí los cortes limpios);
  4. el perfil oscuro va al negro de antes y los ojos se pintan del color que busca el juego para hacerlos brillar.
Escribe assets/fractura/retratos/seosan/<clase>.png y versiones/seosan/<clase>/01_dibujo_usuario_recoloreado.png.
Uso: python seosan_recolor.py [clase ...] [--prueba]   (--prueba escribe solo en retoques-de-una-vez/seosan/recolor/)"""
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
DIB = os.path.join(AQUI, "retoques-de-una-vez", "seosan", "dibujo", "seosan")
VER = os.path.join(AQUI, "versiones", "seosan")
RET = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "seosan")
PRUEBA = os.path.join(AQUI, "retoques-de-una-vez", "seosan", "recolor")
CLASES = ["guerrero", "cazador", "arcanista", "paladin", "picaro", "maestro", "monje", "lider", "piquero", "hostigador", "kirin"]
# el color de ojos que el juego busca en el PNG (js/fractura-retratos.js, OJO_PNG)
OJO = {k: (168, 240, 200) for k in CLASES}
OJO.update({"paladin": (255, 138, 90), "lider": (255, 211, 106), "kirin": (240, 240, 160)})
# trozos de los nombres y del título de la hoja que se colaron: se borran las manchas sueltas que caen enteras dentro
BORRAR = {"paladin": [(0, 0, 9, 27)], "maestro": [(0, 0, 16, 20)], "monje": [(46, 10, 59, 24)], "kirin": [(14, 2, 19, 7)]}
# los ojos: píxeles (x, y) que se pintan del color de ojos (se rellenan tras mirar cada cara ampliada)
OJOS = {"guerrero": [(28, 24), (29, 24), (33, 24), (34, 24)],
        "cazador": [(27, 32), (28, 32), (33, 32), (34, 32)],
        "arcanista": [(28, 26), (29, 26), (34, 26), (35, 26)],
        "paladin": [(27, 27), (28, 27), (35, 27), (36, 27)],
        "picaro": [(29, 29), (30, 29), (37, 29), (38, 29)],
        "maestro": [(34, 28), (35, 28), (39, 28), (40, 28)],
        "monje": [(27, 30), (28, 30), (33, 30), (34, 30)],
        "lider": [(23, 29), (24, 29), (24, 30), (25, 30), (33, 29), (34, 29), (35, 29), (32, 30), (33, 30), (34, 30)],
        "piquero": [(23, 34), (24, 34), (30, 34), (31, 34)],
        "hostigador": [(17, 34), (18, 34), (23, 34), (24, 34)],
        "kirin": [(25, 28), (26, 28)]}

def lab(rgb):
    c = np.asarray(rgb, dtype=float) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

def de_lab(L):
    L = np.asarray(L, float); fy = (L[..., 0] + 16) / 116; fx = fy + L[..., 1] / 500; fz = fy - L[..., 2] / 200
    f = np.stack([fx, fy, fz], -1); xyz = np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787) * np.array([0.9505, 1.0, 1.089])
    M = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]])
    c = xyz @ M.T; c = np.where(c > 0.0031308, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055, 12.92 * c)
    return np.clip(np.round(c * 255), 0, 255).astype(np.uint8)

TONOS = {"cazador": 18, "hostigador": 18, "lider": 16, "paladin": 16, "arcanista": 18, "kirin": 20}     # cuántos tonos en total por retrato (por defecto 14)
CROMA = {}     # cuánto se aviva el color (por defecto x1,35)

def es_ojo(c, ojo): return sum(abs(int(c[i]) - ojo[i]) for i in range(3)) < 40

def materiales_viejos(old, ojo):
    """agrupa los colores de antes por matiz: lista de (centro a, b, tonos ordenados por luz con su frecuencia, máscara)"""
    a = np.asarray(old); H, W = a.shape[:2]
    cols = {}
    for y in range(H):
        for x in range(W):
            p = a[y, x]
            if p[3] < 128 or es_ojo(p, ojo): continue
            cols.setdefault(tuple(int(v) for v in p[:3]), []).append((x, y))
    L = {c: lab(c) for c in cols}
    oscuro = [c for c in cols if L[c][0] < 13]
    resto = sorted((c for c in cols if L[c][0] >= 13), key=lambda c: -len(cols[c]))
    mats = []
    for c in resto:                                   # cada color, al material de matiz más parecido (o uno nuevo)
        l = L[c]; mejor = None
        for m in mats:
            d = np.hypot(l[1] - m["ab"][0], l[2] - m["ab"][1]) + 0.25 * abs(l[0] - m["L"])
            if d < 13 and (mejor is None or d < mejor[0]): mejor = (d, m)
        if mejor: m = mejor[1]
        else: m = {"cols": [], "ab": (l[1], l[2]), "L": l[0]}; mats.append(m)
        m["cols"].append(c)
        n = sum(len(cols[q]) for q in m["cols"])
        m["ab"] = tuple(sum(L[q][i + 1] * len(cols[q]) for q in m["cols"]) / n for i in range(2))
        m["L"] = sum(L[q][0] * len(cols[q]) for q in m["cols"]) / n
    for m in mats:
        tonos = sorted(m["cols"], key=lambda q: L[q][0]); frec = [len(cols[q]) for q in tonos]
        while len(tonos) > 4:                         # como mucho 4 tonos: se junta el par de luz más parecida
            k = min(range(len(tonos) - 1), key=lambda i: L[tonos[i + 1]][0] - L[tonos[i]][0])
            g = tonos[k] if frec[k] >= frec[k + 1] else tonos[k + 1]
            tonos[k:k + 2] = [g]; frec[k:k + 2] = [frec[k] + frec[k + 1]]
        m["tonos"], m["frec"] = tonos, frec
        m["mask"] = np.zeros((H, W), bool)
        for q in m["cols"]:
            for (x, y) in cols[q]: m["mask"][y, x] = True
    negro = min(oscuro, key=lambda c: L[c][0]) if oscuro else (20, 16, 22)
    return mats, negro

def kmedias(X, k, it=25, sem=3):
    rng = np.random.default_rng(sem); C = X[rng.choice(len(X), k, replace=False)]
    for _ in range(it):
        d = ((X[:, None, :] - C[None]) ** 2).sum(-1); g = d.argmin(1)
        for j in range(k):
            if (g == j).any(): C[j] = X[g == j].mean(0)
    return g, C

def recolorear(clave):
    old = Image.open(os.path.join(VER, clave, "00_antes_hoja_usuario.png")).convert("RGBA")
    new = Image.open(os.path.join(DIB, clave + ".png")).convert("RGBA")
    a = np.asarray(new).copy(); H, W = a.shape[:2]; ojo = OJO[clave]
    # limpiar los trozos de texto de la hoja
    for (x0, y0, x1, y1) in BORRAR.get(clave, []):
        vis = np.zeros((H, W), bool)
        for y in range(H):
            for x in range(W):
                if vis[y, x] or a[y, x, 3] < 128 or not (x0 <= x <= x1 and y0 <= y <= y1): continue
                pila, comp = [(x, y)], []
                while pila:
                    i, j = pila.pop()
                    if not (0 <= i < W and 0 <= j < H) or vis[j, i] or a[j, i, 3] < 128: continue
                    vis[j, i] = True; comp.append((i, j)); pila += [(i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)]
                if all(x0 <= i <= x1 and y0 <= j <= y1 for i, j in comp):
                    for i, j in comp: a[j, i] = 0
    mats, negro = materiales_viejos(old, ojo)
    op = a[..., 3] >= 128
    Lab = lab(a[..., :3])
    linea = op & (Lab[..., 0] < 13)
    cuerpo = op & ~linea
    # el color de cada píxel, suavizado con sus vecinos (mediana 3x3 dentro de la figura): así no salta de tono
    def mediana(canal):
        r = canal.copy()
        for y in range(H):
            for x in range(W):
                if not cuerpo[y, x]: continue
                v = [canal[j, i] for j in range(max(0, y - 1), min(H, y + 2)) for i in range(max(0, x - 1), min(W, x + 2)) if cuerpo[j, i]]
                r[y, x] = np.median(v)
        return r
    S = np.stack([mediana(Lab[..., c]) for c in range(3)], -1)
    S = S * 0.6 + Lab * 0.4                                  # sin perder del todo el dibujo fino
    ys, xs = np.nonzero(cuerpo)
    X = S[ys, xs]
    g, C = kmedias(X, min(len(X), TONOS.get(clave, 14)), it=30)
    # la viveza de antes: más croma y más contraste de luz en la paleta reducida
    P = C.copy(); P[:, 1:] *= CROMA.get(clave, 1.35); P[:, 0] = 50 + (P[:, 0] - 50) * 1.12
    rgb = de_lab(P)
    tono = -np.ones((H, W), int); tono[ys, xs] = g
    for _ in range(2):                                        # los píxeles sueltos se igualan a sus vecinos
        for y in range(H):
            for x in range(W):
                if tono[y, x] < 0: continue
                v = [tono[j, i] for (i, j) in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)) if 0 <= i < W and 0 <= j < H and tono[j, i] >= 0]
                if len(v) >= 3 and tono[y, x] not in v and max(v.count(t) for t in set(v)) >= 3: tono[y, x] = max(set(v), key=v.count)
    out = np.zeros_like(a)
    for y, x in zip(ys, xs): out[y, x, :3] = rgb[tono[y, x]]; out[y, x, 3] = 255
    out[linea, :3] = negro; out[linea, 3] = 255
    for (x, y) in OJOS.get(clave, []): out[y, x, :3] = ojo; out[y, x, 3] = 255
    return Image.fromarray(out)

if __name__ == "__main__":
    prueba = "--prueba" in sys.argv
    for k in [x for x in sys.argv[1:] if not x.startswith("-")] or CLASES:
        im = recolorear(k)
        if prueba:
            os.makedirs(PRUEBA, exist_ok=True); im.save(os.path.join(PRUEBA, k + ".png"))
        else:
            im.save(os.path.join(RET, k + ".png")); im.save(os.path.join(VER, k, "01_dibujo_usuario_recoloreado.png"))
        print("ok", k)
