"""Brawl: propuestas de cabeza de Laia dibujadas píxel a píxel (25-dic-2026). El usuario descartó las cabezas hechas con
polígonos: la cara no tenía una perspectiva coherente y el flequillo parecía puesto encima. Cada propuesta es un mapa de
píxeles completo (cráneo, cara, facciones y pelo como una sola pieza), mirando a la derecha.

26-dic-2026: P1-P3 quedaron descartadas. La cabeza buena es «recta» en app/src/brawl/arte/laia-cabezas-mapas.ts (sacada de
la referencia 4, derecha y con ojos de 3×3), que se edita allí directamente con esta misma leyenda.

Uso: python tools/brawl-cabezas-laia.py <salida.png>
Genera una hoja con cada propuesta a tamaño real (×1), ampliada (×12) y con sus expresiones. Los mapas se copian después
a app/src/brawl/arte/laia-cabezas.ts.

Leyenda de los mapas:
  .  vacío              h  pelo        l  pelo con luz    s  pelo en sombra    d  pelo muy oscuro (separaciones)
  p  piel               L  piel con luz q  piel en sombra  n  sombra de la nariz / boca
  k  ojo (negro)        w  brillo del ojo                  e  párpado / pestaña (marrón oscuro)
  c  cuello de la camisa (para ver la cabeza en su sitio)
"""
import sys
from PIL import Image, ImageDraw, ImageFont

PAL = {
    "h": "#ead08a", "l": "#f8e9b8", "s": "#c4a25e", "d": "#9c7e44",
    "p": "#f3e0d0", "L": "#fff3e8", "q": "#d9bba6", "n": "#c49c8a",
    "k": "#0d0b10", "w": "#e8eef6", "e": "#4a3230",
    "c": "#9a9799",
}

# ---------------------------------------------------------------------------------------------------------------------
# Propuesta 1 · «Tres cuartos, el flequillo tapa el ojo cercano».
# Giro de unos 45°. El perfil de la cara: frente en la columna 15-16, nariz en la 17, labios en la 16 y barbilla en la 15.
# El flequillo nace de la raya (columna 13) y barre en diagonal hacia el lado cercano; su borde baja de la columna 14 a la
# 9 y acaba en puntas sobre la mejilla. Debajo, en las columnas 9-11, quedaría el ojo cercano. Se ve el ojo lejano
# (columnas 13-14), pegado al puente de la nariz.
P1 = [
    "..................",
    "......ssssss......",
    "....sshhllhhss....",
    "...shhllllllhhs...",
    "..shhhhhhhhhhhhs..",
    "..shhhhhshhhhhhs..",
    ".shlhhhLpphhhhhs..",
    ".shlhhppppphhhhs..",
    ".shlhsppppppshhs..",
    ".shlhsqkkpkkpshs..",
    ".shlhsqkwpkwpshs..",
    ".shlhsqpppnppshs..",
    ".shlhsqqppppshs...",
    ".shhhhsqpnppshs...",
    ".shhhhhsqppshhs...",
    ".shhhhhsqqqshhs...",
    ".shhhhhscccshs....",
    ".shhhhs.....hs....",
]
P1_BOCA = None

# ---------------------------------------------------------------------------------------------------------------------
# Propuesta 2 · «Tres cuartos abierto, flequillo de cortina, los dos ojos».
# Giro de unos 30°: se ve casi toda la cara. La línea media pasa por la columna 11. El flequillo se abre en la raya
# (columna 10) y cae a los dos lados como una cortina; la frente queda en un triángulo entre las dos. Los dos ojos en la
# misma fila: el cercano de 3 píxeles (columnas 6-8) y el lejano de 2 (12-13), con la pestaña encima y el brillo arriba;
# la nariz es una sombra debajo, entre los dos, y la boca cae en la línea media.
P2 = [
    "..................",
    "......ssssss......",
    "....sshhllhhss....",
    "...shhhllllhhhs...",
    "..shhhhhhhhhhhhs..",
    "..shhhhhhshhhhhhs.",
    ".shlhhhhLphhhhhhs.",
    ".shlhhhpppphhhhhs.",
    ".shlhhspppppshhhh.",
    ".shlhhsppkkpshhhs.",
    ".shlhhsqpkwppsspp.",
    ".shlhhsppppLpspn..",
    ".shshhssqpppppp...",
    ".sshhs..qppnpp....",
    "..ssss...qqppp....",
    "..sss.....qqqp....",
    "..ss......qqq.....",
    "..ss.....cccc.....",
]
P2_BOCA = None

