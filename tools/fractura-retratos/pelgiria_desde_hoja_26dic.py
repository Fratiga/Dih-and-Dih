"""Las hojas de Pelgiria, la Hermandad de Cala Ronca (26-dic-2026, retoques-de-una-vez/pelgiria/hoja_usuario_26dic_<n>.webp):
dos filas (seis y cuatro) con el nombre debajo y el título arriba. Por pedido del usuario, todos de la hoja 1 menos el
Jinete de escudonte, que va de la hoja 2. Cada retrato se corta en su caja (el Jinete y el Contrabandista se tocan) y se
encuadra como Nikaalia: si es más alto que el retrato, desde arriba; si cabe, apoyado abajo. Se limpia como Seosan
(seosan_desde_hoja_26dic.py) y los ojos toman el color exacto de cada tropa.
Uso: python pelgiria_desde_hoja_26dic.py [clase ...] [--assets]   (sin --assets escribe en retoques-de-una-vez/pelgiria/dibujo_26dic/)"""
import os, sys, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import seosan_desde_hoja_26dic as S
import numpy as np
from PIL import Image
A_ASSETS = "--assets" in sys.argv
TRABAJO = os.path.join(AQUI, "retoques-de-una-vez", "pelgiria", "dibujo_26dic")
HOJA = lambda n: os.path.join(AQUI, "retoques-de-una-vez", "pelgiria", "hoja_usuario_26dic_%d.webp" % n)
# clave -> (hoja, x0, x1, y de arriba, y de abajo): y de abajo es el borde recto del retrato; arriba, sin el título ni los nombres
CAJAS = {"guerrero": (1, 12, 250, 40, 331), "cazador": (1, 299, 510, 40, 331), "arcanista": (1, 526, 762, 32, 331),
         "paladin": (2, 723, 941, 40, 353), "picaro": (1, 1064, 1268, 40, 331), "barrilero": (1, 1309, 1510, 14, 331),
         "tortuga": (1, 14, 275, 362, 655), "cirujano": (1, 309, 507, 362, 655), "lider": (1, 562, 790, 362, 655),
         "piquero": (1, 803, 990, 362, 655)}
TODAS = list(CAJAS)
SOLO_LA_PIEZA = {"paladin", "picaro"}
DX = {"tortuga": 1}           # más ancha que el retrato: se encuadra desde la izquierda (la cabeza) y se recorta la cola
S.OJO = {k: (143, 244, 234) for k in TODAS}; S.OJO.update({"barrilero": (255, 176, 96), "tortuga": (240, 224, 128)})
S.OJOS = {k: [] for k in TODAS}
S.TOL_BG = {k: -1 for k in TODAS}           # el fondo ya se quita al pasar (conversor y relleno a la vez)
S.HUECO_MIN = {}; S.TOL_HUECO = {}
S.TOL_HALO = {k: 0 for k in TODAS}; S.BG_FIJO = (34, 33, 36)    # el perfil negro está a 24 del fondo: lo de menos de 14 en el borde es halo

def ojos_por_color(ruta, oc):
    """los ojos de la hoja (el brillo cian, o el ámbar del barrilero y el amarillo de la tortuga): los píxeles claros
    cercanos al color de ojo de la tropa, a la altura de la cara"""
    p = Image.open(ruta).convert("RGBA").load()
    return [(x, y) for y in range(4, 50) for x in range(60) if p[x, y][3] and max(p[x, y][:3]) > 150 and sum(abs(p[x, y][t] - oc[t]) for t in range(3)) < 110]

