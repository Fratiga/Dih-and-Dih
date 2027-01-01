"""La hoja nueva de Seosan del usuario (26-dic-2026, retoques-de-una-vez/seosan/hoja_usuario_26dic.webp): ya viene
coloreada y sombreada por él, así que se pasa tal cual a PNG de 60 x 76 (método de hijos_desde_hoja.py) y se limpia
de píxeles sueltos:
  - las motas separadas de la figura (trozos del nombre y restos del fondo);
  - los píxeles aislados (sin ningún vecino, ni en diagonal) y los restos del halo del fondo en la punta de un trazo;
  - dentro del dibujo, un píxel aislado de un color muy distinto a todos los de alrededor toma el color de su entorno.
Los ojos se ponen del color exacto de cada tropa (el que brilla en el juego).
Uso: python seosan_desde_hoja_26dic.py [clase ...] [--assets]   (sin --assets escribe en retoques-de-una-vez/seosan/dibujo_26dic/)"""
import os, sys, shutil
from collections import deque
AQUI = os.path.dirname(os.path.abspath(__file__))
A_ASSETS = "--assets" in sys.argv
TRABAJO = os.path.join(AQUI, "retoques-de-una-vez", "seosan", "dibujo_26dic")
os.environ["PX_MIN"] = "2"
os.environ["DEST_RETRATOS"] = TRABAJO
sys.path.insert(0, AQUI)
import hijos_desde_hoja as H
from PIL import Image

H.HOJA = os.path.join(AQUI, "retoques-de-una-vez", "seosan", "hoja_usuario_26dic.webp")
H.CARPETA = "seosan"
H.ORDEN = [["arcanista", "cazador", "guerrero", "hostigador", "kirin", "lider"],
           ["maestro", "monje", "paladin", "picaro", "piquero"]]
H.OJO = {k: (168, 240, 200) for k in sum(H.ORDEN, [])}
H.ESPEJO = set(); H.SIN_OJOS = set(H.OJO); H.FUERA = {}; H.HUECOS = set(); H.CENTRAR = True; H.MASCARA_CELDAS = True
H.RELLENAR = {}
H.TOL_FONDO = {"picaro": 3, "piquero": 3}     # el negro del shinobi y el sombrero del lancero, casi del color del fondo
H.MOTA_MIN = {k: 25 for k in sum(H.ORDEN, [])}
TOL_BG = {}
TOL_HALO = {}
BG_FIJO = None
TOL_HUECO = {"paladin": 14}
OJOS = {"arcanista": [(29, 26), (30, 26), (35, 26), (36, 26)], "cazador": [(28, 32), (32, 32), (33, 32)],
        "guerrero": [(31, 24), (32, 24)], "hostigador": [(17, 34), (18, 34), (23, 34), (24, 34)], "kirin": [(25, 28), (25, 29)],
        "lider": [(23, 29), (24, 29), (33, 29), (34, 29)], "maestro": [(34, 28), (35, 28), (39, 28), (40, 28)],
        "monje": [(28, 30), (29, 30), (34, 30), (35, 30)], "paladin": [(27, 27), (28, 28), (35, 27)],
        "picaro": [(29, 29), (30, 29), (37, 29), (38, 29)], "piquero": [(24, 32), (31, 32)]}
HUECO_MIN = {"hostigador": 6, "piquero": 6, "paladin": 6}          # fondo encerrado: solo en las tropas que lo tengan (la ropa verde se parece al fondo)
OJO = {k: (168, 240, 200) for k in sum(H.ORDEN, [])}
OJO.update({"paladin": (255, 138, 90), "lider": (255, 211, 106), "kirin": (240, 240, 160)})

