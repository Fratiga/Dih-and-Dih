"""Retoque de las manos de los retratos de Dolbred (pedido del usuario: «las manos de la mayoría tienen una cantidad
incorrecta de dedos»). Cada mano se borra y se vuelve a dibujar a mano, píxel a píxel, con cuatro dedos y el pulgar, en
el mismo sitio y con el pulgar del mismo lado que en el dibujo del usuario. Los colores salen de la propia mano vieja
(claro, medio y oscuro por percentiles), así que no cambia el tono.
Parte siempre de versiones/academia-arcana-de-dolbred/<clase>/01_hoja_usuario.png y guarda 02_manos.png.
Uso: python retoque_manos_dolbred.py [clase ...]"""
import os, sys
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
FAC = "academia-arcana-de-dolbred"
RET = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", FAC)
VER = os.path.join(AQUI, "versiones", FAC)

lum = lambda c: (c[0] * 3 + c[1] * 6 + c[2]) / 10

# mano abierta, el dorso hacia nosotros y los dedos arriba: meñique, anular, corazón (el más largo) e índice, cada uno de
# un píxel con un hueco entre ellos, y el pulgar saliendo en diagonal por el lado de dentro (aquí, a la derecha)
ABIERTA = ["....L.....",
           "..L.L.L...",
           "..L.L.L...",
           "L.L.L.L...",
           "L.L.L.L..L",
           "LLLLLLL.L.",
           "MLLLLLLL..",
           "MMLLLLLM..",
           "MMMLLLMM..",
           ".MMMMMMD..",
           ".DMMMMDD..",
           "..DMMMD..."]

ABIERTA_P = ["....L....",       # la misma, más pequeña (manos del Ilusionista)
             "..L.L.L..",
             "L.L.L.L..",
             "L.L.L.L..",
             "L.L.L.L.L",
             "LLLLLLLL.",
             "MLLLLLLM.",
             "MMLLLLMM.",
             ".MMMMMMD.",
             "..DMMMD..",
             "..DMMD..."]

espejo = lambda g: [r[::-1] for r in g]

# puño que agarra un asta vertical, visto por los nudillos: el pulgar asoma arriba y debajo van los cuatro dedos, cada uno
# una franja clara con una línea oscura entre ellos (el meñique, más corto); la luz viene de la izquierda
PUNO = ["..LLM..",
        ".DMMMD.",
        "DLLLLMD",
        "DMMMMDD",
        "DLLLLMD",
        "DMMMMDD",
        "DLLLLMD",
        "DMMMMDD",
        ".DLLMD."]
tostado = lambda c: c[3] and lum(c) >= 70 and c[0] > c[2] + 12 and c[0] >= c[1] - 4

# por clase: lista de manos (caja que se borra x0, y0, x1, y1 incluidas; plantilla; esquina; fondo: "tunica" rellena con
# el color de la ropa de la fila, "vacio" deja transparente y perfila en negro; conservar: los píxeles oscuros de la
# manga que no se tocan, como función (x, y) -> bool)
MANOS = {
    "arcanista": [dict(caja=(18, 53, 30, 66), plantilla=ABIERTA, en=(19, 54), fondo="tunica"),
                  dict(caja=(35, 53, 46, 66), plantilla=espejo(ABIERTA), en=(36, 54), fondo="tunica")],
    "guerrero": [dict(caja=(43, 51, 51, 61), plantilla=PUNO, en=(44, 52), fondo="encima")],
    "archimago": [dict(caja=(47, 45, 55, 57), plantilla=PUNO, en=(48, 47), fondo="encima")],
    "piquero": [dict(caja=(41, 39, 51, 49), plantilla=PUNO, en=(43, 40), fondo="encima")],
    # el Cartógrafo no se toca: el usuario lo prefiere como lo dibujó
    "lider": [dict(caja=(42, 62, 51, 71), plantilla=PUNO, en=(43, 62), fondo="encima")],
    "alquimista": [dict(caja=(44, 48, 54, 58), plantilla=PUNO, en=(45, 49), fondo="encima"),
                   dict(caja=(13, 69, 23, 75), plantilla=PUNO, en=(15, 69), fondo="encima")],
    "picaro": [dict(caja=(0, 49, 11, 59), plantilla=ABIERTA_P, en=(1, 49), fondo="vacio", conservar=lambda x, y: x >= 10 or (x >= 8 and y >= 59)),
               dict(caja=(49, 38, 59, 48), plantilla=espejo(ABIERTA_P), en=(50, 38), fondo="vacio", conservar=lambda x, y: x <= 50 and y >= 46)],
}

