"""Jinete (Caballeros del Reino, Brurland): jinete de diseño propio sobre el caballo del usuario, que se conserva píxel a
píxel (cabeza, orejas, crin, cuello y sus contornos). El jinete, ágil: barbuta con la abertura en T (los ojos en la
ranura), sobreveste granate, una sola hombrera, tahalí de cuero cruzado y la lanza apoyada detrás del hombro (sin brazos a la vista, como en el original) con su
banderola del Reino. Misma técnica y paleta que brurland_piquero.py.
Uso: python brurland_jinete.py [carpeta_destino]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from retrato_px import Retrato, mezcla, guardar, W, H
from compania_retratos import caballo
from brurland_piquero import paleta_brurland, ACERO, BRILLO, GRANATE, BLANCO, MADERA, CARPETA

AQUI = os.path.dirname(os.path.abspath(__file__))
OJO = (255, 200, 106)
CUERO = (120, 84, 56)

def mascara_caballo():
    """los píxeles del caballo del usuario: la cabeza y el cuello, las orejas y los contornos que los tocan"""
    ref = Image.open(os.path.join(AQUI, "referencias", "caballo_brurland.png")).convert("RGBA"); p = ref.load()
    cab = caballo(Retrato(OJO), (60, 40, 30), (200, 150, 100))
    m = set(cab)
    m |= {(x, y) for x in range(43, W) for y in range(0, 35) if p[x, y][3]}                       # las orejas
    for (x, y) in list(cab):                                                                        # el contorno de la quijada
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1)):
            q = (x + dx, y + dy)
            if 0 <= q[0] < W and 0 <= q[1] < H and p[q][3] and max(p[q][:3]) < 36: m.add(q)
    return ref, m

def jinete():
    r = Retrato(OJO)
    r.fuerte = ()
    # la lanza apoyada detrás del hombro (el cuerpo la tapa), con su banderola blanca y roja de dos puntas
    r.trazo([(7, 76), (7, 4)], 2, MADERA, "lanza")
    r.forma([(6, 4), (7, 0), (9, 4), (7, 6)], BRILLO, "lanza_punta", suave=False)
    r.forma([(9, 7), (19, 8), (15, 11), (19, 14), (9, 15)], BLANCO, "banderola", suave=False)
    r.trazo([(10, 11), (14, 11)], 1, GRANATE, "_banderola_cruz")
    r.trazo([(12, 9), (12, 13)], 1, GRANATE, "_banderola_cruz2")
    # el cuerpo: sobreveste granate, hombros anchos de jinete
    r.forma([(0, 76), (1, 50), (6, 42), (16, 38), (28, 38), (40, 42), (48, 50), (50, 76)], GRANATE, "sobreveste", suave=False)
    # la hombrera izquierda, de láminas
    r.forma([(0, 56), (1, 45), (6, 39), (16, 37), (23, 41), (23, 48), (14, 54)], ACERO, "hombrera", suave=False)
    r.trazo([(2, 50), (10, 47), (22, 46)], 1, mezcla(ACERO, (40, 46, 50), 0.3), "_lamina")
    # el tahalí de cuero cruzado con su hebilla
    r.trazo([(14, 40), (44, 76)], 3, CUERO, "tahali")
    r.forma([(26, 55), (30, 55), (30, 59), (26, 59)], (200, 170, 110), "hebilla", suave=False)
    # la barbuta: copa redonda que baja hasta el cuello, con la abertura en T
    r.forma([(13, 36), (13, 20), (17, 13), (25, 10), (33, 13), (37, 20), (37, 36), (25, 38)], ACERO, "barbuta")
    r.trazo([(25, 11), (25, 18)], 1, BRILLO, "_cresta")
    r.forma([(17, 19), (33, 19), (33, 22), (28, 22), (28, 33), (22, 33), (22, 22), (17, 22)], (34, 36, 40), "barbuta_t", suave=False)
    r.ojos([(19, 20), (29, 20)], 2)
    r.trazo([(15, 25), (16, 17), (20, 13)], 1, BRILLO, "_brillo_barbuta")
    return r

if __name__ == "__main__":
    destino = sys.argv[1] if len(sys.argv) > 1 else CARPETA
    pal = paleta_brurland()
    os.makedirs(destino, exist_ok=True)
    ruta = os.path.join(destino, "jinete.png")
    guardar(jinete(), ruta, OJO)
    im = Image.open(ruta).convert("RGBA"); p = im.load()
    for y in range(H):
        for x in range(W):
            c = p[x, y]
            if not c[3] or c[:3] == OJO: continue
            p[x, y] = min(pal, key=lambda q: (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2) + (255,)
    ref, m = mascara_caballo(); pr = ref.load()
    for (x, y) in m: p[x, y] = pr[x, y]
    im.save(ruta)
    print("ok", ruta)
