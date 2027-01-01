"""Hojas de retratos con el nombre de cada tropa debajo, una por facción (para mandárselas al usuario).
Uso: python hoja_nombres.py [faccion ...]   (escribe hojas/retratos_<faccion>.png)"""
import os, re, sys, json, subprocess
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, "..", "..")
RET = os.path.join(RAIZ, "assets", "fractura", "retratos")
# los nombres de las tropas de cada facción, leídos de js/fractura-datos.js con node
js = r"""
global.window = global; require(process.argv[1]);
const D = global.FracturaDatos || global.FRACTURA_DATOS || module.exports;
"""
def nombres():
    src = os.path.join(RAIZ, "js", "fractura-datos.js")
    code = "const D=require(%r);const o={};for(const k in D.FACCIONES){const f=D.FACCIONES[k];o[k]={nombre:f.nombre,tropas:{}};for(const c in (f.tropas||{}))o[k].tropas[c]=f.tropas[c][0];}console.log(JSON.stringify(o));" % src.replace("\\", "/")
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True, encoding="utf-8")
    return json.loads(out.stdout)
def mano():
    s = open(os.path.join(RAIZ, "js", "fractura-retratos.js"), encoding="utf-8").read()
    i = s.index("const MANO = {"); j = s.index("};", i)
    bloque = s[i:j]; res = {}
    for m in re.finditer(r'(?:"([\w-]+)"|(\w+)):\s*\[([^\]]*)\]', bloque):
        res[m.group(1) or m.group(2)] = re.findall(r'"([\w-]+)"', m.group(3))
    return res
VAR = {"_f": " (mujer)", "_goliath": " (goliath)"}
def hoja(fac, nombre_fac, tropas, claves):
    E = 4; cw, ch = 64 * E, 76 * E; th = 34; cols = 6
    rows = (len(claves) + cols - 1) // cols
    h = Image.new("RGB", (min(cols, len(claves)) * (cw + 12) + 12, 44 + rows * (ch + th + 12) + 12), (38, 38, 42)); d = ImageDraw.Draw(h)
    fb = ImageFont.truetype("arialbd.ttf", 24); f = ImageFont.truetype("arial.ttf", 20)
    d.text((14, 10), nombre_fac, fill=(240, 226, 190), font=fb)
    for i, k in enumerate(claves):
        x = 12 + (i % cols) * (cw + 12); y = 44 + (i // cols) * (ch + th + 12)
        im = Image.open(os.path.join(RET, fac, k + ".png")).convert("RGBA").resize((60 * E, 76 * E), Image.NEAREST)
        bg = Image.new("RGBA", im.size, (38, 38, 42, 255)); bg.alpha_composite(im); h.paste(bg.convert("RGB"), (x + 2 * E, y))
        base = k; suf = ""
        for v, t in VAR.items():
            if k.endswith(v): base = k[:-len(v)]; suf = t
        t = tropas.get(base, base) + suf
        w = d.textlength(t, font=f)
        if w > cw + 8: f2 = ImageFont.truetype("arial.ttf", 16); w = d.textlength(t, font=f2)
        else: f2 = f
        d.text((x + (cw - w) / 2, y + ch + 6), t, fill=(236, 226, 200), font=f2)
    ruta = os.path.join(AQUI, "hojas", "retratos_%s.png" % fac); h.save(ruta); return ruta
if __name__ == "__main__":
    N = nombres(); M = mano()
    pedidas = sys.argv[1:] or [k for k in M if k not in ("heroes", "criaturas")]
    for fac in pedidas:
        print(hoja(fac, N.get(fac, {}).get("nombre", fac), N.get(fac, {}).get("tropas", {}), M[fac]))
