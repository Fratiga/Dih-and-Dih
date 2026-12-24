"""Piezas comunes de las figuras de La Hueste de los Dados. Usan la herramienta de las figuras del tablero de La Fractura
(tools/fractura-retratos/tropas_px.py): mismo contorno selectivo (negro solo por fuera), luz arriba a la izquierda y pocos tonos.
Todas miran a la derecha y apoyan en la última fila del lienzo."""
import os, sys, math
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "fractura-retratos"))
from tropas_px import Lienzo, PAL  # noqa: E402

# Tonos propios (claro, medio, oscuro) por material. Apagados, como los retratos.
T = {
    "acero": ((196, 202, 210), (138, 146, 158), (86, 92, 104)),
    "hierro": ((120, 124, 132), (84, 88, 96), (54, 56, 64)),
    "cuero": ((150, 106, 66), (110, 76, 46), (70, 48, 30)),
    "madera": ((140, 100, 62), (100, 70, 42), (64, 44, 28)),
    "tela_roja": ((160, 60, 52), (118, 42, 40), (78, 28, 30)),
    "tela_blanca": ((226, 220, 204), (184, 176, 158), (132, 124, 110)),
    "tela_oscura": ((76, 70, 84), (54, 50, 62), (36, 32, 42)),
    "tela_verde": ((92, 112, 80), (64, 80, 58), (42, 54, 40)),
    "piel": ((212, 170, 130), (176, 132, 98), (128, 94, 70)),
    "lobo": ((150, 146, 140), (108, 104, 100), (70, 68, 66)),
    "pardo": ((150, 118, 82), (112, 86, 58), (76, 58, 40)),
    "hiena": ((176, 150, 100), (136, 112, 72), (92, 74, 48)),
    "halcon": ((168, 128, 86), (122, 90, 60), (80, 58, 40)),
    "pluma_clara": ((222, 214, 196), (176, 166, 146), (124, 116, 100)),
    "verde_reptil": ((112, 140, 82), (80, 104, 60), (52, 70, 42)),
    "ocre_reptil": ((176, 140, 80), (132, 102, 58), (90, 68, 40)),
    "carne": ((196, 112, 104), (152, 78, 76), (104, 50, 54)),
    "gelatina": ((150, 196, 150), (104, 156, 112), (66, 110, 78)),
    "kobold": ((176, 96, 64), (134, 68, 46), (92, 44, 32)),
    "hidra": ((84, 120, 100), (58, 88, 72), (38, 60, 50)),
    "ent": ((116, 96, 66), (84, 68, 46), (56, 44, 30)),
    "hoja": ((110, 140, 76), (78, 104, 54), (52, 72, 38)),
    "sombra": ((84, 78, 98), (60, 56, 72), (40, 36, 50)),
    "basilisco": ((96, 112, 88), (68, 82, 64), (44, 54, 42)),
    "piedra": ((150, 146, 138), (112, 108, 102), (76, 74, 70)),
    "hielo": ((200, 214, 222), (150, 170, 184), (100, 120, 138)),
    "negro_pluma": ((70, 72, 86), (48, 50, 62), (30, 30, 40)),
    "brasa": ((236, 150, 70), (196, 92, 48), (130, 52, 36)),
    "fuego_claro": ((250, 214, 120), (236, 160, 72), (190, 100, 50)),
    "manta": ((116, 132, 160), (82, 96, 124), (54, 64, 88)),
    "fulgu": ((132, 150, 196), (92, 108, 156), (60, 72, 112)),
    "laton": ((196, 162, 92), (150, 118, 62), (100, 76, 40)),
    "blanco": ((232, 230, 222), (190, 186, 176), (138, 134, 126)),
    "kirin": ((176, 196, 172), (130, 152, 128), (88, 106, 88)),
    "magma": ((90, 60, 54), (64, 42, 40), (42, 28, 28)),
    "oro": ((214, 176, 96), (170, 132, 64), (116, 88, 42)),
    # Mravec
    "arena": ((196, 166, 112), (156, 128, 82), (112, 90, 58)),
    "quitina": ((128, 96, 70), (94, 70, 52), (62, 46, 36)),
    "quitina_negra": ((80, 74, 70), (56, 52, 50), (36, 34, 34)),
    "ambar": ((206, 150, 70), (164, 108, 50), (112, 70, 36)),
    "veneno": ((150, 176, 80), (110, 136, 58), (72, 92, 40)),
    "gusano": ((190, 150, 132), (150, 110, 98), (106, 74, 68)),
    # Genevia
    "caparazon": ((176, 98, 72), (134, 70, 54), (92, 46, 38)),
    "mar": ((84, 132, 140), (58, 100, 110), (38, 70, 80)),
    "escama_azul": ((96, 130, 150), (66, 96, 116), (44, 66, 84)),
    "medusa": ((186, 162, 206), (146, 122, 172), (104, 84, 130)),
    "coral": ((206, 130, 120), (164, 92, 88), (116, 60, 60)),
    "pulpo": ((150, 90, 110), (112, 62, 82), (76, 40, 56)),
    # Osses
    "hueso": ((222, 214, 190), (176, 166, 140), (124, 116, 96)),
    "hueso_viejo": ((180, 170, 140), (140, 130, 104), (96, 88, 70)),
    "podrido": ((110, 120, 84), (80, 88, 62), (54, 60, 42)),
    "harapo": ((86, 80, 70), (62, 58, 50), (42, 38, 34)),
    "sangre": ((150, 52, 52), (110, 36, 40), (72, 24, 28)),
}

