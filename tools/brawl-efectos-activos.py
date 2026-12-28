"""Brawl: hoja de revisión de los efectos de ataque. De una o más grabaciones de tools/brawl-grabar.mjs (mejor con
BRAWL_CAJAS=1, para ver las cajas) saca, de cada golpe, solo los fotogramas en que pega (la ventana de sus cajas, uno
antes y uno después) y los que no tienen caja pero llevan efecto (disparos, lanzamientos, «Sin Perdón»), recortados
alrededor del luchador y ampliados. Así se ve si el efecto sigue el golpe y si queda dentro de la caja.

Uso: python tools/brawl-efectos-activos.py <datos del personaje .ts> <salida.png> <grabación> [<grabación> ...]
     (escribe salida-1.png, salida-2.png... con unas 8 filas cada una)
"""
import json, os, re, sys
from PIL import Image, ImageDraw

ESC, CW, CH, FILAS = 3, 110, 104, 8
RITMO = 1.35
LENTOS = {"ligero", "medio", "ligero_abajo", "medio_abajo", "ligero_arriba", "medio_arriba", "aire_neutro", "aire_adelante",
          "aire_atras", "aire_arriba", "aire_abajo", "aire_neutro_l", "aire_adelante_l", "aire_atras_l", "aire_arriba_l", "aire_abajo_l"}

def ventanas(ts_path):
    txt = open(ts_path, encoding="utf-8").read()
    v = {}
    for m in re.finditer(r"^\s{4}(\w+): \{(.*)$", txt, re.M):
        nombre, resto = m.group(1), m.group(2)
        cajas = re.findall(r"c\(\s*-?[\d.]+,\s*-?[\d.]+,\s*[\d.]+,\s*[\d.]+,\s*(\d+),\s*(\d+)", resto)
        if cajas:
            # los ligeros y medios van al ritmo lento (datos/ritmo.ts): sus cajas, estiradas
            k = RITMO if nombre in LENTOS else 1
            r = lambda x: max(1, int(x * k + 0.5))
            v[nombre] = (min(r(int(a)) for a, _ in cajas) - 1, max(r(int(b)) for _, b in cajas) + 1)
        lan = re.search(r"lanzamiento: \{ t: (\d+)", resto)
        if lan:
            t = int(lan.group(1)); v[nombre] = (t - 3, t + 3)
    # los de Cassius sin caja que llevan efecto (arte/cassius-efectos.ts)
    extra = {"esp_k_disparo": (2, 7), "esp_k_alto": (2, 7), "esp_lado_aire": (5, 10), "antiaereo": (8, 13),
             "esp_neutral": (9, 15), "esp_neutral_aire": (9, 15), "esp_k_cefiro": (3, 13), "definitiva": (9, 52)}
    for k, w in extra.items():
        v.setdefault(k, w)
    return v

def main():
    ts, salida, grabs = sys.argv[1], sys.argv[2], sys.argv[3:]
    vent = ventanas(ts)
    filas = []
    for gdir in grabs:
        meta = json.load(open(os.path.join(gdir, "meta.json"), encoding="utf-8"))
        actual, vistos = None, set()
        for f in meta["fotogramas"]:
            l = f["luchadores"][0]
            if l["estado"] != "ataque" or l["golpe"] not in vent:
                actual = None; continue
            clave = (f["etiqueta"], l["golpe"])
            if actual is None or actual["clave"] != clave or l["t"] < actual["ult"]:
                actual = {"clave": clave, "ult": -1, "fotos": []}; filas.append(actual)
            a, b = vent[l["golpe"]]
            if l["golpe"] == "definitiva" and l["t"] not in (10, 11, 12, 17, 24, 25, 26, 30, 31, 48, 49):
                actual["ult"] = l["t"]; continue
            if a <= l["t"] <= b and l["t"] not in vistos and l["t"] != actual["ult"]:
                actual["fotos"].append((os.path.join(gdir, "f", f["archivo"]), l["x"], l["y"], l["t"]))
            actual["ult"] = l["t"]
    filas = [r for r in filas if r["fotos"]]
    if not filas:
        print("sin golpes"); return
    base = os.path.splitext(salida)[0]
    for hoja in range(0, len(filas), FILAS):
        grupo = filas[hoja:hoja + FILAS]
        ncol = max(len(r["fotos"]) for r in grupo)
        W, H = ncol * (CW * ESC + 4) + 4, len(grupo) * (CH * ESC + 22) + 4
        img = Image.new("RGB", (W, H), (18, 16, 26))
        d = ImageDraw.Draw(img)
        y = 4
        for r in grupo:
            d.text((6, y), f"{r['clave'][0]} · {r['clave'][1]}", fill=(230, 226, 214))
            x = 4
            for (ruta, cx, cy, t) in r["fotos"]:
                fr = Image.open(ruta).convert("RGB")
                x0, y0 = int(cx - CW / 2), int(cy - 86)
                c = fr.crop((x0, y0, x0 + CW, y0 + CH)).resize((CW * ESC, CH * ESC), Image.NEAREST)
                img.paste(c, (x, y + 14))
                d.text((x + 4, y + 16), f"t{t}", fill=(255, 241, 184))
                x += CW * ESC + 4
            y += CH * ESC + 22
        ruta = f"{base}-{hoja // FILAS + 1}.png"
        img.save(ruta); print(ruta, len(grupo), "golpes")

main()
