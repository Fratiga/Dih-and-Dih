"""Revisa un héroe del tablero antes de enseñarlo: python revisar_heroe.py genichiro

Junta las comprobaciones que salieron de las correcciones del usuario (memoria feedback_heroes_tablero_animacion):
- codos: cercano < 75° o cualquiera < 65° en reposo/guardia; en fotogramas de golpe (marcados con golpe=True o con
  estela en el nombre de la secuencia de ataque) el cercano debería pasar de 130°;
- muñeca: ángulo entre el antebrazo y el arma (ka, sa o ang) fuera de -65..80° parece empuñadura invertida;
- brazo, mano o arma dentro de la caja de la cabeza (TRAS_CABEZA), piezas pintadas encima de la cabeza (choques),
  efectos fuertes sobre la cabeza y píxeles cortados."""
import sys, math, importlib
k = sys.argv[1]; sys.argv = ["x"]
import tablero_heroes as TH, efectos as EF
M = importlib.import_module("heroe_" + k)
n0, f0, c0 = len(EF.CORTADOS), len(EF.CHOQUES_FX), len(TH.CHOQUES)
if hasattr(M, "TRAS_CABEZA"): M.TRAS_CABEZA.clear()
M.fotos(TH, extra=True)
P_ = M.ULTIMAS_POSES
HOM = getattr(M, "HOMBROS", {"lado": (2, -2), "espalda": (4, -3), "frente": (-2, 5)})
L = getattr(M, "BRAZO", 8.0); base = getattr(M, "GIRO_BASE", "lado")
golpe = set()
for nombre, sec in M.SECUENCIAS.items():
    if nombre.startswith("ataque"):
        for f, _ in sec:
            if f[-2:] in ("a1", "1a", "1b", "1m") or f.endswith("a1"): golpe.add(f)
avisos = []
for f, P in P_.items():
    if P.get("md") is None or P.get("mt") is None: continue
    cue = P["cue"]; g = P.get("giro", base); dd, dt = HOM[g]
    hd, ht = (cue[0] + dd, cue[1] + 3), (cue[0] + dt, cue[1] + 3)
    ang = []
    for h, m in ((hd, P["md"]), (ht, P["mt"])):
        d = min(2 * L - 0.05, math.dist(h, m)); ang.append(round(math.degrees(2 * math.asin(d / (2 * L)))))
    if ang[0] < 75 or min(ang) < 65: avisos.append(f"{f:5s} codo muy doblado: cercano {ang[0]}°, lejano {ang[1]}°")
    if (P.get("golpe") or f in golpe) and ang[0] < 130: avisos.append(f"{f:5s} golpe con el brazo doblado: {ang[0]}° (estirar a 140-150°)")
    arma = next((P[c] for c in ("ka", "sa", "ang") if c in P and isinstance(P[c], (int, float))), None)
    if arma is not None and P.get("katana", "mano") == "mano" and not P.get("ktras"):
        md = P["md"]
        elige = (lambda x, y: -y) if P.get("codo_alto") else ((lambda x, y: -x) if P.get("colgando") else (lambda x, y: y))
        codo = TH._ik(hd, md, L, L, elige)[0]
        ante = math.degrees(math.atan2(md[1] - codo[1], md[0] - codo[0]))
        mu = (math.degrees(arma) - ante + 180) % 360 - 180
        if not (-65 <= mu <= 80): avisos.append(f"{f:5s} muñeca a {mu:.0f}° del antebrazo (parece empuñadura invertida)")
for a in avisos: print(a)
print("cabeza tapada por brazo/arma:", getattr(M, "TRAS_CABEZA", []))
print("piezas encima de la cabeza:", TH.CHOQUES[c0:][:6])
print("efectos fuertes sobre la cabeza:", len(EF.CHOQUES_FX) - f0, "  píxeles cortados:", len(EF.CORTADOS) - n0)
print("LIMPIO" if not avisos and not getattr(M, "TRAS_CABEZA", []) and len(TH.CHOQUES) == c0 and len(EF.CHOQUES_FX) == f0 and len(EF.CORTADOS) == n0 else "REVISAR")