OJOS = {"ambar": (255, 200, 106), "verde": (150, 236, 110), "cian": (143, 232, 255), "rojo": (255, 96, 80), "violeta": (196, 150, 255), "blanco": (240, 240, 230)}


def lienzo(w, h, ojo="ambar"):
    return Lienzo(w, h, OJOS.get(ojo, ojo) if isinstance(ojo, str) else ojo, ((255, 0, 255), (160, 0, 160)))


def tono(c, x, y, cx, cy, rx, ry, t, plano=False):
    """3 tonos por planos: claro arriba a la izquierda, oscuro abajo a la derecha"""
    u = (x - cx) / max(rx, 1) + (y - cy) / max(ry, 1)
    if u < -0.55: return t[0]
    if u > (0.35 if plano else 0.55): return t[2]
    return t[1]


def elipse(c, cx, cy, rx, ry, t, pieza, corte=None):
    pts = [(cx + rx * math.cos(a * math.pi / 18), cy + ry * math.sin(a * math.pi / 18)) for a in range(36)]
    c.poli(pts, t[1], pieza, lambda x, y: (None if corte and not corte(x, y) else tono(c, x, y, cx, cy, rx, ry, t)) or t[1])


def poli(c, pts, t, pieza):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    rx, ry = (max(xs) - min(xs)) / 2 or 1, (max(ys) - min(ys)) / 2 or 1
    c.poli(pts, t[1], pieza, lambda x, y: tono(c, x, y, cx, cy, rx, ry, t))


def miembro(c, puntos, anchos, t, pieza):
    for a, b, w in zip(puntos, puntos[1:], anchos): c.tramo(a, b, w, t[1], t[2], pieza)


def ojo(c, x, y, pieza="_ojo", n=1, color="o"):
    for i in range(n): c.pon(x + i, y, color, pieza)


