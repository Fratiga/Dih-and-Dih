"""El ataque de Reinhardt sacado píxel a píxel de la referencia del usuario (29-dic-2026).

El usuario mandó seis poses (anticipación, inicio del tajo, impacto, inercia, recuperación y guardia) y pidió que el ataque
quedara igual. La referencia es el sprite ampliado ~5,3× (el mismo tamaño que el nuestro): aquí se mide en cada celda el
tamaño y la fase del píxel, se toma el color del centro de cada píxel, se quita el fondo, se corrige el color con la guardia
(que es nuestro reposo) y se ajusta a la paleta de Reinhardt y de sus efectos; luego se coloca en el lienzo del héroe con
el cinto a la altura y en el sitio del reposo (así el cuerpo no salta de casilla) y los pies en el suelo.
Salida: heroes_mano/reinhardt/<fotograma>.png, que heroe_reinhardt.fotos usa en lugar de dibujarlos (la guardia se guarda
aparte como a5_maqueta: en el juego manda el reposo dibujado, para que no parpadee).
Uso: python reinhardt_desde_maqueta.py"""
import os, sys
import numpy as np
from PIL import Image
from collections import deque
sys.argv = sys.argv[:1]
import tablero_heroes as TH
import heroe_reinhardt as M

AQUI = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(AQUI, "..", "..", "retoques-de-una-vez", "heroes", "reinhardt", "referencia_ataque.webp")
SAL = os.path.join(AQUI, "heroes_mano", "reinhardt")
# la caja de cada pose en la referencia (sin los rótulos de debajo)
CAJAS = {"a0": (0, 0, 385, 360), "a1": (385, 0, 760, 360), "a2": (760, 0, 1376, 360),
         "a3": (0, 400, 560, 730), "a4": (560, 400, 1040, 730), "a5": (1040, 400, 1376, 730)}
EFECTOS = [(255, 246, 200), (246, 196, 60), (196, 136, 30), (214, 200, 176), (170, 156, 134), (120, 108, 92), (255, 255, 255)]

def paso_y_fase(g, lo=5.12, hi=5.42):
    best = None
    for p in np.arange(lo, hi, 0.005):
        for ph in np.arange(0, p, 0.2):
            idx = np.round(np.arange(ph, len(g) - 1, p)).astype(int); idx = idx[idx < len(g)]
            sc = g[idx].mean()
            if best is None or sc > best[0]: best = (sc, p, ph)
    return best[1], best[2]

def paleta():
    fo = M.fotos(TH, extra=True)
    cols = set()
    for im in fo.values():
        for (r, g, b, a) in im.getdata():
            if a == 255: cols.add((r, g, b))
    return np.array(sorted(cols | set(EFECTOS)))

def convertir(a, bg):
    gx = np.abs(np.diff(a, axis=1)).sum(2).sum(0); gy = np.abs(np.diff(a, axis=0)).sum(2).sum(1)
    px, fx = paso_y_fase(gx); py, fy = paso_y_fase(gy)
    W = int((a.shape[1] - fx) / px); H = int((a.shape[0] - fy) / py)
    crudo = np.zeros((H, W, 4))
    for j in range(H):
        for i in range(W):
            x0, y0 = fx + i * px, fy + j * py
            blk = a[int(y0 + py * 0.3):int(y0 + py * 0.7) + 1, int(x0 + px * 0.3):int(x0 + px * 0.7) + 1].reshape(-1, 3)
            c = np.median(blk, 0)
            if np.abs(c - bg).sum() < 34: continue                         # fondo
            crudo[j, i] = list(c) + [1]
    return crudo, (px, py)

def a_paleta(crudo, PAL, corr):
    H, W = crudo.shape[:2]; out = np.zeros((H, W, 4), np.uint8)
    ys, xs = np.where(crudo[:, :, 3] > 0)
    for y, x in zip(ys, xs):
        c = np.clip(np.append(crudo[y, x, :3], 1) @ corr, 0, 255)
        k = np.abs(PAL - c).sum(1).argmin(); out[y, x] = list(PAL[k]) + [255]
    return out

