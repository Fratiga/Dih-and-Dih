"""Lo común a los generadores de las facciones nuevas: el bucle que pinta cada tropa con su tono de piel, la guarda (con la
piel aclarada como en las demás) y monta la hoja de repaso.
Uso desde cada generador: correr(modulo, TROPAS, CARPETA, OJOS, TONO_TROPA, "nombre_hoja.png", NO_TOCAR)"""
import os, sys
from retrato_px import ESCALA, hexc, hoja
import dolbred_retratos as DR
from dolbred_retratos import TONOS

SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)
DEST = os.environ.get("DEST_RETRATOS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "fractura", "retratos")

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
        lista.append((nombre, DR.guardar_piel(r, ruta, hexc(OJOS[clave]), mod.PIEL)))
    if lista: hoja(lista, os.path.join(SP, nombre_hoja), E=5 if solo else 4)
    print("ok", len(lista))
