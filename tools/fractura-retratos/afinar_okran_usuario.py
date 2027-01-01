"""Afina los retratos de Okran que hizo el usuario (picaro, jinete, hostigador) sin tocar la pose:
  1. quita los píxeles del fondo morado que quedaron encerrados al pasar sus imágenes (desde_imagen.py solo borraba
     el fondo unido al borde);
  2. al lobo del Arquero le da el estilo del lobo del Jinete: pelaje carbón, morro crema con la línea del labio,
     ojos rojo-anaranjados con el ceño, mechones en las mejillas y un collar de cuero con tachuelas. Misma silueta.
Uso: python afinar_okran_usuario.py [carpeta_de_retratos]"""
import os, sys
from PIL import Image

DEST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "..", "assets", "fractura", "retratos")
FONDO = (40, 35, 46)

def limpiar_fondo(im):
    p = im.load(); n = 0
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = p[x, y]
            if a and max(abs(r - FONDO[0]), abs(g - FONDO[1]), abs(b - FONDO[2])) <= 13 and b >= r: p[x, y] = (0, 0, 0, 0); n += 1
    return n

# la paleta del lobo del Jinete
CONT = (14, 12, 14); SOMBRA2 = (24, 21, 22); SOMBRA = (38, 33, 33); BASE = (52, 49, 48); MEDIO = (66, 63, 59); LUZ = (82, 78, 73)
CREMA = (166, 158, 141); CREMA_S = (132, 124, 110); CREMA_L = (184, 176, 158)
CUERO = (51, 44, 36); METAL = (122, 116, 108); METAL_L = (176, 170, 160)
OJO = (236, 124, 40); OJO_S = (120, 32, 30); BOCA = (70, 26, 30); DIENTE = (226, 218, 200)

# el lobo del Arquero dibujado a mano, píxel a píxel (columnas x = 37..59, filas y = 28..75).
# "." deja lo que haya (y dentro de la zona del lobo, lo deja transparente)
LOBO_ARQUERO = {
 27: "...K...............K...",
 28: "..KlK.............KsK..",
 29: "..KlpK...........KpsK..",
 30: "..KlppK.........KppsK..",
 31: "..KlppsK.......KsppsK..",
 32: "..KlpppsK.....KspppbK..",
 33: "..KlpppsmK...KmsppbbK..",
 34: "..KlmppsmlKKKmmsppbbK..",
 35: "..KlmmpmllldsmmmbpbbK..",
 36: "..KlmmmllllssmmmmbbbK..",
 37: "..KlmlllllldsmmmmbbbsK.",
 38: "..KllllllllssmmmmbbbsK.",
 39: ".KlllllllllssmmmmbbbbsK",
 40: ".KmllllllllssmmmmbbbbsK",
 41: ".KmmlllllllssmmmmbbbbsK",
 42: ".KmmmlllllldsmmmbbbbbsK",
 43: ".KmmmKKllllssmmmbKKbbsK",
 44: ".KmmmmlKKllssmmKKbbbbsK",
 45: ".KmmmmKreKlssmKerKbbbsK",
 46: "KcmmmmssslhmmbbsssbbbqK",
 47: "KcCmmmmsslhmmbbsbbbbqqK",
 48: "KcCcccmsslhmmbbssqqqqqK",
 49: "KcCCcccsslmmbbbssqqqqqK",
 50: ".KcCccccslmmbbbsqqqqqdK",
 51: "KccCcccssKNKKKKsqqqqqqK",
 52: "KKcccccqssKKKKssqqqqdKs",
 53: "KbKcccqKsssKKsssKqqdKss",
 54: "KmbKqssKTottttoTKssKbss",
 55: "KmbbKssKTooooooTKssKbss",
 56: "KmbbsKsKFoTooToFKdKsbss",
 57: "KmbbbsKdKoTttToKdsKsbss",
 58: "KmlbsbmsKKqqqKKsbsdbsss",
 59: "KLWLLWLLWLLWLLWLLWLLWLL",
 60: "KLMLLMLLMLLMLLMLLMLLMLL",
 61: "Kdddddddddddddddddddddd",
 62: "Kmlhlhlhlhlhlhmbbbbssdd",
 63: "Kmllhlhlhlhlhlmmbbbssdd",
 64: "Kmmlhlhlhlhlhmmbbbbssdd",
 65: "Kmmmlhlhlhlhmmmbbbbssdd",
 66: "Kbmmmlhlhlhmmmbbbbbssdd",
 67: "Kbmmmmlhlhmmmmbbbbbssdd",
 68: "Kbbmmmmlhmmmmbbbbbbssdd",
 69: "Kbbmmmmmlmmmmbbbbbbssdd",
 70: "Kbbbmmmmmmmmbbbbbbbssdd",
 71: "Ksbbbmmmmmmmbbbbbbbssdd",
 72: "Ksbbbbmmmmmbbbbbbbbssdd",
 73: "Kssbbbbmmmmbbbbbbbsssdd",
 74: "Kssbbbbbmmbbbbbbbbsssdd",
 75: "Ksssbbbbbbbbbbbbbbsssdd",
}
# la paleta sacada del lobo del Jinete del usuario (medida en su imagen)
COLORES = {"K": (19, 17, 20), "d": (29, 29, 32), "s": (42, 38, 37), "b": (48, 45, 42), "m": (65, 60, 57), "l": (74, 73, 70),
           "h": (94, 86, 77), "c": (152, 145, 128), "C": (169, 158, 130), "q": (124, 116, 100), "p": (75, 61, 52),
           "e": (240, 132, 40), "r": (128, 36, 28), "N": (96, 92, 96), "o": (40, 20, 22), "t": (153, 146, 130), "F": (154, 135, 102),
           "T": (169, 151, 114), "g": (118, 52, 56), "L": (51, 44, 36), "M": (122, 106, 93), "W": (168, 156, 136)}