def limpiar(ruta, clave):
    im = Image.open(ruta).convert("RGBA"); p = im.load(); W, Hh = im.size
    op = lambda x, y: 0 <= x < W and 0 <= y < Hh and p[x, y][3] > 0
    # 0) el fondo verde de la hoja (el conversor solo quita fondos grises): relleno desde los bordes del cuadro sobre lo que
    #    se parece al fondo; el contorno negro de las figuras lo frena
    borde = [p[x, y][:3] for x in range(W) for y in (0, 1) if p[x, y][3]] + [p[x, y][:3] for y in range(Hh) for x in (0, 1, W - 2, W - 1) if p[x, y][3]]
    bg = tuple(sorted(c[t] for c in borde)[len(borde) // 2] for t in range(3)) if borde else (0, 0, 0)
    if BG_FIJO: bg = BG_FIJO                     # el verde de la hoja, si ya llega sin fondo (los bordes son figura)
    fondo = lambda c: max(abs(c[t] - bg[t]) for t in range(3)) <= TOL_BG.get(clave, 16)
    cola = deque([(x, y) for x in range(W) for y in (0, Hh - 1)] + [(x, y) for y in range(Hh) for x in (0, W - 1)]); visto = set()
    while cola:
        q = cola.popleft()
        if q in visto or not (0 <= q[0] < W and 0 <= q[1] < Hh): continue
        visto.add(q)
        c = p[q]
        if c[3] and not fondo(c): continue
        p[q] = (0, 0, 0, 0); cola.extend(((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)))
    # 0a) el halo: píxeles del borde (tocan lo transparente) del color del fondo, que la mezcla de la hoja dejó pegados
    for _ in range(2):
        if not TOL_HALO.get(clave): break
        quitar = [(x, y) for y in range(Hh) for x in range(W) if op(x, y) and max(abs(p[x, y][t] - bg[t]) for t in range(3)) <= TOL_HALO[clave]
                  and any(not op(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for q in quitar: p[q] = (0, 0, 0, 0)
    # 0b) el fondo encerrado (entre el arco y el cuerpo, entre los bigotes del kirin...): manchas del color del fondo
    justo = lambda c: max(abs(c[t] - bg[t]) for t in range(3)) <= TOL_HUECO.get(clave, 6)       # casi idéntico al fondo: la ropa verde no
    visto = set()
    for y0 in range(Hh):
        for x0 in range(W):
            if (x0, y0) in visto or not op(x0, y0) or not justo(p[x0, y0]): continue
            comp = []; cola = deque([(x0, y0)])
            while cola:
                q = cola.popleft()
                if q in visto or not op(*q) or not justo(p[q]): continue
                visto.add(q); comp.append(q); cola.extend(((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)))
            if len(comp) >= HUECO_MIN.get(clave, 10 ** 6):
                for q in comp: p[q] = (0, 0, 0, 0)
    # 1) los píxeles aislados: sin ningún vecino, ni en diagonal (las líneas finas en diagonal, como una jabalina o un
    #    bigote, se tocan solo por la esquina y no son sueltos); y los restos del halo del fondo en la punta de un trazo
    V8 = [(dx, dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy]
    for _ in range(2):
        quitar = []
        for y in range(Hh - 1):
            for x in range(W):
                if not op(x, y): continue
                n = sum(op(x + dx, y + dy) for dx, dy in V8)
                if n == 0 or (n == 1 and max(abs(p[x, y][t] - bg[t]) for t in range(3)) <= TOL_HALO.get(clave, 30)): quitar.append((x, y))
        for q in quitar: p[q] = (0, 0, 0, 0)
    # 2) las motas separadas (menos de 25 píxeles unidos, contando las diagonales)
    visto = set()
    for y0 in range(Hh):
        for x0 in range(W):
            if (x0, y0) in visto or not op(x0, y0): continue
            comp = []; cola = deque([(x0, y0)])
            while cola:
                q = cola.popleft()
                if q in visto or not op(*q): continue
                visto.add(q); comp.append(q); cola.extend((q[0] + dx, q[1] + dy) for dx, dy in V8)
            if len(comp) < 25:
                for q in comp: p[q] = (0, 0, 0, 0)
    # 3) dentro: un píxel muy distinto de sus ocho vecinos, que entre ellos se parecen, toma su color (no en los ojos)
    dif = lambda a, b: sum(abs(a[t] - b[t]) for t in range(3))
    cambios = []
    for y in range(1, Hh - 1):
        for x in range(1, W - 1):
            if not op(x, y): continue
            vec = [p[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy)]
            if any(v[3] == 0 for v in vec): continue
            c = p[x, y]
            if min(dif(c, v) for v in vec) < 60: continue
            med = tuple(sorted(v[t] for v in vec)[4] for t in range(3))
            if max(dif(v, med) for v in vec) > 90: continue
            cambios.append(((x, y), med))
    for q, med in cambios: p[q] = med + (255,)
    # 4) los ojos, del color exacto de la tropa (el que brilla en el juego), en los píxeles que son ojo en la hoja
    oc = OJO[clave]; n = 0
    for q in OJOS[clave]:
        if p[q][3]: p[q] = oc + (255,); n += 1
    im.save(ruta)
    return len(cambios), n

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")]
    H.pasar(pedidos)
    for clave in sum(H.ORDEN, []):
        if pedidos and clave not in pedidos: continue
        ruta = os.path.join(TRABAJO, "seosan", clave + ".png")
        c, n = limpiar(ruta, clave); print("  %-11s %d píxeles sueltos de dentro corregidos, %d de ojos" % (clave, c, n))
        if A_ASSETS:
            ver = os.path.join(AQUI, "versiones", "seosan", clave); os.makedirs(ver, exist_ok=True)
            dest = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "seosan", clave + ".png")
            antes = os.path.join(ver, "03_antes_hoja_26dic.png")
            if not os.path.exists(antes): shutil.copy(dest, antes)
            shutil.copy(ruta, os.path.join(ver, "04_hoja_usuario_26dic.png")); shutil.copy(ruta, dest)
