"""Herramienta para retratos de 60 × 76 dibujados por tropa: formas curvas (no polígonos rectos), luz redondeada,
ojos con gesto y contorno selectivo (heredado de tropas_px.Lienzo)."""
import os, sys, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tropas_px import Lienzo, PAL
from PIL import Image, ImageDraw

W, H = 60, 76
# ESTILO=plano imita al miliciano: luz de un lado en planos, pocos tonos, oscuro, sin grano
PLANO = os.environ.get("ESTILO", "plano") == "plano"
ESCALA = [1.0]   # se fija antes de dibujar cada tropa: encoge la figura hacia el centro de abajo
LUZ = (-0.55, -0.83)

def hexc(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mezcla(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
def rampa(base, n=5):
    """de luz a sombra a partir de un color: [brillo, luz, base, medio, oscuro]"""
    blanco, negro = (255, 248, 236), (18, 14, 22)
    if PLANO:
        return [mezcla(base, blanco, 0.12), base, mezcla(base, negro, 0.28), mezcla(base, negro, 0.5), mezcla(base, negro, 0.62)]
    return [mezcla(base, blanco, 0.45), mezcla(base, blanco, 0.2), base, mezcla(base, negro, 0.3), mezcla(base, negro, 0.55)]

def azar(x, y):
    """ruido sin patrón visible (sin rayas diagonales)"""
    h = (int(x) * 374761393 + int(y) * 668265263) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffff) / 65535

def spline(puntos, pasos=8, cerrada=True):
    """curva suave (Catmull-Rom) que pasa por los puntos: así las formas no quedan geométricas"""
    P = list(puntos); n = len(P); out = []
    rango = range(n) if cerrada else range(n - 1)
    for i in rango:
        p0 = P[(i - 1) % n] if cerrada or i > 0 else P[0]
        p1 = P[i]; p2 = P[(i + 1) % n]
        p3 = P[(i + 2) % n] if cerrada or i + 2 < n else P[-1]
        for k in range(pasos):
            t = k / pasos; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    if not cerrada: out.append(P[-1])
    return out

class Retrato(Lienzo):
    def __init__(self, ojo):
        super().__init__(W, H, ojo, ((255, 0, 255), (160, 0, 160)))
        self.ojo_rgb = ojo
        self.escala = ESCALA[0]
        self.off = (0, 0)       # desplazamiento temporal (para inclinar la cabeza respecto a los hombros)
        self.zoom = None        # (cx, cy, s): escala local temporal (para achicar una cabeza sin redibujarla)
        # piezas que se separan de lo que tienen detrás con una línea bien oscura (brazos, manos, armas)
        self.fuerte = ("brazo", "antebrazo", "mano", "guante")
    def pon(self, x, y, c, p):
        if self.zoom:
            zx, zy, zs = self.zoom; x = zx + (x - zx) * zs; y = zy + (y - zy) * zs
        x += self.off[0]; y += self.off[1]
        if self.escala != 1:
            x = 30 + (x - 30) * self.escala; y = H + (y - H) * self.escala
        super().pon(x, y, c, p)
    def tramo(self, a, b, ancho, c, cs, p):
        if p not in self.raiz and self.escala != 1:
            self.raiz[p] = (30 + (a[0] - 30) * self.escala, H + (a[1] - H) * self.escala)
        super().tramo(a, b, ancho, c, cs, p)
    def col(self, c):
        if isinstance(c, tuple): return c
        return super().col(c)
    def mascara(self, puntos, suave=True):
        pts = spline(puntos) if suave else puntos
        mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(pts, fill=1); m = mk.load()
        return {(x, y) for y in range(H) for x in range(W) if m[x, y]}
    def forma(self, puntos, color, pieza, luz=None, suave=True, borde_luz=True, ruido=0, textura=None, grano=0.025):
        """rellena una forma curva con luz redondeada: se calcula la normal aproximada respecto a su caja"""
        pix = self.mascara(puntos, suave)
        if not pix: return pix
        xs = [p[0] for p in pix]; ys = [p[1] for p in pix]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        rx, ry = max(1, (max(xs) - min(xs)) / 2), max(1, (max(ys) - min(ys)) / 2)
        r = rampa(color) if not isinstance(color, list) else color
        L = luz or LUZ
        for (x, y) in pix:
            nx, ny = (x - cx) / rx, (y - cy) / ry
            nz = math.sqrt(max(0.0, 1 - min(1, nx * nx + ny * ny)))
            i = -(nx * L[0] + ny * L[1]) * 0.9 + nz * 0.35 - 0.15
            if PLANO:
                i = -(nx * L[0] + ny * L[1] * 0.4) - 0.05    # luz de lado: un plano claro y otro en sombra
            if ruido: i += ((x * 7 + y * 13) % 5 - 2) * ruido
            if grano and not PLANO: i += (azar(x, y) - 0.5) * grano * 2
            k = 0 if i > 0.75 else 1 if i > 0.35 else 2 if i > -0.1 else 3 if i > -0.5 else 4
            if PLANO: k = 1 if i > 0.3 else 2 if i > -0.25 else 3
            if borde_luz and not PLANO and (x - 1, y - 1) not in pix and (x, y - 1) not in pix and k > 1: k = 1
            c = r[k]
            if textura: c = textura(x, y, k, c) or c
            self.pon(x, y, c, pieza)
        return pix
    def bola(self, cx, cy, rx, ry, color, pieza, **kw):
        pts = [(cx + rx * math.cos(a), cy + ry * math.sin(a)) for a in [i * math.pi / 8 for i in range(16)]]
        return self.forma(pts, color, pieza, **kw)
    def trazo(self, puntos, ancho, color, pieza, cerrada=False):
        """una línea gruesa que sigue una curva (cuernos, colas, antenas, mechones)"""
        pts = spline(puntos, 6, cerrada) if len(puntos) > 2 else puntos
        r = rampa(color) if not isinstance(color, list) else color
        for a, b in zip(pts, pts[1:]):
            w = ancho(pts.index(a) / max(1, len(pts) - 1)) if callable(ancho) else ancho
            self.tramo(a, b, w, r[1], r[3], pieza)
    def ojos(self, pares, ancho=2, gesto=True, pieza="ojos", estilo=None):
        """ojos con el color exacto de la tropa (brillan en el juego). La forma dice la personalidad (estilo):
        enfado (el extremo de dentro baja; es lo que hace gesto=True), sereno (raya recta), entornado (raya larga y fina),
        fiero (larga y con el extremo de dentro abajo), cansado (el extremo de fuera cae), astuto (el extremo de fuera sube),
        abierto (2 × 2, ojos muy abiertos), alerta (alto y estrecho), sonriente (en arco, ^ ^)"""
        if not pares: return
        estilo = estilo or ("enfado" if gesto else "sereno")
        medio = sum(p[0] for p in pares) / len(pares)
        for (x, y) in pares:
            dentro_der = x < medio            # en el ojo de la izquierda, lo de dentro está a la derecha
            w = ancho + (1 if estilo in ("entornado", "fiero") else 0)
            if estilo == "alerta": w = max(1, ancho - 1)
            if estilo == "sonriente":
                self.pon(x, y, self.ojo_rgb, pieza); self.pon(x + 1, y - 1, self.ojo_rgb, pieza); self.pon(x + 2, y, self.ojo_rgb, pieza)
                continue
            for i in range(w): self.pon(x + i, y, self.ojo_rgb, pieza)
            if estilo == "abierto":
                for i in range(w): self.pon(x + i, y - 1, self.ojo_rgb, pieza)
            elif estilo == "alerta":
                for i in range(w): self.pon(x + i, y - 1, self.ojo_rgb, pieza)
            elif len(pares) >= 2 and estilo in ("enfado", "fiero"):
                self.pon(x + w if dentro_der else x - 1, y + 1, self.ojo_rgb, pieza)
            elif len(pares) >= 2 and estilo == "cansado":
                self.pon(x - 1 if dentro_der else x + w, y + 1, self.ojo_rgb, pieza)
            elif len(pares) >= 2 and estilo == "astuto":
                self.pon(x - 1 if dentro_der else x + w, y - 1, self.ojo_rgb, pieza)

def guardar(r, ruta, ojo, prev=None, apagar=0.22, oscurecer=0.9):
    im = r.imagen()
    if PLANO: apagar, oscurecer = 0.3, 0.78
    # tonos apagados como en los retratos retocados a mano (los ojos quedan intactos)
    px0 = im.load()
    for y in range(H):
        for x in range(W):
            c = px0[x, y]
            if not c[3] or c[:3] == ojo: continue
            l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
            px0[x, y] = tuple(int((v + (l - v) * apagar) * oscurecer) for v in c[:3]) + (255,)
    # nada que no sea un ojo puede tener el color de los ojos
    px = im.load(); o = ojo
    ojos_pts = {q for q, (c, p) in r.px.items() if c == o}
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            if c[3] and (x, y) not in ojos_pts and sum(abs(c[i] - o[i]) for i in range(3)) < 48:
                px[x, y] = tuple(max(0, v - 60) for v in c[:3]) + (255,)
    if PLANO:
        rgb = Image.new("RGB", (W, H)); rgb.paste(im.convert("RGB"))
        q = rgb.quantize(colors=28, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
        pq = q.load()
        for y in range(H):
            for x in range(W):
                c = px[x, y]
                # si el color reducido se aleja mucho del original (otro material), se queda el original
                if c[3] and c[:3] != o and sum(abs(pq[x, y][i] - c[i]) for i in range(3)) <= 42: px[x, y] = pq[x, y] + (255,)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    im.save(ruta)
    return im

def hoja(lista, nombre, E=4):
    """lista de (nombre, imagen 60x76)"""
    ancho = W + 8
    Hh = Image.new("RGBA", (ancho * len(lista), H + 14), (40, 36, 48, 255)); dr = ImageDraw.Draw(Hh)
    for i, (n, im) in enumerate(lista):
        Hh.alpha_composite(im, (i * ancho, 14)); dr.text((i * ancho + 1, 1), n[:11], fill=(233, 226, 207, 255))
    Hh.resize((Hh.width * E, Hh.height * E), Image.Resampling.NEAREST).save(nombre)
