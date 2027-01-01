"""Lista las tropas de cada facción con algún fotograma que pierde píxeles por el borde del lienzo (fuera de la imagen o
pegados al borde sin sitio para su perfil), en cualquier fotograma y por cualquier lado.
Uso: python revisa_bordes.py"""
import importlib, sys
import efectos as EF
MODS = ["tablero_anim", "tablero_compania", "tablero_hijos", "tablero_santos", "tablero_osses", "tablero_mravec", "tablero_okran",
        "tablero_dolbred", "tablero_criaturas", "tablero_seosan", "tablero_nikaalia", "tablero_nernib", "tablero_heroes", "tablero_pelgiria"]
malos = 0
for nombre in MODS:
    m = importlib.import_module(nombre)
    tropas = m.TROPAS if hasattr(m, "TROPAS") else [t for lista in m.FACCIONES.values() for t in lista]
    for clave, _, f in tropas:
        n0 = len(EF.CORTADOS); fo = f()
        if len(EF.CORTADOS) > n0:
            malos += 1; print(nombre, clave, "píxeles cortados:", sum(n for _, _, n in EF.CORTADOS[n0:]), "en", len(EF.CORTADOS) - n0, "fotogramas")
print("tropas con cortes:", malos)
EF.CORTADOS.clear()
