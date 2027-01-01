"""Pasa la hoja de bestias del usuario (retoques-de-una-vez/criaturas/hoja_bestias_usuario.webp: dos filas, cuatro y tres
retratos con su nombre y su texto debajo) a los PNG de 60 x 76 del juego, con el mismo método que las facciones
(hijos_desde_hoja.py). El Graug no se pasa: el de la hoja es el mismo que ya había. Después, bestias_sombreado.py.
Uso: python bestias_desde_hoja.py [clave ...]   (escribe en assets/fractura/retratos/criaturas/, o en DEST_RETRATOS)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hijos_desde_hoja as H

H.HOJA = os.environ.get("HOJA", os.path.join(H.AQUI, "retoques-de-una-vez", "criaturas", "hoja_bestias_usuario.webp"))
H.CARPETA = "criaturas"
H.ORDEN = [["lobo", "oso", "arana", "sierpe"], ["wyvern", "graug", "caragor"]]
H.OJO = {"lobo": (232, 210, 122), "oso": (201, 138, 74), "arana": (184, 224, 208), "sierpe": (216, 224, 112),
         "wyvern": (255, 200, 80), "graug": (255, 150, 64), "caragor": (255, 208, 80)}
H.ESPEJO = set(); H.SIN_OJOS = set(H.OJO); H.FUERA = {}; H.HUECOS = set(); H.CENTRAR = True

if __name__ == "__main__":
    H.pasar([x for x in sys.argv[1:] if not x.startswith("-")] or ["lobo", "oso", "arana", "sierpe", "wyvern", "caragor"])
