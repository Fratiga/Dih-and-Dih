"""Brawl: hoja de evaluación de Laia en PDF, con todos los fotogramas de cada animación grabados en el juego (la
misma que la de Torvrena, tools/brawl-pdf-torvrena.py, con sus secciones).
Uso: python tools/brawl-pdf-laia.py <carpeta> <salida.pdf>
La carpeta tiene una subcarpeta por guion de tools/brawl-grabar.mjs (laia-reposo, laia-desplazamiento,
laia-kit, laia-suelo, laia-golpes, laia-aire, laia-aereos, laia-reacciones, laia-momentos) y
textos.json con la descripción de cada dibujo (node tools/brawl-textos-laia.ts > textos.json). Con PAGINAS=<carpeta> guarda además
cada página en PNG para revisarla."""
import json, os, sys, datetime
from PIL import Image, ImageDraw, ImageFont

BASE, SALIDA = sys.argv[1], sys.argv[2]
F = "C:/Windows/Fonts/"
def fuente(n, t): return ImageFont.truetype(F + n, t)
F_T, F_H, F_N, F_P, F_E = fuente("segoeuib.ttf", 54), fuente("segoeuib.ttf", 30), fuente("segoeui.ttf", 22), fuente("segoeui.ttf", 26), fuente("segoeui.ttf", 15)
PW, PH, M = 2339, 1654, 60               # A4 apaisado a 200 ppp
FONDO, TINTA, GRIS, ACENTO = (250, 248, 244), (28, 26, 32), (110, 106, 116), (150, 60, 40)
TW, TH, ESC = 100, 110, 2                # recorte en píxeles del juego alrededor de Torvrena, y aumento
CW, CH = TW * ESC, TH * ESC
COLS = (PW - 2 * M) // (CW + 10)
FILAS = (PH - 2 * M - 70) // (CH + 34)

TEXTOS = json.load(open(os.path.join(BASE, "textos.json"), encoding="utf-8"))
TEXTOS.update({
    "Andar": "Anda chulesco, la cadera meciéndose, la mano en la cadera y el poncho balanceándose; la cabeza sube y baja un píxel. Los pies apoyados no patinan.",
    "Correr": "Corre inclinado sujetándose el sombrero para que no se le vuele, braceando con la otra mano y el poncho al viento.",
})

SECCIONES = [
    ("laia-reposo", "Reposo (quieto, comprueba el filo, cambia el peso)"), ("laia-desplazamiento", "Desplazamiento"),
    ("laia-golpes", "Golpes: la daga, la estocada a fondo, arriba, los tres a la carrera y burla"),
    ("laia-suelo", "Golpes de suelo"), ("laia-kit", "Especiales, agarres y «Por la espalda»"),
    ("laia-aire", "Salto y aire"), ("laia-aereos", "Ataques aéreos"),
    ("laia-aereos-contacto", "Caída rápida y aéreos que conectan"),
    ("laia-reacciones", "Reacciones y estados"),
    ("laia-forma-torvrena", "Forma ajena y burla contra Torvrena"),
    ("laia-forma-cassius", "Forma ajena y burla contra Cassius"),
    ("laia-forma-hooey", "Forma ajena y burla contra Hooey"),
    ("laia-forma-eledar", "Forma ajena y burla contra Eledar"),
    ("laia-forma-darian", "Forma ajena y burla contra Darian"),
    ("laia-forma-ryn", "Forma ajena y burla contra Ryn"),
    ("laia-momentos", "Entrada, victoria y derrota"),
]
NOMBRE_ESTADO = {
    "quieto": "reposo", "caminar": "andar", "correr": "correr", "girar": "girar", "agachado": "agachada", "presalto": "impulso",
    "aire": "en el aire", "aterrizaje": "aterrizaje", "rodar": "rodar", "esquiva": "esquiva", "esquivaAire": "esquiva aérea",
    "guardia": "cubrirse", "guardiaRota": "guardia rota", "agarrando": "sujeta", "agarrado": "agarrado", "paralizado": "parado",
    "rebote": "rebote", "aturdido": "golpeado / despedido", "tumbado": "tumbado", "levantar": "levantarse", "tech": "recuperación",
    "indefenso": "indefenso", "reaparicion": "reaparición", "borde": "colgado del borde", "subirBorde": "sube del borde",
}

def recorte(base, f, lienzo):
    im = Image.open(os.path.join(base, "f", f["archivo"])).convert("RGB")
    k, px = im.width / lienzo["w"], im.width / 640
    l = f["luchadores"][0]
    cx, cy = (l["x"] - lienzo["x"]) * k, (l["y"] - lienzo["y"]) * k
    r = im.crop((int(cx - 45 * px), int(cy - 95 * px), int(cx + 55 * px), int(cy + 15 * px)))
    return r.resize((CW, CH), Image.NEAREST)

