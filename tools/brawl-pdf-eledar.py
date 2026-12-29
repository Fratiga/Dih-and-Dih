"""Brawl: hoja de evaluación de Eledar en PDF, con todos los fotogramas de cada animación grabados en el juego (la
misma que la de Torvrena, tools/brawl-pdf-torvrena.py, con sus secciones).
Uso: python tools/brawl-pdf-eledar.py <carpeta> <salida.pdf>
La carpeta tiene una subcarpeta por guion de tools/brawl-grabar.mjs (eledar-reposo, eledar-desplazamiento,
eledar-kit, eledar-suelo, eledar-golpes, eledar-aire, eledar-aereos, eledar-reacciones, eledar-momentos) y
textos.json con la descripción de cada dibujo (node tools/brawl-textos-eledar.ts > textos.json). Si además tiene
atlas-eledar.png y atlas-eledar.json (todas las poses: la página local del visor concepto-eledar.html?guardar=x guarda
x-atlas.png; la lista, node tools/brawl-textos-eledar.ts atlas), el PDF empieza con quién es Eledar (historia, aspecto y
carácter) y sus habilidades: por qué las tiene, qué hacen en la partida y con qué y cómo las hace, con sus poses. Con PAGINAS=<carpeta> guarda además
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
    ("eledar-reposo", "Reposo (cambia el peso, baraja, mira la carta de arriba)"), ("eledar-desplazamiento", "Desplazamiento"),
    ("eledar-golpes", "Golpes con las cartas: corte, abanico, Golpe certero, abajo, arriba y al correr"),
    ("eledar-suelo", "Golpes de suelo"), ("eledar-kit", "Especiales, la tirada, agarres, Afortunado y La Estrella"),
    ("eledar-aire", "Salto y aire"), ("eledar-aereos", "Ataques aéreos"),
    ("eledar-aereos-contacto", "Caída rápida y aéreos que conectan"),
    ("eledar-reacciones", "Reacciones y estados"),
    ("eledar-momentos", "Entrada, victoria y derrota"),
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
    d.text((PW - M - 300, PH - M + 10), f"Eledar · página {len(paginas) + 2}", font=F_N, fill=GRIS)
    paginas.append(p)
    return p, d

# ---------- Quién es y sus habilidades (con las poses del atlas: atlas-eledar.png y .json en la carpeta) ----------
ATLAS_PNG, ATLAS_JSON = os.path.join(BASE, "atlas-eledar.png"), os.path.join(BASE, "atlas-eledar.json")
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
    p, d = pagina_nueva("Quién es Eledar", "Eledar · semielfo · Cartomante con Afinidad de Bastos · alto y delgado (1,82 m)")
    indice.append(("Quién es Eledar", len(paginas) + 1))
    for k, n in enumerate(["Guardia", "1b. Enseña la carta", "3. Lanza", "4. Remate"]):
        p.paste(pose(n, 3), (M + (k % 2) * 320, M + 80 + (k // 2) * 345))
        d.text((M + (k % 2) * 320, M + 80 + (k // 2) * 345 + 308), n, font=F_E, fill=GRIS)
    QUIEN = [
        ("Su historia", "Semielfo, hijo bastardo de un elfo y una humana. Sus padres lo vieron como una vergüenza y lo dejaron. Lo adoptó de niño una tarotista, que lo crió y le enseñó a leer las cartas. Al hacerse adulto se fue a buscar su destino y su lugar en el mundo, con lo único que tenía: lo que ella le enseñó. Le guía La Estrella. Este es el Eledar del Side B, el que sigue vivo. En el Side A murió en un callejón de Brurland, de un arponazo."),
        ("Su aspecto", "Alto y delgado, de piel pálida. Tiene el pelo castaño oscuro peinado hacia un lado, con un mechón que le cae por la frente, orejas de elfo largas y en punta, y ojos gris azulados. Sonríe ancho y se le ve un colmillo. Lleva la camisa blanca abierta, con un medallón de oro redondo colgado de una cadena corta. Encima, un abrigo largo azul con estrellas y lunas blancas, cuello alto y la capucha caída, forrado de gris lavanda. Cinturón de cuero con hebilla, una faja de rayas azules y blancas y guantes de cuero. Las cartas tienen el dorso azul con un marco blanco."),
        ("Su carácter", "Es un tarotista que trabaja para el público, y pelea como un mago de salón. Cada golpe termina con un pequeño gesto de lucimiento: un giro de muñeca, la carta entre dos dedos, un guiño. No sabe qué carta le va a salir y no le importa, porque sabe jugar la que le toca. En guardia lleva la boca seria. Cuando prepara un truco asoma una media sonrisa pícara y alza la ceja, frunce el ceño cuando aprieta y la sonrisa ancha con los dientes, o un guiño, la guarda para cuando se luce."),
        ("Cómo se mueve", "Ligero y elegante, sobre las puntas. Es rápido de manos y tranquilo de cuerpo. La anticipación está en la muñeca, que se arma hacia atrás, y el golpe sale de un latigazo del brazo. El mazo va siempre en la mano lejana, pegado al pecho. Con la cercana saca, lanza y corta con las cartas."),
        ("Lo que nunca se para", "Los faldones del abrigo van con retraso y se abren al girar. En el reposo respira, baraja como un crupier y mira de reojo la carta de arriba. En el marcador se ve su mano de cinco cartas, cada una con el color de su palo."),
        ("Sus números", "Ficha: Cartomante de nivel 7 con Afinidad de Bastos. Carisma 22, Destreza 16, Constitución 16, Sabiduría 14, Fuerza 12 e Inteligencia 10. 49 PV y CA 14. En el juego es medio-ligero: sale despedido algo más lejos que la media, anda y corre rápido y tiene una guardia normal."),
    ]
    x0, y = M + 680, M + 80
    for t, txt in QUIEN:
        d.text((x0, y), t, font=F_B, fill=ACENTO); y += 34
        for ln in envolver_d(d, txt, PW - M - x0, F_TX): d.text((x0, y), ln, font=F_TX, fill=TINTA); y += 29
        y += 14

    # Habilidades: (nombre, botones, por qué la tiene, qué hace en la partida, con qué y cómo la hace, poses)
    HAB = [
        ("La tirada", "Pasiva · 5 cartas en el marcador",
         "Es el corazón de su clase: el Cartomante roba cartas hasta formar su tirada y cada carta sirve para lanzar un conjuro. A nivel 7 la tirada es de cinco cartas.",
         "Tiene cinco cartas de los Arcanos Menores en la mano. Cada especial de cartas gasta la de arriba y la carta vuelve a la mano a los 4 segundos, por el fondo. Con la mano vacía sale una carta en blanco, que casi no hace nada. Las figuras (Sota, Caballo, Reina y Rey) pegan un 40 % más.",
         "Se ve en el marcador: cinco cartas azules con un punto del color de su palo, y las figuras con un filete dorado. También se ven el zorro, si está, y los puntos de suerte.",
         ["Baraja: corta", "Baraja: deja caer", "Mira la carta: la lee", "Mulligan: la mano nueva"]),
        ("Los cuatro palos", "El palo de la carta de arriba",
         "En su ficha, sus conjuros están ordenados por palo. Bastos son los de fuego (Bola de fuego, Manos ardientes). Copas, los de agua y hielo (Rayo de escarcha, Pico de hielo). Oros, los de vida y muerte (Toque vampírico, Transferencia de vida). Espadas, los de rayo y trueno (Thunderwave, Relámpago).",
         "El especial decide la forma y el palo decide el efecto. Bastos quema (1 % cada medio segundo, tres veces) y trae al zorro. Copas frena un segundo, y con figura lo deja clavado medio segundo. Oros le baja a Eledar la mitad del daño que hace. Espadas empuja más lejos, y con figura atraviesa a todos los que pilla. Bastos hace daño de calor y Copas de agua: contra Hooey pegan un 25 % más.",
         "La carta es siempre azul con marco blanco. El palo se ve en el símbolo del centro y en el color de la estela: Bastos naranja, Copas azul claro, Oros dorado y Espadas violeta.",
         ["1. Saca", "3. Lanza", "Carta roja", "Fuego fatuo"]),
        ("Las cartas entre los dedos", "Ligero y Medio",
         "Sus armas son las cartas. Con Fuerza 12 no pega fuerte, pero el filo de una carta corta.",
         "Golpes rápidos y cortantes (contra Hooey hacen un 25 % menos). El Ligero es un corte de revés con una carta. El Medio barre el aire con el mazo abierto en abanico.",
         "Con las cartas de la mano cercana. En el corte lleva la carta junto al hombro con la muñeca doblada y corta de un tajo, casi de perfil. En el abanico se gira hacia atrás con el mazo abierto contra el pecho, barre en arco y lo cierra de golpe con un chasquido, de cara al público.",
         ["Corte: arma", "Corte", "Abanico: arma", "Abanico"]),
        ("Golpe certero", "Fuerte, se puede cargar",
         "Es un truco de su ficha: el ataque se guía por un destello de intuición y hace daño radiante.",
         "Una estocada con la carta cargada de luz. Es su golpe más fuerte de pie y se carga manteniendo el botón.",
         "Saca una carta y la sostiene en alto con dos dedos mientras empieza a brillar. La echa atrás junto a la cabeza, enroscado, y se lanza a fondo con la carta por delante, de perfil y con la pierna de atrás estirada. Después se yergue y la hace girar entre los dedos.",
         ["Golpe certero: saca", "Golpe certero: carga", "Golpe certero", "Golpe certero: sigue"]),
        ("Lanzar carta", "↓↘→ + Ligero · la animación de referencia",
         "Es la Carta azul de las notas de su ficha: un ataque asegurado a 60 pies.",
         "Lanza la carta de arriba, recta y rápida, con el efecto de su palo. Hace 5 de daño (7 con figura).",
         "La saca del mazo de cara al público y la alza junto a la cara: enseña el anverso con su palo mientras un destello recorre la esquina, con la barbilla alta, la ceja alzada y media sonrisa. Luego la gira para esconderla y se enrosca con el pecho de frente y la muñeca armada. Suelta el brazo entero de un latigazo y la carta sale con la estela de su palo. Remata vuelto hacia el público, con la mano en alto, un guiño y la sonrisa ancha.",
         ["1b. Enseña la carta", "2. Arma", "3. Lanza", "4. Remate"]),
        ("Carta roja", "←↙↓↘→ + Ligero",
         "Es la Carta roja de las notas de su ficha: elige un punto a 18 metros y estalla en un radio de 9 pies con daño de fuerza.",
         "Lanza la carta en arco por lo bajo. Cae a media distancia, late un momento en el suelo y estalla en un círculo (9 de daño, más con figura). Solo una a la vez. Sirve para preparar el terreno.",
         "Echa la mano atrás y abajo con la carta, mirando el sitio donde va a caer. La suelta por lo bajo con un movimiento amplio. En el suelo la carta queda tumbada, latiendo en rojo cada vez más deprisa, y estalla.",
         ["Carta roja: arma", "Carta roja", "Carta roja: la mira caer"]),
        ("Zorro de los destinos y Fuego fatuo", "Al gastar Bastos · ←↙↓↘→ + Ligero con el zorro",
         "Vienen de su subclase, la Afinidad de Bastos: el zorro de los destinos aparece a nivel 1 y el Fuego fatuo a nivel 6.",
         "Al gastar una carta de Bastos aparece un zorro espectral a su lado, y solo puede haber uno. El siguiente golpe que reciba hace la mitad de daño y el zorro se va. Con el zorro, la media luna saca el Fuego fatuo en lugar de la Carta roja: el zorro corre hacia el rival y estalla en llamas. Hace 4 de daño más 2 por cada carta de Bastos que tenga en la mano, y no gasta carta.",
         "El zorro es naranja claro, con un halo y una llamita en la punta de la cola, y le sigue a los pies. Para el Fuego fatuo, Eledar chasquea los dedos y una chispa baja de sus dedos hasta el zorro, que se enciende. Luego señala al rival con el brazo estirado y el zorro sale corriendo envuelto en llamas.",
         ["Fuego fatuo: llama", "Fuego fatuo"]),
        ("Rayo de escarcha", "↓↘→ + Medio · un truco, no gasta carta",
         "Es un truco de su ficha, y uno de sus favoritos.",
         "Un rayo de hielo recto a la altura del pecho. Hace 4 de daño, frena al rival un segundo y no gasta carta, así que lo puede repetir. Es daño de agua: contra Hooey pega un 25 % más.",
         "Recoge la mano junto al pecho con dos dedos estirados y se le forma escarcha en las yemas. Luego estira el brazo de golpe, apunta y el rayo sale recto, celeste con el centro blanco, dejando cristales atrás.",
         ["Rayo de escarcha: arma", "Rayo de escarcha"]),
        ("Crear fogata", "←↙↓↘→ + Medio · un truco, no gasta carta",
         "Es un truco de su ficha, y otro de sus favoritos.",
         "Prende una hoguera en el suelo, delante de él, que dura dos segundos. Quema a quien la pisa: 3 de daño cada medio segundo, y el rival se queda ardiendo un momento. Solo en el suelo, y solo una a la vez.",
         "Alza la palma y en ella prende una llamita, que mira de reojo. Luego vuelca la mano hacia el suelo, inclinado, y la llama cae y prende. La hoguera es solo fuego, sin leña: tres lenguas que salen del suelo, ondulan y se afinan en punta, con chispas sueltas.",
         ["Crear fogata: arma", "Crear fogata"]),
        ("Paso brumoso", "↓↑ + golpe · su recuperación",
         "Es el conjuro Paso brumoso de su ficha. Con Espadas, el trueno sale de Paso del trueno.",
         "Desaparece en una niebla plateada y reaparece más arriba y adelante, con un instante de invulnerabilidad. Si la carta de arriba es de Espadas, la gasta y suena un trueno donde estaba, que golpea a quien hubiera allí (6 de daño). En el aire termina indefenso.",
         "Se envuelve en el abrigo y la niebla le rodea. Desaparece y solo queda la niebla. Reaparece más arriba con los brazos abiertos, saliendo de ella.",
         ["Paso brumoso: se envuelve", "Paso brumoso: reaparece", "Indefenso"]),
        ("Mulligan", "↓·↓ + golpe",
         "Es un rasgo de su clase a nivel 2: cambiar las cartas de la tirada que no le sirven por otras nuevas.",
         "Rehace la mano entera con cinco cartas nuevas, a cambio de quedarse quieto casi un segundo.",
         "Baraja en cascada: las cartas vuelan de una mano a la otra delante del pecho, primero hacia un lado y luego hacia el otro. Al final abre la mano nueva en abanico y la mira, satisfecho.",
         ["Mulligan", "Mulligan B", "Mulligan: la mano nueva"]),
        ("Toque vampírico", "Ligero + Medio agarrando",
         "Es el conjuro Toque vampírico de su ficha (la Sota de Oros).",
         "Le hace 8 de daño al agarrado y a Eledar le baja 4 puntos de porcentaje.",
         "Le toma la mano como si fuera a leérsela, inclinado hacia él. Luego la palma se ensombrece y le chupa la vida, con los ojos cerrados.",
         ["Sujeta", "Toque vampírico: lee", "Toque vampírico"]),
        ("Los otros agarres", "Agarre y dirección",
         "Con Fuerza 12 no levanta a nadie con facilidad, así que empuja, gira y usa las cartas.",
         "Lanzar adelante, atrás, arriba y abajo, y un corte con una carta mientras sujeta.",
         "Le sujeta por el cuello de la ropa con el mazo listo en la otra mano y le da un corte rápido con una carta sin soltarle. Le empuja de un golpe de palma, gira con él y le suelta atrás con el abrigo abierto, se agacha bajo él para lanzarlo hacia arriba o le estampa contra el suelo.",
         ["Agarre: falla", "Sujeta", "Agarrado: corte", "Lanzar adelante"]),
        ("Afortunado", "Burla · tres veces por vida",
         "Es el rasgo Afortunado de su ficha, con 3 puntos de suerte. También su carta de Triunfos, que mira las de arriba y elige.",
         "Manda la carta de arriba al fondo de la mano, para que suba la siguiente. Puede hacerlo tres veces por vida. Mientras tanto está un segundo quieto y vulnerable.",
         "Hace rodar la carta por encima de los nudillos sin mirarla, primero de plano y luego de canto. Al final la mete al fondo del mazo y guiña un ojo con la sonrisa ancha.",
         ["Afortunado", "Afortunado: la mira", "Afortunado: al fondo", "Afortunado: guiño"]),
        ("La Estrella", "Definitiva: ↓↘→ + Medio + Fuerte con la barra llena",
         "Le guía La Estrella. Sale también de la Gran cartomancia de su clase, que roba una carta de los Arcanos Mayores.",
         "Una estrella cae sobre cada rival, esté donde esté (14 de daño). Después rehace la mano con cinco figuras. Es invulnerable mientras saca el arcano.",
         "Saca un arcano mayor y lo alza por encima de la cabeza mientras empieza a brillar. Mira al cielo con la carta en alto y se hace de noche. Abre los brazos mientras cae la lluvia de estrellas, con la sonrisa de quien ya lo sabía, y abre la mano nueva en abanico.",
         ["La Estrella: saca el arcano", "La Estrella: la llama", "La Estrella", "Mulligan: la mano nueva"]),
        ("Golpes abajo y arriba", "↓ o ↑ con Ligero, Medio y Fuerte",
         "Las mismas cartas, a ras del suelo o por encima de la cabeza.",
         "Agachado corta a ras del suelo, barre con la pierna o clava una carta que hace brotar un abanico del suelo. Hacia arriba corta, pasa el abanico por encima de la cabeza o lanza las cartas en espiral, que es su antiaéreo.",
         "En la carta baja estira el brazo pegado al suelo. En el barrido se apoya en la mano del mazo y barre con la pierna estirada. En el abanico del suelo clava la carta y las cartas brotan a su alrededor. En la espiral se estira de puntillas y las cartas suben girando.",
         ["Carta baja", "Barrido", "Abanico del suelo", "Espiral de cartas"]),
        ("Ataques aéreos", "En el aire, cada dirección con Medio (y Ligero o Fuerte a su ritmo)",
         "Es ágil (Destreza 16) y pelea con las cartas también en el aire.",
         "Neutro alrededor, adelante en diagonal, atrás de coz, arriba con el abanico y abajo con una lluvia de cartas.",
         "Cada uno con su silueta. El neutro es una vuelta con las cartas desplegadas, como una rueda de feria. Adelante corta en diagonal, estirado entero. Atrás suelta las dos botas, volcado hacia delante y con el abrigo abierto. Arriba sube el abanico de golpe. Abajo suelta las cartas de un manotazo y caen en lluvia bajo sus pies.",
         ["Remolino", "Tajo aéreo", "Coz", "Lluvia de cartas"]),
        ("Moverse y cubrirse", "Siempre",
         "Es esbelto y ágil, y su CA es 14.",
         "Medio-ligero: rápido al andar y al correr y con buen salto. Las piernas van al ritmo de la zancada y los pies no patinan.",
         "Anda tranquilo y elegante, con las rodillas algo dobladas como si se deslizara, el mazo pegado al pecho, la mano suelta meciéndose y los faldones acompañando el paso. Corre inclinado, con los faldones al viento. El doble salto es una pirueta con el abrigo girando. Para cubrirse abre el mazo en abanico delante de la cara, como un escudo de cartas.",
         ["Andar", "Correr", "Pirueta", "Se cubre"]),
        ("Entrada, victoria y derrota", "Momentos de la partida",
         "Es un tarotista que actúa para el público.",
         "Solo aspecto.",
         "Entra repartiendo cartas al público con un barrido del brazo, que vuelven solas al mazo. Hace una reverencia de mago que baja, florea la mano en el aire y sube, y mira la carta de arriba antes de ponerse en guardia. Al ganar alza el abanico y sonríe, cambia el peso haciéndolo girar y termina con una pequeña reverencia. Al perder se queda sentado entre las cartas esparcidas, derrumbado, y suspira mirando una sin creérselo.",
         ["Entrada: reparte", "Entrada: floritura", "Victoria", "Derrota"]),
    ]
    TH_W = 300; ALTO_B = 322; F_SYM = fuente("seguisym.ttf", 22)
    p, d = pagina_nueva("Sus habilidades: por qué las tiene, qué hacen y cómo las hace", "De dónde sale cada una (su ficha, su raza, su clase, su historia), qué hace en la partida y con qué y cómo la hace. Las poses son dibujos del juego.")
    indice.append(("Sus habilidades", len(paginas) + 1))
    y = M + 70
    for titulo, tecla, porque, juego, anim, poses_h in HAB:
        xt = M + 4 * (TH_W + 8) + 20
        # alto que va a ocupar el texto, para no partir una habilidad entre dos páginas
        alto_txt = 76 + sum(28 * len(envolver_d(d, e + t, PW - M - xt, F_TX)) + 6 for e, t in (("Por qué la tiene: ", porque), ("En la partida: ", juego), ("Con qué y cómo: ", anim)))
        if y + max(ALTO_B, alto_txt + 14) > PH - M - 20:
            p, d = pagina_nueva("Sus habilidades (sigue)")
            y = M + 70
        for k, n in enumerate(poses_h[:4]):
            p.paste(pose(n, 3), (M + k * (TH_W + 8), y))
        d.text((xt, y), titulo, font=F_H, fill=TINTA)
        d.text((xt, y + 40), tecla, font=F_SYM, fill=ACENTO)
        yy = y + 76
        for etiqueta, txt in (("Por qué la tiene: ", porque), ("En la partida: ", juego), ("Con qué y cómo: ", anim)):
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
        if est == "quieto" and carpeta not in ("eledar-reposo", "eledar-momentos") and b - a < 300:
            if not any(fs[j]["luchadores"][0]["dibujo"] in ("Frenar",) for j in range(a, b)): continue
        if carpeta == "eledar-reposo" and est == "quieto" and a == 0: b = min(b, 360)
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
d.text((M, M), "Eledar — el personaje, sus habilidades y sus animaciones", font=F_T, fill=TINTA)
d.text((M, M + 80), f"Brawl · para evaluar · {datetime.date.today().strftime('%d-%m-%Y')}", font=F_P, fill=ACENTO)
intro = [
    "Primero, quién es Eledar (su historia, su aspecto y su carácter) y cada una de sus habilidades: por qué la tiene, qué hace",
    "en la partida y con qué y cómo la hace. Después, cada página es una animación grabada en el juego real (app/dist-brawl),",
    "fotograma a fotograma, a 60 por segundo. No falta ninguno: se ven todos los fotogramas que el juego dibuja mientras dura",
    "cada animación, numerados desde 0, con el nombre del dibujo que toca en cada uno. Los fotogramas más claros, al principio",
    "y al final, son los vecinos: de dónde llega y a dónde sale.",
    "Las animaciones con ciclo (andar, correr) y el reposo se muestran enteras; el reposo, un bucle completo de 360 fotogramas",
    "con su respiración y sus gestos. Al final, todos los dibujos con su descripción.",
    "",
    f"{total_anim} animaciones · {total_fotogramas} fotogramas · {len(nombres)} dibujos distintos · {len(paginas) + 1} páginas",
    "",
    "Cómo se grabó: node tools/brawl-grabar.mjs eledar-<guion> (reposo, desplazamiento, kit, suelo, golpes, aire, aereos,",
    "reacciones y momentos). El rival es el maniquí de pruebas, que no pega salvo en las reacciones. Lanzar carta es la",
    "secuencia de referencia ya aprobada; las cartas que vuelan, el zorro y la Carta roja se dibujan en el mundo, fuera del recorte.",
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
