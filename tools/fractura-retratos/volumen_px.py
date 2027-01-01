"""Pintor de retratos 60 × 76 con volumen, con el Vigilante del usuario como modelo de acabado: cada pieza se sombrea según
su propia forma (la normal sale del campo de distancias de la pieza, así una hombrera es una cúpula y un brazo un cilindro),
con la luz arriba a la izquierda y entre 4 y 6 tonos por material; entre piezas, una línea casi negra en la pieza de atrás
y su sombra proyectada; luz de borde donde la silueta da al fondo; contorno negro por fuera.

Uso:  P = Pintor(ojo)
      P.forma("torso", puntos, color, mat="tela")       # el orden de llamada es la profundidad (lo último, delante)
      P.tubo("brazo", [(x, y), ...], [ancho, ...], color)  # miembros, astas, cuernos
      P.linea([(x, y), ...], -2)                         # detalle encima: un tono relativo (-2 = dos tonos más oscuro)
      P.linea([(x, y), ...], (r, g, b))                  #               o un color fijo
      P.ojos([(x, y), ...])                              # el color exacto del ojo (brilla en el juego)
      im = P.imagen()"""
import math
import numpy as np
from PIL import Image, ImageDraw

W, H = 60, 76
PAD = 24                                  # las formas siguen fuera del lienzo: el borde del retrato no es un borde de la forma
LUZ = np.array([-0.55, -0.7, 0.45]); LUZ = LUZ / np.linalg.norm(LUZ)
K = (20, 15, 20)

def mezcla(a, b, t): return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))

def rampa(base, mat="tela"):
    """seis tonos de oscuro a brillo; las sombras van hacia un violeta frío y las luces hacia un blanco cálido"""
    frio, calido = (26, 18, 44), (255, 246, 222)
    if mat == "metal":
        return [mezcla(base, frio, 0.78), mezcla(base, frio, 0.56), mezcla(base, frio, 0.3), base, mezcla(base, calido, 0.32), mezcla(base, calido, 0.68)]
    if mat in ("fuego", "brillo"):
        return [mezcla(base, (90, 10, 10), 0.6), mezcla(base, (140, 20, 10), 0.35), base, mezcla(base, (255, 220, 90), 0.4), mezcla(base, (255, 240, 160), 0.7), (255, 252, 220)]
    return [mezcla(base, frio, 0.7), mezcla(base, frio, 0.48), mezcla(base, frio, 0.24), base, mezcla(base, calido, 0.22), mezcla(base, calido, 0.45)]

# umbrales de la luz por material: con ellos se elige el tono; los materiales mates no llegan a los extremos
# como Adam: 3 tonos y un brillo por material, sin escalones intermedios (nada de degradado en anillos)
UMBRAL = {"tela": ((-0.05, 1), (0.3, 2), (0.42, 3), (0.8, 4)),
          "piel": ((0.05, 1), (0.3, 2), (0.42, 3), (0.8, 4)),
          "metal": ((-0.1, 1), (0.3, 2), (0.42, 3), (0.72, 4), (0.9, 5)),
          "pelo": ((0.05, 1), (0.3, 2), (0.42, 3), (0.8, 4))}

