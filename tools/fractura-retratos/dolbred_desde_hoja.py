"""Pasa la hoja retocada por el usuario de la Academia Arcana de Dolbred (retoques-de-una-vez/dolbred/hoja_retocada_usuario.webp:
dos filas de seis retratos con el nombre debajo y el Eco aparte) a los PNG de 60 x 76 del juego, con el método de las demás
facciones (hijos_desde_hoja.py). El Eco no se toca: el usuario pidió ignorarlo. La hoja viene a unos 3,07 px por píxel.
Uso: python dolbred_desde_hoja.py [clase ...]   (escribe en assets/fractura/retratos/academia-arcana-de-dolbred/)"""
import os, sys
os.environ["PX_MIN"] = "2"; os.environ.setdefault("PX_FIJO", "3.067")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hijos_desde_hoja as H

H.HOJA = os.environ.get("HOJA", os.path.join(H.AQUI, "retoques-de-una-vez", "dolbred", "hoja_retocada_usuario.webp"))
H.CARPETA = "academia-arcana-de-dolbred"
H.ORDEN = [["guerrero", "cazador", "arcanista", "paladin", "picaro", "archimago"],
           ["golem", "alquimista", "lider", "piquero", "volador", "jinete_alado"],
           ["eco"]]
H.OJO = {k: (185, 140, 255) for k in sum(H.ORDEN, [])}
H.OJO.update({"alquimista": (184, 240, 138), "volador": (143, 232, 255), "eco": (226, 214, 255)})
H.ESPEJO = set(); H.SIN_OJOS = set(H.OJO); H.FUERA = {}; H.HUECOS = set(); H.CENTRAR = True; H.MASCARA_CELDAS = True
H.RELLENAR = {"golem": [(0, 59, 36, 75)]}   # las grietas oscuras entre las piedras no son fondo
H.TOL_FONDO = {}
H.MOTA_MIN = {"volador": 12, "jinete_alado": 12}   # motas sueltas de la hoja sobre las alas
TODAS = [k for k in sum(H.ORDEN, []) if k != "eco"]

if __name__ == "__main__":
    H.pasar([x for x in sys.argv[1:] if not x.startswith("-")] or TODAS)