def pasar(pedidos):
    from compania_desde_hoja import celdas, W as W_, H as H_
    hojas = {}
    for clave, (n, x0, x1, yt, yb) in CAJAS.items():
        if pedidos and clave not in pedidos: continue
        if n not in hojas:
            a = np.asarray(Image.open(HOJA(n)).convert("RGB")).astype(int)
            bg = tuple(int(v) for v in np.median(a[-4:].reshape(-1, 3), 0)); hojas[n] = (a, bg, np.abs(a - np.array(bg)).max(2) > 22)
        a, bg, m = hojas[n]
        filas = np.where(m[yt:yb + 1, x0:x1 + 1].any(1))[0]; top = yt + int(filas[0])
        cols = np.where(m[top:yb + 1, x0:x1 + 1].any(0))[0]; xa, xb = x0 + int(cols[0]), x0 + int(cols[-1])
        cel, fon, px, py = celdas(a, xa, xb, top, yb, bg)
        if abs(py - px) / px > 0.08:
            os.environ["PX_FIJO"] = "%.3f" % px
            try: cel, fon, px, py = celdas(a, xa, xb, top, yb, bg)
            finally: del os.environ["PX_FIJO"]
        h, w = cel.shape[:2]; dx = DX.get(clave, (w - W_) // 2)
        y0c = -1 if h > H_ else h - H_
        # fondo = lo que el conversor da por fondo Y alcanza un relleno desde fuera por celdas casi del color del fondo
        # (el conversor solo se comía el perfil negro, que el relleno no cruza; el relleno solo se colaba en las telas
        # oscuras, que el conversor respeta)
        from collections import deque
        parecido = lambda c: max(abs(int(c[t]) - bg[t]) for t in range(3)) <= 4 and int(max(c)) - int(min(c)) <= 5   # el gris casi exacto del fondo: lo de transición (más oscuro) se queda y se lee como perfil
        llega = np.zeros((h, w), bool); cola = deque([(j, i) for j in range(h) for i in (0, w - 1)] + [(j, i) for i in range(w) for j in (0,)])
        while cola:
            j, i = cola.popleft()
            if not (0 <= j < h and 0 <= i < w) or llega[j, i] or not parecido(cel[j, i]): continue
            llega[j, i] = True; cola.extend(((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)))
        fuera = llega
        out = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); o = out.load()
        for j in range(H_):
            for i in range(W_):
                cj, ci = y0c + j, i + dx
                if 0 <= cj < h and 0 <= ci < w and not fuera[cj, ci]: o[i, j] = tuple(int(v) for v in cel[cj, ci]) + (255,)
        ruta = os.path.join(TRABAJO, "pelgiria", clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True); out.save(ruta)
        print("%-10s hoja %d, píxel %.2f x %.2f, %d x %d celdas, cuadro desde la fila %d" % (clave, n, px, py, w, h, y0c))

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")]
    pasar(pedidos)
    for clave in TODAS:
        if pedidos and clave not in pedidos: continue
        ruta = os.path.join(TRABAJO, "pelgiria", clave + ".png")
        S.OJOS[clave] = ojos_por_color(ruta, S.OJO[clave])
        c, n = S.limpiar(ruta, clave)
        if clave in SOLO_LA_PIEZA:                        # restos del vecino que se metía en la caja: solo la pieza principal
            from collections import deque
            im = Image.open(ruta).convert("RGBA"); p = im.load(); visto = set(); piezas = []
            for y0 in range(76):
                for x0 in range(60):
                    if (x0, y0) in visto or not p[x0, y0][3]: continue
                    comp = []; cola = deque([(x0, y0)])
                    while cola:
                        q = cola.popleft()
                        if q in visto or not (0 <= q[0] < 60 and 0 <= q[1] < 76) or not p[q][3]: continue
                        visto.add(q); comp.append(q); cola.extend((q[0] + dx, q[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
                    piezas.append(comp)
            for comp in sorted(piezas, key=len)[:-1]:
                for q in comp: p[q] = (0, 0, 0, 0)
            im.save(ruta)
        print("  %-10s %d píxeles sueltos de dentro corregidos, %d de ojos" % (clave, c, n))
        if A_ASSETS:
            ver = os.path.join(AQUI, "versiones", "pelgiria", clave); os.makedirs(ver, exist_ok=True)
            dest = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "pelgiria", clave + ".png")
            shutil.copy(ruta, os.path.join(ver, "01_hoja_usuario_26dic.png")); shutil.copy(ruta, dest)