def retocar(clave):
    base = os.path.join(VER, clave, "01_hoja_usuario.png")
    im = Image.open(base).convert("RGBA"); p = im.load(); W, H = im.size
    K = (20, 16, 22, 255)
    for m in MANOS[clave]:
        x0, y0, x1, y1 = m["caja"]; cons = m.get("conservar", lambda x, y: False)
        # los colores de la mano vieja
        es_piel = tostado if m["fondo"] == "encima" else (lambda c: c[3] and lum(c) >= 70)
        piel = sorted((p[x, y] for x in range(x0, x1 + 1) for y in range(y0, y1 + 1) if es_piel(p[x, y])), key=lum)
        L, M, D = piel[int(len(piel) * 0.85)], piel[len(piel) // 2], piel[int(len(piel) * 0.2)]
        # borrar
        for y in range(y0, y1 + 1):
            ropa = [p[x, y] for x in range(max(0, x0 - 4), min(W, x1 + 5)) if p[x, y][3] and 32 <= lum(p[x, y]) < 70]
            ropa = sorted(ropa, key=lum)[len(ropa) // 2] if ropa else (0, 0, 0, 0)
            for x in range(x0, x1 + 1):
                if cons(x, y) or not p[x, y][3]: continue
                if m["fondo"] == "encima":            # lo que queda de la mano vieja fuera del puño nuevo: el color de al lado
                    ex, ey = m["en"]; gh, gw = len(m["plantilla"]), len(m["plantilla"][0])
                    dentro = ex <= x < ex + gw and ey <= y < ey + gh and m["plantilla"][y - ey][x - ex] in "LMD"
                    if tostado(p[x, y]) and not dentro:
                        for d_ in range(1, 6):
                            v = [p[x + s_ * d_, y] for s_ in (-1, 1) if 0 <= x + s_ * d_ < W and p[x + s_ * d_, y][3] and not tostado(p[x + s_ * d_, y]) and not (x0 <= x + s_ * d_ <= x1 and ey <= y < ey + gh and ex <= x + s_ * d_ < ex + gw)]
                            if v: p[x, y] = v[0]; break
                    continue
                if m["fondo"] == "tunica":
                    if lum(p[x, y]) >= 70 or lum(p[x, y]) < 32: p[x, y] = ropa
                else: p[x, y] = (0, 0, 0, 0)
        # dibujar
        ex, ey = m["en"]; puesto = set()
        for j, fila in enumerate(m["plantilla"]):
            for i, ch in enumerate(fila):
                if ch in "LMD" and 0 <= ex + i < W and 0 <= ey + j < H: p[ex + i, ey + j] = {"L": L, "M": M, "D": D}[ch]; puesto.add((ex + i, ey + j))
        for _ in range(2):                       # los huecos que quedan entre la mano y la manga se rellenan
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    if p[x, y][3]: continue
                    vec = [p[x + dx, y + dy] for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < H and p[x + dx, y + dy][3]]
                    if len(vec) >= 3: p[x, y] = D; puesto.add((x, y))
        if m["fondo"] == "vacio":                # el perfil negro alrededor, solo donde hay vacío
            for (x, y) in list(puesto):
                for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (x + dx, y + dy)
                    if 0 <= q[0] < W and 0 <= q[1] < H and q not in puesto and not p[q][3]: p[q] = K
    im.save(os.path.join(RET, clave + ".png")); im.save(os.path.join(VER, clave, "02_manos.png"))
    print("ok", clave)

if __name__ == "__main__":
    for k in (sys.argv[1:] or list(MANOS)): retocar(k)