def grupos(meta):
    """Animaciones: tramos seguidos con el mismo estado y golpe. Los tramos de reposo entre golpes van como vecinos."""
    fs = meta["fotogramas"]
    out, ini = [], 0
    clave = lambda f: (f["luchadores"][0]["estado"], f["luchadores"][0]["golpe"])
    for i in range(1, len(fs) + 1):
        if i == len(fs) or clave(fs[i]) != clave(fs[ini]) or (fs[i].get("etiqueta") and fs[i]["etiqueta"] != fs[ini].get("etiqueta") and clave(fs[i]) == clave(fs[ini]) and fs[i]["etiqueta"] != ""):
            out.append((ini, i))
            ini = i
    return out

paginas, indice = [], []
def pagina_nueva(titulo, sub=""):
    p = Image.new("RGB", (PW, PH), FONDO)
    d = ImageDraw.Draw(p)
    d.text((M, M - 20), titulo, font=F_H, fill=TINTA)
    if sub: d.text((M, M + 22), sub, font=F_N, fill=GRIS)
    d.text((PW - M - 300, PH - M + 10), f"Laia · página {len(paginas) + 2}", font=F_N, fill=GRIS)
    paginas.append(p)
    return p, d

total_fotogramas, total_anim = 0, 0
for carpeta, nombre in SECCIONES:
    ruta = os.path.join(BASE, carpeta)
    if not os.path.exists(os.path.join(ruta, "meta.json")): continue
    meta = json.load(open(os.path.join(ruta, "meta.json"), encoding="utf-8"))
    fs, lienzo = meta["fotogramas"], meta["lienzo"]
    indice.append((nombre, len(paginas) + 2))
    for a, b in grupos(meta):
        l0 = fs[a]["luchadores"][0]
        est, golpe = l0["estado"], l0["golpe"]
        if est in ("ko", "fuera"): continue
        # el reposo entre golpes solo como vecino; en su propia sección, entero (un bucle de 360 ticks)
        if est == "quieto" and carpeta not in ("laia-reposo", "laia-momentos") and b - a < 300:
            if not any(fs[j]["luchadores"][0]["dibujo"] in ("Frenar",) for j in range(a, b)): continue
        if carpeta == "laia-reposo" and est == "quieto" and a == 0: b = min(b, 360)
        ant = max(0, a - 2) if a > 0 else a
        des = min(len(fs), b + 4)
        rango = list(range(ant, des))
        etiqueta = fs[a].get("etiqueta") or ""
        titulo = (golpe or NOMBRE_ESTADO.get(est, est))
        dibujos = []
        for j in range(a, b):
            n = fs[j]["luchadores"][0].get("dibujo", "")
            if not dibujos or dibujos[-1][0] != n: dibujos.append([n, j - a, j - a])
            else: dibujos[-1][2] = j - a
        total_anim += 1
        total_fotogramas += b - a
        resumen = " · ".join(f"{n} ({x}" + (f"–{y})" if y != x else ")") for n, x, y in dibujos)
        por_pag = COLS * FILAS
        for k0 in range(0, len(rango), por_pag):
            parte = rango[k0:k0 + por_pag]
            # el paso del guion en el que se grabó: en los golpes es su nombre; en los estados, lo que venía antes
            paso = (f"  ({etiqueta})" if golpe else f"  (tras: {etiqueta})") if etiqueta and etiqueta != titulo else ""
            p, d = pagina_nueva(f"{nombre} — {titulo}{paso}",
                                f"{b - a} fotogramas a 60 por segundo. Dibujos: {resumen}"[:260])
            for i, j in enumerate(parte):
                x = M + (i % COLS) * (CW + 10)
                y = M + 70 + (i // COLS) * (CH + 34)
                vecino = j < a or j >= b
                im = recorte(ruta, fs[j], lienzo)
                if vecino:
                    im = Image.blend(im, Image.new("RGB", im.size, FONDO), 0.45)
                p.paste(im, (x, y))
                l = fs[j]["luchadores"][0]
                t = l["t"] if l["golpe"] else l.get("lt", 0)
                txt = ("vecino · " if vecino else f"{j - a} · ") + (l.get("dibujo") or "")
                d.rectangle([x, y, x + CW - 1, y + CH - 1], outline=(200, 196, 190) if vecino else (60, 56, 66))
                d.text((x + 2, y + CH + 2), txt[:30], font=F_E, fill=GRIS if vecino else TINTA)

# Índice de dibujos con su descripción
usados = {}
for carpeta, _ in SECCIONES:
    ruta = os.path.join(BASE, carpeta, "meta.json")
    if not os.path.exists(ruta): continue
    for f in json.load(open(ruta, encoding="utf-8"))["fotogramas"]:
        n = f["luchadores"][0].get("dibujo")
        if n and n not in ("(arte antiguo)",): usados[n] = usados.get(n, 0) + 1
nombres = sorted(usados)
p, d = pagina_nueva("Todos los dibujos usados", f"{len(nombres)} dibujos distintos. Entre paréntesis, en cuántos fotogramas grabados aparece.")
indice.append(("Todos los dibujos usados", len(paginas) + 1))
y = M + 80
def envolver(txt, ancho, fnt):
    pal, lin, out = txt.split(), "", []
    for w in pal:
        if d.textlength(lin + " " + w, font=fnt) > ancho: out.append(lin); lin = w
        else: lin = (lin + " " + w).strip()
    if lin: out.append(lin)
    return out
for n in nombres:
    lineas = envolver(TEXTOS.get(n, ""), PW - 2 * M - 520, F_E) or [""]
    alto = 26 + 20 * (len(lineas) - 1)
    if y + alto > PH - M - 30:
        p, d = pagina_nueva("Todos los dibujos usados (sigue)")
        y = M + 80
    d.text((M, y), f"{n} ({usados[n]})", font=fuente("segoeuib.ttf", 18), fill=TINTA)
    for i, ln in enumerate(lineas): d.text((M + 520, y + 2 + i * 20), ln, font=F_E, fill=GRIS)
    y += alto + 8

# Portada
port = Image.new("RGB", (PW, PH), FONDO)
d = ImageDraw.Draw(port)
d.text((M, M), "Laia Kieff — todas sus animaciones", font=F_T, fill=TINTA)
d.text((M, M + 80), f"Brawl · para evaluar · {datetime.date.today().strftime('%d-%m-%Y')}", font=F_P, fill=ACENTO)
intro = [
    "Cada página es una animación grabada en el juego real (app/dist-brawl), fotograma a fotograma, a 60 por segundo.",
    "No falta ninguno: se ven todos los fotogramas que el juego dibuja mientras dura cada animación, numerados desde 0, con",
    "el nombre del dibujo que toca en cada uno. Los fotogramas más claros, al principio y al final, son los vecinos: de dónde",
    "llega y a dónde sale (regla de probar cada movimiento conectado con sus vecinos).",
    "Las animaciones con ciclo (andar, correr) y el reposo se muestran enteras; el reposo, un bucle completo de 360 fotogramas",
    "con su respiración y sus gestos. Al final, todos los dibujos con su descripción.",
    "",
    f"{total_anim} animaciones · {total_fotogramas} fotogramas · {len(nombres)} dibujos distintos · {len(paginas) + 1} páginas",
    "",
    "Cómo se grabó: node tools/brawl-grabar.mjs laia-<guion> (reposo, desplazamiento, kit, suelo, golpes, aire, aereos,",
    "reacciones y momentos). El rival es el maniquí de pruebas, que no pega salvo en las reacciones.",
]
for i, t in enumerate(intro): d.text((M, M + 160 + i * 38), t, font=F_P, fill=TINTA)
d.text((M, M + 160 + len(intro) * 38 + 30), "Contenido", font=F_H, fill=TINTA)
for i, (n, pg) in enumerate(indice):
    d.text((M + 20, M + 160 + len(intro) * 38 + 80 + i * 36), f"{n}", font=F_P, fill=TINTA)
    d.text((M + 900, M + 160 + len(intro) * 38 + 80 + i * 36), f"página {pg}", font=F_P, fill=GRIS)
port.save(SALIDA, "PDF", resolution=200, save_all=True, append_images=paginas)
if os.environ.get("PAGINAS"):
    os.makedirs(os.environ["PAGINAS"], exist_ok=True)
    for i, pg in enumerate([port] + paginas):
        pg.resize((PW // 2, PH // 2)).save(os.path.join(os.environ["PAGINAS"], f"p{i + 1:03d}.png"))
    with open(os.path.join(os.environ["PAGINAS"], "indice.txt"), "w", encoding="utf-8") as fi:
        for n, pg in indice: fi.write(str(pg) + " " + n + chr(10))
print(SALIDA, len(paginas) + 1, "páginas,", total_anim, "animaciones,", total_fotogramas, "fotogramas,", len(nombres), "dibujos")
