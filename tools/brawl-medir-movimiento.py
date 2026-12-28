"""Brawl: mide la fluidez de una grabación de tools/brawl-grabar.mjs (28-dic-2026, comparar a Laia con Darian).

Uso: python tools/brawl-medir-movimiento.py <carpeta de grabación> [<otra carpeta> ...]

Para cada fotograma recorta una ventana fija anclada a los pies del luchador 1 (así el desplazamiento no cuenta) y la
compara con la del fotograma anterior. Por estado (quieto, caminar, correr, girar...) da:
  - cambio medio por fotograma (media de la diferencia de color en la ventana): lo «rápido» que se mueve el dibujo;
  - p95 y máximo: los saltos; un máximo muy por encima de la media es un tirón;
  - tirones: fotogramas con más de 3 veces la mediana del estado (y por encima de un mínimo);
  - congelados: fotogramas idénticos al anterior (el dibujo no cambia aunque el personaje se mueva);
  - los golpes salen cada uno aparte («ataque:<golpe>»);
  - cabeceo: cuánto sube y baja lo más alto de la silueta (px; solo con los sprites de BRAWL_SPRITE=1).
"""
import json, os, sys
from PIL import Image, ImageChops, ImageStat

VENTANA = (70, 130, 70, 10)   # izquierda, arriba, derecha, abajo, en px de pantalla desde los pies


def recorte(im, e, L):
    x, y = e["x"] - L["x"], e["y"] - L["y"]
    return im.crop((x - VENTANA[0], y - VENTANA[1], x + VENTANA[2], y + VENTANA[3])).convert("RGB")


def medir(carpeta):
    """Con BRAWL_SPRITE=1 al grabar hay un sNNNN.png por fotograma con solo el sprite (sin fondo): se usa ese. Si no, la
    captura de pantalla recortada por los pies (con el fondo, que mete ruido)."""
    m = json.load(open(os.path.join(carpeta, "meta.json"), encoding="utf-8"))
    L = m["lienzo"]
    porestado, alturas, prev, prevE = {}, {}, None, None
    for f in m["fotogramas"]:
        e = f["luchadores"][0]
        sp = os.path.join(carpeta, "f", "s" + f["archivo"])
        if os.path.exists(sp):
            im = Image.open(sp).convert("RGBA")
            caja = im.getchannel("A").getbbox()
            if caja and e["estado"] in ("quieto", "caminar", "correr"):
                alturas.setdefault(e["estado"], []).append(caja[1])
            r = Image.new("RGB", im.size, (40, 40, 60)); r.paste(im, (0, 0), im)
        else:
            r = recorte(Image.open(os.path.join(carpeta, "f", f["archivo"])), e, L)
        # los golpes, cada uno aparte (ataque:ligero, ataque:aire_neutro...)
        clave = f"ataque:{e.get('golpe')}" if e["estado"] == "ataque" and e.get("golpe") else e["estado"]
        if prev is not None and prevE == clave and prev.size == r.size:
            d = ImageStat.Stat(ImageChops.difference(r, prev).convert("L")).mean[0]
            porestado.setdefault(clave, []).append(d)
        prev, prevE = r, clave
    return porestado, alturas


def resumen(nombre, medida):
    porestado, alturas = medida
    print(f"== {nombre}")
    print(f"   {'estado':24} {'fot':>4} {'medio':>6} {'p95':>6} {'máx':>6} {'tirones':>7} {'congel.':>7}")
    for est, ds in sorted(porestado.items(), key=lambda kv: -len(kv[1])):
        if len(ds) < 8:
            continue
        s = sorted(ds)
        med = s[len(s) // 2]
        p95 = s[int(len(s) * 0.95) - 1]
        tir = sum(1 for d in ds if d > max(3 * med, 1.5))
        cong = sum(1 for d in ds if d < 0.05)
        al = alturas.get(est, [])
        cab = f"{max(al) - min(al):3d} px" if al else "  -"
        print(f"   {est:24} {len(ds):4} {sum(ds)/len(ds):6.2f} {p95:6.2f} {max(ds):6.2f} {tir:7} {cong:7}   cabeceo {cab}")


if __name__ == "__main__":
    for c in sys.argv[1:]:
        resumen(os.path.basename(c.rstrip("/\\")), medir(c))