def cuadrupedo(c, x0, suelo, largo, alto, t, pata=3, cola="larga", cuello=4, cabeza=(8, 6), hocico=3, orejas="punta", patas_t=None, ojo_col="o", postura=0):
    """cuerpo de cuadrúpedo de perfil, mirando a la derecha. Devuelve el punto de la cabeza (x, y) para añadir cuernos o melena."""
    patas_t = patas_t or t
    lomo = suelo - alto
    cy = lomo + alto * 0.32
    # patas lejanas (un tono más oscuro y algo adelantadas o atrasadas)
    osc = tuple(tuple(max(0, int(v * 0.8)) for v in col) for col in patas_t)
    pl = pata + 0
    miembro(c, [(x0 + 4, cy + 2), (x0 + 2 - postura, suelo - 3), (x0 + 3 - postura, suelo)], [pl + 1, pl], osc, "pata_t1")
    miembro(c, [(x0 + largo - 5, cy + 2), (x0 + largo - 3 + postura, suelo - 3), (x0 + largo - 2 + postura, suelo)], [pl + 1, pl], osc, "pata_d1")
    # cola
    if cola == "larga":
        miembro(c, [(x0 + 1, cy - 1), (x0 - 4, cy - 3), (x0 - 7, cy + 1)], [2, 2], t, "cola")
    elif cola == "corta":
        miembro(c, [(x0 + 1, cy - 1), (x0 - 2, cy - 3)], [2], t, "cola")
    elif cola == "penacho":
        miembro(c, [(x0 + 1, cy - 1), (x0 - 4, cy + 2), (x0 - 5, cy + 6)], [2, 2], t, "cola")
        elipse(c, x0 - 5, cy + 7, 2, 2, t, "cola")
    # cuerpo
    elipse(c, x0 + largo / 2, cy, largo / 2 + 1, alto * 0.42, t, "cuerpo")
    # cuello y cabeza
    hx, hy = x0 + largo + cuello - 1, lomo - cuello + 2
    miembro(c, [(x0 + largo - 3, cy - 1), (hx - 2, hy + 1)], [max(4, alto // 2)], t, "cuello")
    cw, ch = cabeza
    elipse(c, hx, hy, cw / 2, ch / 2, t, "cabeza")
    poli(c, [(hx + cw / 2 - 2, hy - 1), (hx + cw / 2 + hocico, hy + 0), (hx + cw / 2 + hocico, hy + ch / 2 - 0.5), (hx + cw / 2 - 2, hy + ch / 2)], t, "cabeza")
    c.pon(hx + cw / 2 + hocico, hy, (30, 24, 28), "cabeza")      # trufa
    if orejas == "punta":
        poli(c, [(hx - 2, hy - ch / 2 + 1), (hx - 1, hy - ch / 2 - 3), (hx + 1, hy - ch / 2 + 1)], t, "oreja")
    elif orejas == "redonda":
        elipse(c, hx - 1, hy - ch / 2, 1.5, 1.5, t, "oreja")
    ojo(c, hx + 1, hy - 1, color=ojo_col)
    # patas cercanas
    miembro(c, [(x0 + 6, cy + 3), (x0 + 5 + postura, suelo - 3), (x0 + 6 + postura, suelo)], [pl + 1, pl], patas_t, "pata_t2")
    miembro(c, [(x0 + largo - 3, cy + 3), (x0 + largo - 1 - postura, suelo - 3), (x0 + largo - postura, suelo)], [pl + 1, pl], patas_t, "pata_d2")
    return hx, hy


def ala(c, raiz, punta, ancho, t, pieza, plumas=4, hacia=1):
    """un ala de plumas o de membrana: un triángulo largo con el borde de abajo dentado"""
    (rx, ry), (px, py) = raiz, punta
    pts = [(rx, ry), (px, py)]
    for i in range(plumas, -1, -1):
        f = i / plumas
        bx = rx + (px - rx) * f
        by = ry + (py - ry) * f + ancho * (1 - abs(f - 0.45))
        pts.append((bx + (1.5 if i % 2 else 0) * hacia, by + (2 if i % 2 else 0)))
    poli(c, pts, t, pieza)


def insecto(c, x0, suelo, t, largo=22, alto=9, patas=3, abdomen=True, mandibulas=True, ojo_col="o", aguijon=False):
    """insecto o arácnido de perfil: abdomen detrás, tórax y cabeza delante, patas articuladas"""
    cy = suelo - alto * 0.55 - 3
    osc = tuple(tuple(int(v * 0.78) for v in col) for col in t)
    for i in range(patas):          # patas lejanas
        bx = x0 + largo * (0.42 + 0.14 * i)
        miembro(c, [(bx, cy + 1), (bx + 3 - i, cy - 3), (bx + 5 - i * 2, suelo)], [2, 1], osc, f"pata_l{i}")
    if abdomen:
        elipse(c, x0 + largo * 0.25, cy - 1, largo * 0.27, alto * 0.55, t, "abdomen")
        for k in range(3):
            xx = int(x0 + largo * (0.12 + 0.1 * k))
            for yy in range(int(cy - alto * 0.4), int(cy + alto * 0.4)):
                if (xx, yy) in c.px and c.px[(xx, yy)][1] == "abdomen": c.pon(xx, yy, t[2], "abdomen")
        if aguijon:
            miembro(c, [(x0 + 2, cy - 3), (x0 - 1, cy - 9), (x0 + 3, cy - 14), (x0 + 8, cy - 13)], [3, 2, 2], t, "cola")
            c.pon(x0 + 9, cy - 12, (230, 220, 190), "cola"); c.pon(x0 + 10, cy - 12, (230, 220, 190), "cola")
    elipse(c, x0 + largo * 0.6, cy, largo * 0.17, alto * 0.45, t, "torax")
    hx, hy = x0 + largo * 0.82, cy - 1
    elipse(c, hx, hy, alto * 0.36 + 1, alto * 0.36, t, "cabeza")
    ojo(c, int(hx + 1), int(hy - 1), n=2, color=ojo_col)
    if mandibulas:
        miembro(c, [(hx + 2, hy + 2), (hx + 5, hy + 3), (hx + 6, hy + 1)], [1, 1], ((230, 214, 180),) * 3, "mandibula")
    for i in range(patas):          # patas cercanas
        bx = x0 + largo * (0.45 + 0.14 * i)
        miembro(c, [(bx, cy + 2), (bx - 2 + i, cy - 2), (bx - 3 + i * 2, suelo)], [2, 1], t, f"pata_c{i}")
    return hx, hy


def humano(c, x, suelo, cuerpo, piernas, alto=20, ancho=8, separa=5, inclina=0):
    """piernas y torso de una figura de pie, en guardia. Devuelve (hombro_lejano, hombro_cercano, cuello)."""
    cad = suelo - int(alto * 0.45)
    miembro(c, [(x + 1 + inclina // 2, cad), (x - separa // 2 + 1, suelo - 4), (x - separa // 2, suelo)], [3, 3], piernas, "pierna_t")
    c.rejilla(x - separa // 2 - 2, suelo, ["eeee"], "pierna_t")
    top = cad - int(alto * 0.5)
    poli(c, [(x - ancho / 2 + inclina, top), (x + ancho / 2 + inclina, top), (x + ancho / 2 + 1, cad + 1), (x - ancho / 2, cad + 1)], cuerpo, "torso")
    miembro(c, [(x + 2, cad), (x + separa // 2 + 3, suelo - 4), (x + separa // 2 + 3, suelo)], [3, 3], piernas, "pierna_d")
    c.rejilla(x + separa // 2 + 2, suelo, ["eeee"], "pierna_d")
    return (x - ancho / 2 + inclina + 1, top + 2), (x + ancho / 2 + inclina - 1, top + 2), (x + inclina, top)


def cabeza(c, cu, filas, pieza="cabeza", baja=1, dx=0):
    """pone una cabeza dibujada a mano (rejilla) apoyada en el cuello: la última fila toca el torso"""
    w = max(len(f) for f in filas)
    x0 = int(round(cu[0] - w / 2 + dx))
    y0 = int(round(cu[1] - len(filas) + baja))
    c.rejilla(x0, y0, filas, pieza)
    return x0, y0