def spline(P, pasos=6):
    n = len(P); out = []
    for i in range(n):
        p0, p1, p2, p3 = P[(i - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]
        for k in range(pasos):
            t = k / pasos; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    return out

class Pintor:
    def __init__(self, ojo):
        self.ojo = ojo
        self.piezas = []            # dicts: nombre, mascara (H+2PAD × W+2PAD), rampa, mat, R, linea
        self.encima = []            # detalles después de sombrear: (x, y, tono_relativo | color)
        self.ojos_pts = []
    # ---- formas ----
    def _lienzo(self):
        return Image.new("L", (W + 2 * PAD, H + 2 * PAD), 0)
    def _poner(self, nombre, mk, color, mat, R, linea, rampa_):
        m = np.asarray(mk, dtype=bool)
        self.piezas.append({"n": nombre, "m": m, "r": rampa_ or rampa(color, mat), "mat": mat, "R": R, "linea": linea})
    def forma(self, nombre, pts, color, mat="tela", suave=False, R=None, linea=True, rampa_=None):
        """R: radio de la curvatura (pequeño = una plancha con bisel; sin R, toda la pieza es redonda)"""
        pts = spline(pts) if suave else pts
        mk = self._lienzo(); ImageDraw.Draw(mk).polygon([(x + PAD, y + PAD) for x, y in pts], fill=1)
        self._poner(nombre, mk, color, mat, R, linea, rampa_)
    def bola(self, nombre, cx, cy, rx, ry, color, mat="tela", R=None, linea=True, rampa_=None):
        mk = self._lienzo(); ImageDraw.Draw(mk).ellipse([cx - rx + PAD, cy - ry + PAD, cx + rx + PAD, cy + ry + PAD], fill=1)
        self._poner(nombre, mk, color, mat, R, linea, rampa_)
    def tubo(self, nombre, pts, anchos, color, mat="tela", R=None, linea=True, rampa_=None):
        """una cadena de cápsulas: el ancho se interpola entre los puntos"""
        if not isinstance(anchos, (list, tuple)): anchos = [anchos] * len(pts)
        mk = self._lienzo(); d = ImageDraw.Draw(mk)
        for (a, wa), (b, wb) in zip(zip(pts, anchos), zip(pts[1:], anchos[1:])):
            n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) * 3))
            for i in range(n + 1):
                t = i / n; x = a[0] + (b[0] - a[0]) * t + PAD; y = a[1] + (b[1] - a[1]) * t + PAD; r = (wa + (wb - wa) * t) / 2
                d.ellipse([x - r, y - r, x + r, y + r], fill=1)
        self._poner(nombre, mk, color, mat, R, linea, rampa_)
    # ---- detalles ----
    def pon(self, x, y, tono):
        self.encima.append((int(round(x)), int(round(y)), tono))
    def linea(self, pts, tono):
        for a, b in zip(pts, pts[1:]):
            n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2) + 1
            for i in range(n + 1):
                t = i / n; self.pon(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, tono)
    def ojos(self, pts):
        for (x, y) in pts: self.ojos_pts.append((int(x), int(y)))
    # ---- render ----
    def imagen(self):
        Hp, Wp = H + 2 * PAD, W + 2 * PAD
        arriba = -np.ones((Hp, Wp), int)
        for i, p in enumerate(self.piezas): arriba[p["m"]] = i
        tono = np.zeros((Hp, Wp), int)
        yy, xx = np.mgrid[0:Hp, 0:Wp]
        for i, p in enumerate(self.piezas):
            vis = arriba == i
            if not vis.any(): continue
            m = p["m"]
            # distancia al borde de la pieza (entera, sin lo que la tapa)
            borde = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
            by, bx = np.nonzero(borde)
            iy, ix = np.nonzero(m)
            dist = np.zeros((Hp, Wp))
            for k in range(0, len(iy), 4000):
                d2 = (iy[k:k + 4000, None] - by[None, :]) ** 2 + (ix[k:k + 4000, None] - bx[None, :]) ** 2
                dist[iy[k:k + 4000], ix[k:k + 4000]] = np.sqrt(d2.min(1)) + 0.5
            gy, gx = np.gradient(dist)
            nx, ny = -gx, -gy
            ln = np.hypot(nx, ny) + 1e-6; nx, ny = nx / ln, ny / ln
            R = p["R"] or min(4.0, max(1.5, dist.max()))       # por defecto, plancha con bisel (como Adam); lo orgánico pide su R
            s = np.clip(dist / R, 0, 1); h = 1 - (1 - s) ** 2
            N = np.stack([nx * (1 - h), ny * (1 - h), h + 0.12]); N = N / np.linalg.norm(N, axis=0)
            I = N[0] * LUZ[0] + N[1] * LUZ[1] + N[2] * LUZ[2]
            if p["mat"] in ("fuego", "brillo"):
                # el fuego y la luz en tres escalones netos (borde, cuerpo, núcleo), sin anillos
                f_ = dist / R
                idx = np.where(f_ < 0.34, 1, np.where(f_ < 0.75, 3, 5))
            else:
                idx = np.zeros((Hp, Wp), int)
                for u, k in UMBRAL[p["mat"]]: idx[I > u] = k
                if p["mat"] in ("tela", "pelo", "piel"): idx[I <= UMBRAL[p["mat"]][0][0]] = 0 if p["mat"] == "tela" else 1
            tono[vis] = idx[vis]
        # sombra proyectada: lo que está detrás, abajo a la derecha de una pieza de delante, baja un tono
        z = arriba
        final = tono.copy()
        for dy, dx in ((-1, 0), (0, -1), (-1, -1), (-2, -1), (-1, -2)):
            vec = np.roll(np.roll(z, -dy, 0), -dx, 1)          # la pieza que está arriba a la izquierda
            sombra = (z >= 0) & (vec > z)
            final[sombra] = np.minimum(final[sombra], np.maximum(0, tono[sombra] - 1))
        # luz de borde: donde la pieza da al fondo por arriba o por la izquierda
        for dy, dx in ((-1, 0), (0, -1)):
            vec = np.roll(np.roll(z, -dy, 0), -dx, 1)
            borde = (z >= 0) & (vec < 0)
            for i, p in enumerate(self.piezas):
                if p["mat"] in ("metal", "tela", "pelo"):
                    sel = borde & (z == i); final[sel] = np.minimum(5 if p["mat"] == "metal" else 4, final[sel] + 1)
        img = np.zeros((Hp, Wp, 4), np.uint8)
        for i, p in enumerate(self.piezas):
            sel = z == i
            if not sel.any(): continue
            lut = np.array(p["r"], np.uint8)
            img[sel, :3] = lut[final[sel]]; img[sel, 3] = 255
        # línea entre piezas: en la de atrás, casi negra con un poco de su color
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            vec = np.roll(np.roll(z, -dy, 0), -dx, 1)
            sel = (z >= 0) & (vec > z)
            for i in np.unique(z[sel]):
                j = sel & (z == i)
                delante = np.unique(vec[j])
                if not any(self.piezas[d]["linea"] for d in delante): continue
                j2 = j & np.isin(vec, [d for d in delante if self.piezas[d]["linea"]])
                img[j2, :3] = mezcla(self.piezas[i]["r"][0], K, 0.8)
        # detalles encima (tono relativo a lo que hay debajo, o un color)
        for (x, y, t) in self.encima:
            X, Y = x + PAD, y + PAD
            if not (0 <= X < Wp and 0 <= Y < Hp) or z[Y, X] < 0: continue
            if isinstance(t, tuple): img[Y, X, :3] = t
            else:
                p = self.piezas[z[Y, X]]; img[Y, X, :3] = p["r"][int(np.clip(final[Y, X] + t, 0, 5))]
        for (x, y) in self.ojos_pts:
            X, Y = x + PAD, y + PAD
            img[Y, X, :3] = self.ojo; img[Y, X, 3] = 255
        im = Image.fromarray(np.ascontiguousarray(img[PAD:PAD + H, PAD:PAD + W]), "RGBA").copy()
        # contorno negro por fuera de la silueta
        px = im.load(); nuevos = []
        for y in range(H):
            for x in range(W):
                if px[x, y][3]: continue
                if any(0 <= x + a < W and 0 <= y + b < H and px[x + a, y + b][3] and px[x + a, y + b][:3] != K for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    nuevos.append((x, y))
        for q in nuevos: px[q] = K + (255,)
        return im
