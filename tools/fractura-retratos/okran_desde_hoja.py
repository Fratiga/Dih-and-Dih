"""Pasa la hoja retocada por el usuario de los Clanes de Okran (retoques-de-una-vez/okran/hoja_retocada_usuario.webp: cuatro
filas de seis retratos con el nombre debajo, las variantes de mujer y de goliath incluidas) a los PNG de 60 x 76 del
juego, con el método de las demás facciones (hijos_desde_hoja.py). La hoja viene pequeña (unos 2,7 px por píxel).
Uso: python okran_desde_hoja.py [clase ...]   (escribe en assets/fractura/retratos/okran/, o en DEST_RETRATOS)"""
import os, sys
os.environ["PX_MIN"] = "2"; os.environ.setdefault("PX_FIJO", "2.70")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hijos_desde_hoja as H

H.HOJA = os.environ.get("HOJA", os.path.join(H.AQUI, "retoques-de-una-vez", "okran", "hoja_retocada_usuario.webp"))
H.CARPETA = "okran"
H.ORDEN = [["guerrero", "guerrero_f", "guerrero_goliath", "cazador", "cazador_f", "arcanista"],
           ["chaman", "chaman_f", "paladin", "paladin_goliath", "picaro", "berserker"],
           ["berserker_f", "piquero", "jinete", "hostigador", "aguila", "eco"],
           ["lider"]]
H.OJO = {k: (255, 210, 74) for k in sum(H.ORDEN, [])}
H.OJO.update({"arcanista": (154, 242, 122), "chaman": (154, 242, 122), "chaman_f": (154, 242, 122), "paladin": (255, 176, 58),
              "paladin_goliath": (255, 176, 58), "berserker": (255, 90, 58), "berserker_f": (255, 90, 58), "aguila": (255, 210, 122), "eco": (233, 251, 255)})
H.ESPEJO = set(); H.SIN_OJOS = set(H.OJO); H.FUERA = {}; H.HUECOS = set(); H.CENTRAR = True; H.MASCARA_CELDAS = True
H.RELLENAR = {"guerrero_goliath": [(2, 5, 47, 67)]}   # la sombra entre la capa y el brazo
H.TOL_FONDO = {"jinete": 3}   # el lomo del lobo es casi del color del fondo

if __name__ == "__main__":
    H.pasar([x for x in sys.argv[1:] if not x.startswith("-")])