# ---------------------------------------------------------------------------------------------------------------------
# Propuesta 3 · «Perfil de dos tercios, mirando al rival».
# Giro de unos 65°: la cabeza mira hacia donde ataca. El ojo lejano queda detrás del puente de la nariz. El ojo cercano
# es una almendra larga de perfil (columnas 10-12), con la pestaña que sale hacia atrás. El pelo va hacia atrás, por
# detrás de la oreja (columna 8); un mechón cae desde la sien por delante de la oreja hasta la mandíbula. El perfil
# (frente, nariz, labios y barbilla) dibuja la silueta de la cara.
P3 = [
    "..................",
    ".....sssssss......",
    "...sshhhhhhhss....",
    "..shhhllllllhhs...",
    ".shhhhhhhhllhhhs..",
    ".shhhhhhhhhhhhhhs.",
    ".shhhhhhhhhhhhhLp.",
    ".shhhhhhhhhhhhppp.",
    ".shhhhhhshhhqpppp.",
    ".shhhhhsphhpkwppp.",
    ".shhhhhsqhppkkpppp",
    ".shhhhhsphqpppLpn.",
    ".shshhssqsqpppppp.",
    ".sshhs...qqppppnp.",
    "..ssss....qqpppp..",
    "..sss......qqqpp..",
    "..ss.......qqq....",
    "..ss......cccc....",
]
P3_BOCA = None

PROPUESTAS = [
    ("1 · De frente, cortinas de pelo (ref. 5 y 6)", P1, P1_BOCA),
    ("2 · 3/4, flequillo sobre el ojo lejano (ref. 4)", P2, P2_BOCA),
    ("3 · Casi de perfil (ref. 2)", P3, P3_BOCA),
]


def pintar(mapa, boca=None):
    alto, ancho = len(mapa), max(len(f) for f in mapa)
    im = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
    for y, fila in enumerate(mapa):
        for x, ch in enumerate(fila):
            if ch in PAL:
                im.putpixel((x, y), Image.new("RGB", (1, 1), PAL[ch]).getpixel((0, 0)) + (255,))
    if boca:
        im.putpixel(boca, Image.new("RGB", (1, 1), PAL["n"]).getpixel((0, 0)) + (255,))
    return im


def contorno(im):
    """El contorno oscuro del juego: un píxel alrededor de la silueta."""
    w, h = im.size
    o = Image.new("RGBA", (w + 2, h + 2), (0, 0, 0, 0))
    o.paste(im, (1, 1), im)
    a = o.split()[3]
    sal = o.copy()
    for y in range(h + 2):
        for x in range(w + 2):
            if a.getpixel((x, y)) == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < w + 2 and 0 <= yy < h + 2 and a.getpixel((xx, yy)) > 0:
                        sal.putpixel((x, y), (10, 7, 16, 255))
                        break
    return sal


def hoja(salida):
    fondo = (38, 35, 53)
    cab = [contorno(pintar(m, b)) for _, m, b in PROPUESTAS]
    W, H = 20, 20
    E = 12
    ancho = len(PROPUESTAS) * (W * E + 40) + 20
    im = Image.new("RGB", (ancho, 60 + H * E + 40 + H * 3 + 40), (18, 16, 24))
    d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype("arial.ttf", 18)
    except OSError:
        f = None
    for i, ((nombre, _, _), c) in enumerate(zip(PROPUESTAS, cab)):
        x = 20 + i * (W * E + 40)
        d.text((x, 16), nombre, fill=(236, 230, 218), font=f)
        caja = Image.new("RGB", (W, H), fondo)
        caja.paste(c, (0, 0), c)
        im.paste(caja.resize((W * E, H * E), Image.NEAREST), (x, 50))
        y1 = 50 + H * E + 20
        im.paste(caja, (x, y1))                                        # ×1: tamaño real
        im.paste(caja.resize((W * 2, H * 2), Image.NEAREST), (x + 30, y1))
        im.paste(caja.resize((W * 3, H * 3), Image.NEAREST), (x + 80, y1))
    im.save(salida)


if __name__ == "__main__":
    hoja(sys.argv[1] if len(sys.argv) > 1 else "cabezas-laia.png")
