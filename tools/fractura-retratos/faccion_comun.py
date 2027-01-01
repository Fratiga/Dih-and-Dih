"""Lo común a los generadores de las facciones nuevas: el bucle que pinta cada tropa con su tono de piel, la guarda (con la
piel aclarada como en las demás) y monta la hoja de repaso.
Uso desde cada generador: correr(modulo, TROPAS, CARPETA, OJOS, TONO_TROPA, "nombre_hoja.png", NO_TOCAR)"""
import os, sys
from retrato_px import ESCALA, hexc, hoja
import dolbred_retratos as DR
from dolbred_retratos import TONOS

SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos")

def guardar_vivo(r, ruta, ojo, colores=40):
    """como guardar(), pero sin apagar ni oscurecer los colores (los héroes, a juego con la maqueta del usuario): solo una
    paleta corta para limpiar; los ojos se quedan con su color exacto"""
    from PIL import Image
    im = r.imagen()
    rgb = im.convert("RGB").quantize(colors=colores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = Image.merge("RGBA", (*rgb.split(), im.split()[3])); p = out.load(); pi = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if pi[x, y][3] and pi[x, y][:3] == ojo: p[x, y] = ojo + (255,)
            elif p[x, y][3] and p[x, y][:3] == ojo: p[x, y] = tuple(max(0, v - 50) for v in ojo) + (255,)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    out.save(ruta)
    return out

def correr(mod, TROPAS, CARPETA, OJOS, TONO_TROPA, nombre_hoja, NO_TOCAR=()):
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave in NO_TOCAR and "--forzar" not in sys.argv: print("salto %s: no se regenera" % clave); continue
        ESCALA[0] = 1.0
        t = TONO_TROPA.get(clave, "rosado"); mod.PIEL = TONOS[t]; DR.poner_tono(t)
        import compania_retratos as CR; CR.PIEL = mod.PIEL
        r = f()
        ruta = os.path.join(DEST, CARPETA, clave + ".png"); os.makedirs(os.path.dirname(ruta), exist_ok=True)
        if getattr(mod, "VIVO", False): lista.append((nombre, guardar_vivo(r, ruta, hexc(OJOS[clave]))))
        else: lista.append((nombre, DR.guardar_piel(r, ruta, hexc(OJOS[clave]), mod.PIEL)))
    if lista: hoja(lista, os.path.join(SP, nombre_hoja), E=5 if solo else 4)
    print("ok", len(lista))
