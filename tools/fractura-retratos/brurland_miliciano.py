"""Miliciano (Caballeros del Reino): retoque del casco del dibujo del usuario, que tenía la copa y el ala casi de un solo
color. Se le da volumen con los tonos de su propia paleta, desplazando cada tono un escalón según dónde cae: hacia la luz
arriba a la izquierda, hacia la sombra abajo a la derecha. Así las marcas de martillado, la banda y las mellas se quedan,
pero la copa y el ala se leen redondas. Los contornos no se tocan.
Uso: python brurland_miliciano.py ORIGEN DESTINO"""
import sys
from PIL import Image

ESCALA = [(230, 225, 212), (165, 158, 140), (153, 137, 109), (118, 107, 85), (88, 82, 72), (54, 46, 38)]

def retocar(origen, destino):
    im = Image.open(origen).convert("RGBA"); p = im.load()
    nuevo = {}
    for y in range(10, 32):
        for x in range(8, 50):
            c = p[x, y]
            if not c[3] or c[:3] not in ESCALA[1:5]: continue
            i = ESCALA.index(c[:3])
            if y <= 25:   # la copa: de la luz (izquierda, arriba) a la sombra (derecha)
                t = (x - 20) / 19.0 * 0.8 + (y - 11) / 14.0 * 0.2
                d = -1 if t < 0.32 else 0 if t < 0.52 else 1 if t < 0.74 else 2
            else:         # el ala: el canto de arriba en luz por la izquierda; abajo y a la derecha, en sombra
                arriba = not (p[x, y - 1][3] and p[x, y - 1][:3] in ESCALA[1:5])
                d = -1 if (arriba and x < 34) else 2 if (y >= 30 and x > 30) else 1 if (y >= 29 or x > 36) else 0
            nuevo[(x, y)] = ESCALA[max(1, min(5, i + d))]
    for q, col in nuevo.items(): p[q] = col + (255,)
    # el brillo del hierro: una franja corta dentro de la copa, arriba a la izquierda
    for (x, y) in ((26, 12), (25, 13), (24, 14), (24, 15), (23, 16), (23, 17), (22, 18)):
        if p[x, y][3] and p[x, y][:3] in ESCALA[1:5]: p[x, y] = ESCALA[0] + (255,)
    im.save(destino)

if __name__ == "__main__":
    retocar(sys.argv[1], sys.argv[2])
