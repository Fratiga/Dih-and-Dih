"""Pasa la hoja redibujada por el usuario de las Escuelas de Seosan (retoques-de-una-vez/seosan/hoja_usuario_24dic.webp:
dos filas, seis y cinco retratos con el nombre debajo) a PNG de 60 x 76, con el método de las demás facciones
(hijos_desde_hoja.py). Los dibujos se quedan tal cual; el color se cambia después con seosan_recolor.py (al usuario le
gustaron los dibujos pero no el coloreado). La hoja viene a unos 3,73 px por píxel.
Uso: python seosan_desde_hoja.py [clase ...]   (escribe en DEST_RETRATOS, por defecto retoques-de-una-vez/seosan/dibujo/)"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ["PX_MIN"] = "2"; os.environ.setdefault("PX_FIJO", "3.726")
os.environ.setdefault("DEST_RETRATOS", os.path.join(AQUI, "retoques-de-una-vez", "seosan", "dibujo"))
sys.path.insert(0, AQUI)
import hijos_desde_hoja as H

H.HOJA = os.environ.get("HOJA", os.path.join(H.AQUI, "retoques-de-una-vez", "seosan", "hoja_usuario_24dic.webp"))
H.CARPETA = "seosan"
H.ORDEN = [["guerrero", "cazador", "arcanista", "paladin", "picaro", "maestro"],
           ["monje", "lider", "piquero", "hostigador", "kirin"]]
H.OJO = {k: (168, 240, 200) for k in sum(H.ORDEN, [])}
H.ESPEJO = set(); H.SIN_OJOS = set(H.OJO); H.FUERA = {}; H.HUECOS = set(); H.CENTRAR = True; H.MASCARA_CELDAS = True
H.RELLENAR = {}
H.TOL_FONDO = {"piquero": 3}   # el sombrero negro del lancero es casi del color del fondo
H.MOTA_MIN = {k: 25 for k in ("guerrero", "cazador", "arcanista", "paladin", "picaro", "maestro", "monje", "piquero", "hostigador")}   # trozos del título de la hoja

if __name__ == "__main__":
    H.pasar([x for x in sys.argv[1:] if not x.startswith("-")])
