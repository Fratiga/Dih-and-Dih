"""Exporta las figuras animadas del tablero 3D de La Fractura: una tira por tropa y un índice con el tamaño de cada
fotograma, los fotogramas, dónde tiene los pies (px, py), el ancho real del dibujo (bw) y dónde empieza por arriba (top).
Va a assets/fractura/figuras3d/. Hay que volver a correrlo al cambiar los generadores tablero_*.py o heroe_*.py.

- Tropas: idle, w1, w2, a0, a1, a2 y, si vuela, v1, v2.
- Líderes: además h1a, h1b, h1c (su habilidad activa). En el índice van como la secuencia "hab1" con sus tiempos.
- Héroes: todos los fotogramas de las SECUENCIAS de su heroe_<clave>.py (reposo, paso, ataque y las dos habilidades),
  y en el índice las secuencias con sus tiempos ("sec") y cuáles son la habilidad 1 y la 2 ("hab").
Uso: python tools/fractura-retratos/exportar_figuras3d.py [tablero_okran ...]   (sin nombres, todas)"""
import os, sys, json, importlib
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEN = os.path.join(RAIZ, "tools", "fractura-retratos"); sys.path.insert(0, GEN); os.chdir(GEN)
from PIL import Image
SALIDA = os.path.join(RAIZ, "assets", "fractura", "figuras3d")
MODS = [("tablero_anim", "caballeros-del-reino"), ("tablero_okran", None), ("tablero_seosan", None), ("tablero_osses", None),
        ("tablero_dolbred", None), ("tablero_compania", None), ("tablero_balutia", None), ("tablero_nikaalia", None),
        ("tablero_mravec", None), ("tablero_santos", None), ("tablero_hijos", None), ("tablero_nernib", None), ("tablero_pelgiria", None),
        ("tablero_criaturas", None), ("tablero_heroes", None)]
# la activa del líder: los tres fotogramas y cuánto dura cada uno (luego vuelve al reposo)
SEC_LIDER = [("h1a", 160), ("h1b", 200), ("h1c", 260)]
# secuencias de los héroes que no son una de sus dos habilidades
NO_HAB = {"reposo", "paso", "ataque", "duelo_aura", "duelo_fin", "ataque_duelo"}
SOLO = [a for a in sys.argv[1:]]
if SOLO: MODS = [m for m in MODS if m[0] in SOLO]
RUTA_I = os.path.join(SALIDA, "indice.json")
indice = json.load(open(RUTA_I, encoding="utf-8")) if os.path.exists(RUTA_I) else {}
for nombre, fac0 in MODS:
    m = importlib.import_module(nombre)
    fac = fac0 or m.FAC
    tropas = m.TROPAS if hasattr(m, "TROPAS") else m.FACCIONES[fac]
    orden0 = list(m.FOTOS) + list(getattr(m, "VUELO", ())) + list(getattr(m, "HABILIDAD", ()))
    os.makedirs(os.path.join(SALIDA, fac), exist_ok=True); indice[fac] = {}
    for clave, titulo, f in tropas:
        sec = hab = None
        try: hm = importlib.import_module("heroe_" + clave) if nombre == "tablero_heroes" else None
        except ImportError: hm = None
        if hm is not None:
            # el héroe rehecho a mano: sus fotogramas largos y sus secuencias
            fotos = hm.fotos(m, extra=True)
            sec = {k: [[fr, ms] for fr, ms in v] for k, v in hm.SECUENCIAS.items()}
            usados = [fr for v in hm.SECUENCIAS.values() for fr, _ in v]
            orden = [k for k in orden0 if k in fotos] + [k for k in dict.fromkeys(usados) if k in fotos and k not in orden0]
            hab = [k for k in hm.SECUENCIAS if k not in NO_HAB][:2]
        else:
            fotos = f(); orden = [k for k in orden0 if k in fotos]
            if all(k in fotos for k, _ in SEC_LIDER): sec = {"hab1": [list(p) for p in SEC_LIDER]}; hab = ["hab1"]
        fw, fh = fotos["idle"].size
        tira = Image.new("RGBA", (fw * len(orden), fh), (0, 0, 0, 0))
        for i, k in enumerate(orden):
            im = fotos[k]
            if im.size != (fw, fh):          # un fotograma de otro tamaño: centrado por abajo, como si fuera del lienzo
                c = Image.new("RGBA", (fw, fh), (0, 0, 0, 0)); c.alpha_composite(im.crop((0, 0, min(fw, im.width), min(fh, im.height)))); im = c
            tira.alpha_composite(im, (i * fw, 0))
        tira.save(os.path.join(SALIDA, fac, clave + ".png"))
        # los pies: la fila opaca más baja del reposo y el centro de lo opaco en sus cuatro últimas filas
        a = fotos["idle"].getchannel("A").load(); pie = max(y for y in range(fh) for x in range(fw) if a[x, y] > 0)
        xs = [x for y in range(max(0, pie - 3), pie + 1) for x in range(fw) if a[x, y] > 0]
        caja = fotos["idle"].getchannel("A").getbbox()
        e = {"nombre": titulo, "w": fw, "h": fh, "fotos": orden, "px": round(sum(xs) / len(xs), 1), "py": pie + 1, "bw": caja[2] - caja[0], "top": caja[1]}
        if sec: e["sec"] = sec; e["hab"] = hab
        indice[fac][clave] = e
    print("ok", fac, len(tropas))
json.dump(indice, open(os.path.join(SALIDA, "indice.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
