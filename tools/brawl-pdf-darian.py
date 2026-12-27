"""Brawl: hoja de evaluación de Darian en PDF, con todos los fotogramas de cada animación grabados en el juego (la
misma que la de Torvrena, tools/brawl-pdf-torvrena.py, con sus secciones).
Uso: python tools/brawl-pdf-darian.py <carpeta> <salida.pdf>
La carpeta tiene una subcarpeta por guion de tools/brawl-grabar.mjs (darian-reposo, darian-desplazamiento,
darian-kit, darian-suelo, darian-golpes, darian-aire, darian-aereos, darian-reacciones, darian-momentos) y
textos.json con la descripción de cada dibujo (node tools/brawl-textos-darian.ts > textos.json). Si además tiene
atlas-darian.png y atlas-darian.json (todas las poses, de la página local del visor atlas-darian.html), el PDF empieza
con quién es Darian y sus habilidades, cada una con sus poses. Con PAGINAS=<carpeta> guarda además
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


SECCIONES = [
    ("darian-reposo", "Reposo (cambia el peso, mira a Desgarro, el muñón se mueve)"), ("darian-desplazamiento", "Desplazamiento"),
    ("darian-golpes", "Golpes con Desgarro: tajo corto, Ataque múltiple, el tajo, abajo, arriba y la embestida"),
    ("darian-suelo", "Golpes de suelo"), ("darian-kit", "Especiales, agarres con el muñón, la burla y Abrir el núcleo"),
    ("darian-aire", "Salto y aire"), ("darian-aereos", "Ataques aéreos"),
    ("darian-aereos-contacto", "Caída rápida y aéreos que conectan"),
    ("darian-reacciones", "Reacciones y estados"),
    ("darian-momentos", "Entrada, victoria y derrota"),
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
    d.text((PW - M - 300, PH - M + 10), f"Darian · página {len(paginas) + 2}", font=F_N, fill=GRIS)
    paginas.append(p)
    return p, d

# ---------- Quién es y sus habilidades (con las poses del atlas: atlas-darian.png y .json en la carpeta) ----------
ATLAS_PNG, ATLAS_JSON = os.path.join(BASE, "atlas-darian.png"), os.path.join(BASE, "atlas-darian.json")
F_B, F_TX = fuente("segoeuib.ttf", 24), fuente("segoeui.ttf", 22)
def envolver_d(d, txt, ancho, fnt):
    pal, lin, out = txt.split(), "", []
    for w in pal:
        if d.textlength((lin + " " + w).strip(), font=fnt) > ancho: out.append(lin); lin = w
        else: lin = (lin + " " + w).strip()
    if lin: out.append(lin)
    return out
if os.path.exists(ATLAS_PNG):
    ATL = Image.open(ATLAS_PNG).convert("RGBA")
    NOMS = json.load(open(ATLAS_JSON, encoding="utf-8"))
    def pose(nombre, esc=2):
        i = NOMS.index(nombre)
        c = ATL.crop(((i % 16) * 128 + 14, (i // 16) * 112 + 6, (i % 16) * 128 + 114, (i // 16) * 112 + 108))
        fondo = Image.new("RGBA", c.size, (38, 35, 53, 255)); fondo.alpha_composite(c)
        return fondo.convert("RGB").resize((c.width * esc, c.height * esc), Image.NEAREST)

    # Quién es
    p, d = pagina_nueva("Quién es Darian", "Darian Veyr, el Indigerible · humano · el más grande y el más pesado del elenco")
    indice.append(("Quién es Darian", len(paginas) + 1))
    for k, n in enumerate(["Guardia", "Mira a Desgarro", "El muñón se mueve", "Victoria"]):
        p.paste(pose(n, 3), (M + (k % 2) * 320, M + 80 + (k // 2) * 345))
        d.text((M + (k % 2) * 320, M + 80 + (k // 2) * 345 + 308), n, font=F_E, fill=GRIS)
    QUIEN = [
        ("Su historia", "Caballero de unos cincuenta años, el único superviviente de una expedición de treinta y dos soldados que se tragó el dominio de carne. Pasó doce años dentro. El dominio intentó asimilarlo tantas veces que ya no está del todo separado de él: uno de sus pulmones es de la criatura y una raíz nerviosa le atraviesa la columna. Sigue siendo humano por pura terquedad. En Brawl es el Darian de después de Harrow, con un solo brazo."),
        ("Su cuerpo", "Grande por estatura y por una cota de malla que le queda holgada, no por músculo: está mal alimentado y tiene los hombros huesudos. El brazo que le queda es carne viva, con el hueso al aire y las venas metidas en la empuñadura de Desgarro, un mandoble tallado de una costilla gigante que está vivo. Donde estaba el otro brazo le sale carne del dominio, un muñón que se estira en tentáculos. Nunca se le ve la cara: solo los ojos claros por la máscara."),
        ("Está algo chalado", "Doce años dentro lo dejaron desconfiado y raro. Al conocer al grupo creyó que eran otra imitación del dominio, y su ficha dice que lanza un cuchillo contra la sombra de quien le hable. Como no tiene cara, lo cuentan el cuerpo y la espada. En el reposo levanta a Desgarro y se queda mirándola, y el ojo de la hoja le devuelve la mirada. El muñón se retuerce solo y él lo mira de reojo sin moverse. De vez en cuando, sin avisar, se vuelve de golpe hacia su propia sombra con la espada lista y se queda mirándola. En la burla le arranca un diente a su propia espada, lo mira sin ninguna emoción y lo deja caer. Cuando gana no celebra: alza la espada y es ella la que mira a todas partes. Cuando pierde, el muñón sigue retorciéndose y Desgarro intenta levantarse sola."),
        ("Cómo se mueve", "El que más pesa. Arranca tarde, frena tarde y casi no retrocede. Desgarro manda: preparación larga, caída brutal y un seguimiento en el que la espada lo arrastra y él se endereza despacio. Anda encorvado y corre torpe, con la espada arrastrándose detrás. Cuelga de los bordes agarrado con el muñón."),
        ("Lo que nunca se para", "Desgarro late con un latido doble, como un corazón, y parpadea. Le crecen en el filo los dientes que tiene en la partida, hasta cuatro. Un bulto de carne sube por la vena del brazo y llega a la mano justo antes de cada latido. El muñón se retuerce sin parar y la capa y el pelo van con retraso. Por eso no se queda congelado en ningún golpe."),
        ("Sus números", "Ficha: FUE 20, CON 19, 126 PV y CA 18. En el juego: el más pesado del elenco, anda y corre despacio, el salto más bajo y la guardia más dura, junto a la de Hooey."),
    ]
    x0, y = M + 680, M + 80
    for t, txt in QUIEN:
        d.text((x0, y), t, font=F_B, fill=ACENTO); y += 34
        for ln in envolver_d(d, txt, PW - M - x0, F_TX): d.text((x0, y), ln, font=F_TX, fill=TINTA); y += 29
        y += 16

    # Habilidades
    HAB = [
        ("Desgarro y sus dientes", "Pasiva", "A Desgarro le crece un diente en el filo cada 4 segundos, hasta cuatro. Con dientes, cada tajo hace un 6 % más de daño por diente.", "Los dientes brotan en el filo uno a uno y se quedan mientras los tiene. La hoja late cada poco y el ojo parpadea.", ["Guardia", "Mira a Desgarro"]),
        ("Ataque múltiple", "Medio", "Dos tajos seguidos en un solo golpe: el primero levanta un poco al rival y el segundo es el que pega fuerte.", "Alza la espada, primer tajo de arriba abajo, la hoja da la vuelta por abajo y sube en el segundo con todo el cuerpo. Después deja caer la espada, cansado.", ["Medio: arma", "Medio: primer tajo", "Medio: vuelta", "Medio: segundo tajo"]),
        ("El tajo", "Fuerte, se puede cargar · la animación de referencia", "El golpe más fuerte de sus tajos normales. Cargado, hace más daño.", "Preparación alta y estrecha; carga ancha y baja, con el pecho hacia la cámara y la hoja palpitando; impacto en diagonal, del pie de atrás a la punta. La hoja muerde el suelo, lo arrastra y él se endereza despacio.", ["1. Preparación", "2. Carga", "3. Impacto", "4. Seguimiento"]),
        ("Diente arrojadizo", "↓↘→ + Ligero", "Gasta un diente de Desgarro y lo lanza como un cuchillo. Sin dientes no sale.", "Acerca la hoja al muñón, que agarra un diente y tira; la espada cierra el ojo de dolor. El muñón lo lanza de un latigazo y vuelve retorciéndose.", ["Diente: arranca", "Diente: tira", "Diente: lanza", "Diente: recoge"]),
        ("Golpe Cauterizante", "←→ + Ligero", "Tajo de fuego. Es daño de calor: contra Hooey hace un 25 % más. El golpeado no recupera porcentaje durante 5 segundos, y el golpe tarda 5,5 segundos en volver a salir.", "La hoja empieza a humear y se pone al rojo de la empuñadura a la punta, soltando brasas. Él se hunde apretando y descarga el tajo. La hoja se queda en el suelo humeando y se apaga.", ["Cauterizante: empieza a arder", "Cauterizante: se enciende", "Cauterizante: tajo", "Cauterizante: humea"]),
        ("Zarpazo de carne", "↓↑ + Ligero · su recuperación", "El muñón busca un borde cercano y tira de él hacia arriba. Si no hay borde, le da un impulso. Es corta, porque pesa mucho.", "Se encoge un instante; el muñón se estira largo hacia arriba y tira de él con la carne tensa.", ["Zarpazo: se encoge", "Zarpazo: se estira", "Zarpazo: tira"]),
        ("«Sujétalo, yo lo abro»", "↓·↓ + Ligero · contraataque", "Se planta en guardia. Si un rival le ataca de cerca mientras espera, el muñón lo atrapa y Desgarro lo abre de un tajo. Si nadie le ataca, se queda vendido.", "Se planta con la espada atrás y el muñón abierto delante, tanteando el aire. Al que pica, el muñón se le enrosca y Desgarro baja. Si nadie pica, baja los brazos y resopla.", ["Sujétalo: espera", "Sujétalo: acecha", "Sujétalo: lo sujeta", "Sujétalo: lo abre"]),
        ("«Sujétalo» en equipos", "Automático, tres veces por vida", "Cuando un compañero golpea a un rival pegado a Darian, Darian le da un tajo.", "Gira la cabeza hacia el que tiene pegado, alza la espada y le da el tajo mientras el compañero lo tiene ocupado.", ["Sujétalo (equipo): arma", "Sujétalo (equipo): tajo"]),
        ("Injerto del Dominio", "Pasiva", "Con 100 % o más, la carne del dominio le cierra las heridas: recupera un 1 % cada poco. No cura si le han dado con fuego hace poco ni mientras lo tiene marcado un Golpe Cauterizante.", "Mientras le cura, el pelo se le pone plateado.", ["Guardia (pelo plateado)"]),
        ("Demasiado Terco", "Pasiva, una vez por vida", "El primer golpe que lo mandaría fuera de la pantalla no lo mata: frena en seco y aguanta con armadura un segundo y medio. Mientras, no puede esquivar hacia atrás.", "Pelo plateado y un halo alrededor mientras dura la Barrera.", ["Guardia (pelo plateado)", "Se cubre"]),
        ("Duro", "Pasiva", "Los golpes flojos lo empujan menos.", "Encaja los golpes flojos con un respingo: la hoja da un bote y cabecea por su peso. Los fuertes le echan la cabeza atrás, el peso de la espada le arrastra un paso y se recompone encorvado.", ["Golpeado (flojo)", "Golpeado", "Golpeado: la espada pesa", "Golpeado: se recompone"]),
        ("Ataques aéreos con Medio", "En el aire, cada dirección con Medio", "Neutro alrededor, adelante en picado, atrás con el muñón, arriba en arco y abajo clavando.", "Cada uno con su silueta: el neutro es una bola que da una vuelta entera con la espada como una rueda; adelante, un picado casi tumbado; atrás, una V con el latigazo del muñón; arriba, estirado y vertical; abajo, las piernas abiertas sobre la espada clavada.", ["Aéreo neutro: la rueda", "Aéreo adelante: tajo", "Aéreo atrás: latigazo", "Aéreo arriba: hoja"]),
        ("Ataques aéreos con Ligero", "En el aire, cada dirección con Ligero", "Salen antes y pegan menos: para seguir un combo.", "Cortos y sin comprometer el cuerpo: un pomazo de frente, una estocada corta, un golpe corto del muñón hacia atrás, un pinchazo hacia arriba y un pisotón con las dos botas, con la espada apartada.", ["Aéreo neutro ligero: pomazo", "Aéreo adelante ligero: estocada", "Aéreo arriba ligero: pinchazo", "Aéreo abajo ligero: pisotón"]),
        ("Ataques aéreos con Fuerte", "En el aire, cada dirección con Fuerte", "Tardan más, pegan y lanzan más; el de abajo clava.", "Enormes y con una preparación que se ve venir: un barrido en estrella, el tajo del verdugo (arqueado del todo y luego doblado por la mitad), una media vuelta con Desgarro por detrás, un ovillo que se desenrosca hacia arriba y una caída en meteorito con las rodillas al pecho.", ["Aéreo neutro fuerte: barrido", "Aéreo adelante fuerte: tajo", "Aéreo atrás fuerte: tajo por detrás", "Aéreo abajo fuerte: meteorito"]),
        ("Agarres con el muñón", "Agarre", "Agarra con el muñón de carne. Los lanzamientos llevan el tajo de Desgarro.", "El muñón sale como un látigo, se abre en tentáculos y se enrosca. Lo tiene a un brazo de distancia con la espada lista.", ["Agarre: lanza el muñón", "Agarre: alcanza", "Sujeta", "Lanzar atrás"]),
        ("Burla: afilar a Desgarro", "Sin efecto", "Solo aspecto.", "Mira los dientes del filo y gira la hoja. El muñón tira de un diente, la espada se retuerce y cierra el ojo; lo arranca, lo mira sin ninguna emoción y lo deja caer. La mano de carne nunca suelta a Desgarro: por eso arranca el diente el muñón.", ["Burla: mira el filo", "Burla: tira fuerte", "Burla: mira el diente", "Burla: lo tira"]),
        ("Abrir el núcleo", "Definitiva: ↓↘→ + Medio + Fuerte con la barra llena", "Tentáculos de carne salen del suelo y sujetan a los rivales cercanos, y él descarga sobre ellos un tajo enorme.", "Alza a Desgarro, que palpita como un corazón. La hunde en el suelo hasta la empuñadura y salen los tentáculos. La arranca y la hoja se abre como unas fauces. Descarga el tajo y se queda doblado sobre la espada, resoplando.", ["Abrir el núcleo: alza", "Abrir el núcleo: hunde", "Abrir el núcleo: fauces", "Abrir el núcleo: tajo"]),
        ("Desplazamiento y bordes", "Siempre", "Lento al andar y al correr. El doble salto y los bordes son cosa del muñón.", "Anda encorvado con Desgarro baja por delante; corre echado hacia delante, arrastrándola. En el doble salto el muñón da un latigazo contra el aire. En los bordes cuelga y trepa agarrado con el muñón.", ["Andar", "Correr", "Doble salto", "Trepa"]),
    ]
    TH_W = 300; ALTO_B = 322; F_SYM = fuente("seguisym.ttf", 22)
    p, d = pagina_nueva("Sus habilidades y cómo se ven", "Qué hace cada una en la partida y cómo la cuenta la animación. Las poses son dibujos del juego.")
    indice.append(("Sus habilidades y cómo se ven", len(paginas) + 1))
    y = M + 70
    for titulo, tecla, juego, anim, poses_h in HAB:
        if y + ALTO_B > PH - M - 20:
            p, d = pagina_nueva("Sus habilidades y cómo se ven (sigue)")
            y = M + 70
        for k, n in enumerate(poses_h[:4]):
            p.paste(pose(n, 3), (M + k * (TH_W + 8), y))
        xt = M + 4 * (TH_W + 8) + 20
        d.text((xt, y), titulo, font=F_H, fill=TINTA)
        d.text((xt, y + 40), tecla, font=F_SYM, fill=ACENTO)
        yy = y + 76
        for etiqueta, txt in (("En la partida: ", juego), ("En la animación: ", anim)):
            lineas = envolver_d(d, etiqueta + txt, PW - M - xt, F_TX)
            for i, ln in enumerate(lineas):
                if i == 0:
                    d.text((xt, yy), etiqueta, font=F_B, fill=TINTA)
                    d.text((xt + d.textlength(etiqueta, font=F_B), yy), ln[len(etiqueta):], font=F_TX, fill=TINTA)
                else: d.text((xt, yy), ln, font=F_TX, fill=TINTA)
                yy += 28
            yy += 6
        y += max(ALTO_B, yy - y + 14)
        d.line([M, y - 8, PW - M, y - 8], fill=(220, 214, 206), width=1)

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
        if est == "quieto" and carpeta not in ("darian-reposo", "darian-momentos") and b - a < 300:
            if not any(fs[j]["luchadores"][0]["dibujo"] in ("Frenar",) for j in range(a, b)): continue
        if carpeta == "darian-reposo" and est == "quieto" and a == 0: b = min(b, 360)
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
d.text((M, M), "Darian — el personaje, sus habilidades y sus animaciones", font=F_T, fill=TINTA)
d.text((M, M + 80), f"Brawl · para evaluar · {datetime.date.today().strftime('%d-%m-%Y')}", font=F_P, fill=ACENTO)
intro = [
    "Primero, quién es Darian y cada una de sus habilidades: qué hace en la partida y cómo se ve en la animación.",
    "Después, cada página es una animación grabada en el juego real (app/dist-brawl), fotograma a fotograma, a 60 por segundo.",
    "No falta ninguno: se ven todos los fotogramas que el juego dibuja mientras dura cada animación, numerados desde 0, con",
    "el nombre del dibujo que toca en cada uno. Los fotogramas más claros, al principio y al final, son los vecinos: de dónde",
    "llega y a dónde sale (regla de probar cada movimiento conectado con sus vecinos).",
    "Las animaciones con ciclo (andar, correr) y el reposo se muestran enteras; el reposo, un bucle completo de 360 fotogramas",
    "con su respiración y sus gestos. Al final, todos los dibujos con su descripción.",
    "",
    f"{total_anim} animaciones · {total_fotogramas} fotogramas · {len(nombres)} dibujos distintos · {len(paginas) + 1} páginas",
    "",
    "Cómo se grabó: node tools/brawl-grabar.mjs darian-<guion> (reposo, desplazamiento, kit, suelo, golpes, aire, aereos,",
    "reacciones y momentos). El rival es el maniquí de pruebas, que no pega salvo en las reacciones. El tajo Fuerte es la",
    "secuencia de referencia ya aprobada; el diente que vuela, los tentáculos del suelo y el halo de la Barrera se dibujan en el",
    "mundo, fuera del recorte.",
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