ESCALA_PELO = "Kdsbmlh"

def lobo_arquero(im):
    p = im.load()
    for y, fila in LOBO_ARQUERO.items():
        assert len(fila) == 23, (y, len(fila))
        for i, ch in enumerate(fila):
            x = 37 + i
            if ch == ".":
                if (y < 52 and x >= 39) or y >= 52: p[x, y] = (0, 0, 0, 0)
            else:
                if ch in "bml" and ((x * 7 + y * 13) % 11 == 0 or (x * 5 + y * 3) % 17 == 0):
                    k = ESCALA_PELO.index(ch); ch = ESCALA_PELO[k + (1 if (x + y) % 2 else -1)]
                p[x, y] = COLORES[ch] + (255,)
    C = lambda ch: COLORES[ch] + (255,)
    # el collar sigue la curva del cuello: más bajo en el centro (y = 61) que en los lados (y = 59)
    for i in range(23):
        x = 37 + i; yc = 59 + round(2 * (1 - ((i - 11) / 11.0) ** 2))
        for y in range(59, yc): p[x, y] = C("m" if i < 8 else "b" if i < 17 else "s")
        p[x, yc] = C("W" if i % 3 == 2 else "L"); p[x, yc + 1] = C("M" if i % 3 == 2 else "L"); p[x, yc + 2] = C("d")
        if i == 0: p[x, yc] = p[x, yc + 1] = C("K")
        if 8 <= i <= 15 and yc > 59: p[x, 59] = C("K")       # el borde de abajo de la barbilla
    # mechones de pelo en el contorno izquierdo del cuello y el pecho (el borde deja de ser una línea recta)
    for y in (55, 60, 65, 70):
        p[36, y] = C("K"); p[35, y + 1] = C("K"); p[36, y + 1] = C("m"); p[37, y + 1] = C("m"); p[36, y + 2] = C("K")

# los brazos del Arquero, sin mover nada de sitio (colores de su propia piel)
PIEL = {"B": (18, 16, 17), "E": (48, 40, 37), "C": (63, 54, 45), "Q": (68, 59, 50), "A": (85, 71, 60), "J": (92, 76, 63),
        "D": (98, 82, 67), "F": (104, 88, 73), "G": (118, 100, 84), "I": (144, 133, 116)}

def brazos_arquero(im):
    p = im.load()
    pon = lambda x, y, ch: p.__setitem__((x, y), PIEL[ch] + (255,)) if ch != "." else p.__setitem__((x, y), (0, 0, 0, 0))
    # brazo del arco: del hombro (a la derecha, delante) a la muñeca (x = 5); más grueso en el hombro, codo en x = 17
    for x in range(5, 38):
        if x <= 8:    arriba, abajo = 44, 48           # muñeca
        elif x <= 16: arriba, abajo = 44, 49           # antebrazo
        elif x <= 28: arriba, abajo = 44, 50           # brazo
        else:         arriba, abajo = (43 if x < 37 else 44), 51   # hombro
        pon(x, arriba, "B")
        for y in range(arriba + 1, abajo):
            k = y - arriba
            if k == 1: ch = "G" if 31 <= x <= 34 else "F"
            elif y == abajo - 1: ch = "C"
            elif y == abajo - 2 and abajo - arriba > 5: ch = "Q"
            else: ch = "A"
            pon(x, y, ch)
        pon(x, abajo, "B")
        if x <= 8:
            for y in range(abajo + 1, 50): pon(x, y, ".")
    # el codo: un pliegue y la punta del hueso por debajo; el borde del deltoides
    pon(17, 47, "C"); pon(17, 48, "C"); pon(17, 51, "B"); pon(16, 50, "B")
    for (x, y) in ((29, 45), (29, 46), (29, 47), (30, 48)): pon(x, y, "C")
    # la mano y el brazo de la cuerda los corrige el usuario a mano: aquí no se tocan

if __name__ == "__main__":
    if "--forzar" not in sys.argv:                     # desde el 23-dic-2026 los retratos de Okran vienen de okran_desde_hoja.py
        sys.exit("ya no hace falta: los retratos salen de okran_desde_hoja.py (usa --forzar si de verdad quieres)")
    for n in ("picaro", "jinete", "hostigador"):
        ruta = os.path.join(DEST, "okran", n + ".png"); im = Image.open(ruta).convert("RGBA")
        print(n, "fondo encerrado quitado:", limpiar_fondo(im))
        if n == "hostigador": brazos_arquero(im); lobo_arquero(im)
        im.save(ruta)