def su_figura(g):
    """el trozo más grande (la figura con su alabarda) y lo que lo toca a 3 px o menos (la estela, las chispas, el polvo)"""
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
    base = max(range(len(comps)), key=lambda k: len(comps[k]))
    keep = np.zeros_like(A)
    for (y, x) in comps[base]: keep[y, x] = True
    pend = set(range(len(comps))) - {base}; cambio = True
    while cambio:
        cambio = False; ys, xs = np.where(keep)
        for k in list(pend):
            p = np.array(comps[k])
            if min(np.min(np.abs(ys - y) + np.abs(xs - x)) for (y, x) in p[:: max(1, len(p) // 8)]) <= 3:
                for (y, x) in comps[k]: keep[y, x] = True
                pend.discard(k); cambio = True
    g = g.copy(); g[~keep] = 0
    return g

def cinto(g, CUERO):
    """el centro del cinto de cuero (para colocar el cuerpo en el mismo sitio que el reposo) y el suelo (el pie más bajo)"""
    rgb = g[:, :, :3].astype(int); op = g[:, :, 3] == 255
    m = op & (np.abs(rgb - np.array(CUERO)).sum(2) < 30)
    ys, xs = np.where(m)
    suelo = np.where(op.any(1))[0].max()
    return (xs.mean(), ys.mean()) if len(xs) else (None, None), suelo

def quita_hoja_de_atras(lienzo):
    """en el inicio del tajo la referencia tiene dos hojas doradas: la buena es la de arriba (la alabarda viene de arriba) y
    la de abajo sobra (el usuario lo vio): se borra y el extremo de abajo del asta acaba en su regatón de hierro"""
    import math
    a = np.asarray(lienzo).copy(); H, W = a.shape[:2]
    op = a[:, :, 3] > 0; rgb = a[:, :, :3].astype(int)
    madera = op & (np.abs(rgb - np.array(TH.PAL["Կ"])).sum(2) < 40)
    ys, xs = np.where(madera); i = np.argmax(xs + ys); ex, ey = xs[i], ys[i]           # el extremo de abajo a la derecha
    cerca = (np.abs(xs - ex) + np.abs(ys - ey)) < 14                                   # hacia el cuerpo, por el asta
    ux, uy = xs[cerca].mean() - ex, ys[cerca].mean() - ey; n = math.hypot(ux, uy) or 1; ux, uy = ux / n, uy / n
    for y in range(max(0, ey - 8), min(H, ey + 10)):
        for x in range(max(0, ex - 8), min(W, ex + 10)):
            if not op[y, x] or madera[y, x]: continue
            if (x - ex) * ux + (y - ey) * uy < 3 and math.hypot(x - ex, y - ey) < 8: a[y, x] = 0   # la hoja, la pica y su borde
    k = np.array(TH.PAL["k"] + (255,)); cap = np.array(TH.PAL["Գ"] + (255,))
    for t in range(0, 3):                                                               # el regatón con su contorno
        x, y = int(round(ex - ux * t)), int(round(ey - uy * t))
        if not (0 <= x < W and 0 <= y < H): continue
        a[y, x] = cap if t < 2 else k
        for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= y + dy < H and 0 <= x + dx < W and a[y + dy, x + dx, 3] == 0: a[y + dy, x + dx] = k
    # la estela de este fotograma iba hacia la hoja borrada: fuera entera (el usuario la quiso quitar); solo se respeta la hoja
    # de arriba, que puede compartir algún tono
    hs = np.where(madera); j = np.argmin(hs[0] + hs[1]); hx, hy = hs[1][j], hs[0][j]
    # la estela es lo claro (crema, blanco, piel o polvo claro: la paleta la llevó a esos tonos) fuera de la cara y de la hoja
    cobre = np.zeros((H, W), bool)
    for ch in ("Է", "Ը", "Թ"): cobre |= (a[:, :, 3] > 0) & (np.abs(a[:, :, :3].astype(int) - np.array(TH.PAL[ch])).sum(2) < 20)
    cy_, cx_ = np.where(cobre); cx0, cx1, cy0, cy1 = cx_.min() - 2, cx_.max() + 2, cy_.min() - 2, cy_.max() + 2
    for y in range(H):
        for x in range(W):
            if a[y, x, 3] == 0 or math.hypot(x - hx, y - hy) < 9 or (cx0 <= x <= cx1 and cy0 <= y <= cy1): continue
            if int(a[y, x, :3].astype(int).sum()) > 470: a[y, x] = 0
    ex, ey = W // 2, H // 2                                                             # y la limpieza, en todo el lienzo
    # lo que quedó suelto (trocitos de borde y de estela de menos de 6 píxeles) se quita
    from collections import deque
    vis = np.zeros((H, W), bool)
    for y in range(H):
        for x in range(W):
            if a[y, x, 3] == 0 or vis[y, x]: continue
            q = deque([(y, x)]); vis[y, x] = True; pts = []
            while q:
                cy, cx = q.popleft(); pts.append((cy, cx))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < W and a[ny, nx, 3] > 0 and not vis[ny, nx]: vis[ny, nx] = True; q.append((ny, nx))
            if len(pts) < 6:
                for (py, px_) in pts: a[py, px_] = 0
    lienzo.paste(Image.fromarray(a, "RGBA"), (0, 0))

def main():
    os.makedirs(SAL, exist_ok=True)
    PAL = paleta(); CUERO = TH.PAL["Ծ"]
    ref = np.asarray(M.fotos(TH, solo=["idle"])["idle"]).astype(float)
    im = Image.open(REF).convert("RGB"); A = np.asarray(im).astype(float)
    bg = np.median(A[:8, 600:700].reshape(-1, 3), 0)
    crudos = {f: convertir(A[y0:y1, x0:x1], bg) for f, (x0, y0, x1, y1) in CAJAS.items()}
    for f, (c, p) in crudos.items(): print(f, "paso %.3f × %.3f" % p, c.shape)
    # la corrección de color: la guardia de la referencia contra nuestro reposo, solapados en la mejor posición
    cg = crudos["a5"][0]; ys0, xs0 = np.where(cg[:, :, 3] > 0); best = None
    for dy in range(-40, 40):
        for dx in range(-40, 40):
            X, Y = xs0 + dx, ys0 + dy; ok = (X >= 0) & (X < ref.shape[1]) & (Y >= 0) & (Y < ref.shape[0])
            sc = (ref[Y[ok], X[ok], 3] > 0).sum() - 0.5 * (~ok).sum()
            if best is None or sc > best[0]: best = (sc, dx, dy)
    _, ddx, ddy = best
    X, Y = xs0 + ddx, ys0 + ddy; ok = (X >= 0) & (X < ref.shape[1]) & (Y >= 0) & (Y < ref.shape[0])
    ys, xs, X, Y = ys0[ok], xs0[ok], X[ok], Y[ok]
    m = (ref[Y, X, 3] > 0) & (ref[Y, X, :3].sum(1) > 90)
    corr = np.linalg.lstsq(np.c_[cg[ys[m], xs[m], :3], np.ones(m.sum())], ref[Y[m], X[m], :3], rcond=None)[0]
    print("corrección de color medida con", m.sum(), "píxeles")
    # dónde va el cuerpo: el cinto del reposo
    (cx_r, cy_r), suelo_r = cinto(ref.astype(np.uint8), CUERO)
    W, H = ref.shape[1], ref.shape[0]
    for f, (c, _) in crudos.items():
        g = su_figura(a_paleta(c, PAL, corr))
        (cx, cy), suelo = cinto(g, CUERO)
        dx = int(round(cx_r - cx)) if cx is not None else ddx; dy = int(suelo_r - suelo)
        izq = np.where((g[:, :, 3] > 0).any(0))[0].min(); dx = max(dx, 1 - izq)       # que no se corte la pierna de atrás
        lienzo = Image.new("RGBA", (W, H), (0, 0, 0, 0)); fig = Image.fromarray(g, "RGBA")
        lienzo.paste(fig, (dx, dy), fig)
        cortados = int((g[:, :, 3] > 0).sum() - (np.asarray(lienzo)[:, :, 3] > 0).sum())
        if f == "a1": quita_hoja_de_atras(lienzo)
        nombre = "a5_maqueta" if f == "a5" else f
        lienzo.save(os.path.join(SAL, nombre + ".png")); print(" ", f, "colocado", dx, dy, "píxeles fuera del lienzo", cortados)

if __name__ == "__main__":
    main()
