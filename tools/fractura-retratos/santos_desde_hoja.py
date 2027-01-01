"""Pasa la hoja retocada por el usuario de los Santos de Asmodeo (retoques-de-una-vez/santos-de-asmodeo/hoja_retocada_usuario.webp,
dos filas de seis retratos con el nombre debajo) a los doce PNG de 60 x 76 del juego, con el mismo método que los Hijos
del Acero (hijos_desde_hoja.py). Los ojos de brillo (amarillo pálido) pasan al color exacto de la tropa; el oro de las
cruces, los halos y los soles no se toca (es más saturado).
Uso: python santos_desde_hoja.py [clase ...]   (escribe en assets/fractura/retratos/santos-de-asmodeo/, o en DEST_RETRATOS)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hijos_desde_hoja as H

H.HOJA = os.environ.get("HOJA", os.path.join(H.AQUI, "retoques-de-una-vez", "santos-de-asmodeo", "hoja_retocada_usuario.webp"))
H.CARPETA = "santos-de-asmodeo"
H.ORDEN = [["guerrero", "cazador", "arcanista", "paladin", "picaro", "sanador"],
           ["inquisidor", "lider", "piquero", "catafracto", "jinete_alado", "eco"]]
H.OJO = {k: (255, 240, 176) for k in sum(H.ORDEN, [])}
H.ESPEJO = set(); H.SIN_OJOS = {"lider"}; H.FUERA = {}; H.HUECOS = {"cazador"}
H.ES_OJO = lambda c: c[0] > 200 and c[1] > 185 and c[2] > 110 and c[0] - c[2] > 30
# los ojos que la detección no coge (más apagados en la hoja, o dentro de la ranura del yelmo), leídos píxel a píxel
H.OJOS_A_MANO = {"cazador": [(33, 32), (38, 32)], "paladin": [(25, 28), (26, 28), (36, 28), (37, 28)],
                 "piquero": [(27, 30), (28, 30), (34, 30), (35, 30)], "arcanista": [(25, 31)], "inquisidor": [(34, 31)],
                 "jinete_alado": [(15, 21), (20, 21)], "eco": [(25, 29), (26, 29), (28, 29), (27, 30), (33, 29), (35, 29), (34, 30)]}

if __name__ == "__main__":
    H.pasar([x for x in sys.argv[1:] if not x.startswith("-")])
