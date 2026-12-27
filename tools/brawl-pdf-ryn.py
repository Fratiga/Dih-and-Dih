"""Brawl: hoja de evaluación de Ryn en PDF, con todos los fotogramas de cada animación grabados en el juego (la
misma que la de Torvrena, tools/brawl-pdf-torvrena.py, con sus secciones).
Uso: python tools/brawl-pdf-ryn.py <carpeta> <salida.pdf>
La carpeta tiene una subcarpeta por guion de tools/brawl-grabar.mjs (ryn-reposo, ryn-desplazamiento,
ryn-golpes, ryn-suelo, ryn-kit, ryn-orden, ryn-aire, ryn-aereos, ryn-reacciones, ryn-momentos) y
textos.json con la descripción de cada dibujo (node tools/brawl-textos-ryn.ts > textos.json). Si además tiene
atlas-ryn.png y atlas-ryn.json (todas las poses: la página local del visor concepto-ryn.html?guardar=x guarda
x-atlas.png; la lista, node tools/brawl-textos-ryn.ts atlas), el PDF empieza con quién es Ryn (historia, aspecto y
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
    ("ryn-reposo", "Reposo (cambia el peso, se coloca un mechón, mira el filo)"), ("ryn-desplazamiento", "Desplazamiento"),
    ("ryn-orden", "La Orden imperiosa: ¡Fuera!, ¡Ven!, ¡Al suelo!, ¡Alto! y la potenciada"),
    ("ryn-golpes", "Golpes con la daga y el laúd: puñalada, tajo, Acorde, abajo, arriba y a la carrera"),
    ("ryn-suelo", "Golpes de suelo"), ("ryn-kit", "Especiales, agarres, el laúd y el Manto de majestad"),
    ("ryn-aire", "Salto y aire"), ("ryn-aereos", "Ataques aéreos"),
    ("ryn-aereos-contacto", "Caída rápida y aéreos que conectan"),
    ("ryn-reacciones", "Reacciones y estados"),
    ("ryn-momentos", "Entrada, victoria y derrota"),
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
    d.text((PW - M - 300, PH - M + 10), f"Ryn · página {len(paginas) + 2}", font=F_N, fill=GRIS)
    paginas.append(p)
    return p, d

# ---------- Quién es y sus habilidades (con las poses del atlas: atlas-ryn.png y .json en la carpeta) ----------
ATLAS_PNG, ATLAS_JSON = os.path.join(BASE, "atlas-ryn.png"), os.path.join(BASE, "atlas-ryn.json")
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
    p, d = pagina_nueva("Quién es Ryn", "Ryn Feycrown · eladrin · bardo del Colegio del Glamour · la más bajita del elenco (1,49 m)")
    indice.append(("Quién es Ryn", len(paginas) + 1))
    for k, n in enumerate(["Guardia", "1. Aplomo", "3. Orden", "4. Remate"]):
        p.paste(pose(n, 3), (M + (k % 2) * 320, M + 80 + (k // 2) * 345))
        d.text((M + (k % 2) * 320, M + 80 + (k // 2) * 345 + 308), n, font=F_E, fill=GRIS)
    QUIEN = [
        ("Su historia", "Hija de una familia adinerada de Fel que no la dejó salir de casa en más de cien años de vida. Conoció el mundo por los libros hasta que se escapó para vivirlo de primera mano, ganarse un nombre propio y decidir por sí misma. Su familia mandó a Coach a buscarla a Brurland. En el ataque al refugio, Coach se puso entre ella y el aliento del protodraco y murió por ella. Esa noche no pegó ojo."),
        ("Su aspecto", "Eladrin de 1,49 m: Torvrena le saca más de una cabeza. Algo anchita, sin sobrepeso, de piel morena cálida y ojos ámbar. El pelo, castaño oscuro y muy largo (le llega a los muslos), cae en ondas con mechas más claras. Tiene el flequillo ladeado, un mechón que le cae por la frente hasta la nariz y una mecha crema que baja por un lado de la cara. Las orejas son largas, con una fila de aritos en el borde. Lleva dos bolitas en la ceja, otra en el labio y una gargantilla verde con anilla. Viste un corpiño naranja de mangas abullonadas, una falda larga verde y mangas largas sueltas de color verde salvia. La daga va en la mano y el laúd a la espalda. Su estación matiza un poco los colores."),
        ("Su carácter", "La educaron para que la miraran, y se nota: espalda recta, barbilla alta y gestos amplios de bardo. No pelea con fuerza. Pelea con aplomo: cada orden es una pose, un dedo que señala y una palabra que obliga. Está segura de sí misma. En el reposo se coloca un mechón tras la oreja y mira el filo de la daga con aire aburrido. Después de cada orden remata con la mano en la cadera y media sonrisa, «obedece». Tampoco es ingenua: convenció a Darian con una excusa para sacarlo del dominio y remató a Tobi sin dudar. Cuando la aprietan frunce el ceño, como en el retrato de elegirla. No tiembla."),
        ("Cómo se mueve", "Ligera, casi de puntillas. Se recupera rápido, pero los golpes la mandan lejos. Es rápida y precisa con la daga y solo es lenta al dar una orden, que necesita su pausa teatral antes de soltar la palabra. Para cubrirse pone el laúd delante, como un escudo."),
        ("Lo que nunca se para", "La melena son ocho mechones sueltos que se mecen cada uno a su ritmo y van con retraso al correr, girar o caer. La falda larga ondula y se queda atrás con la inercia. Respira en el reposo. Con el Manto de majestad, las chispas del Glamour la rodean mientras dura."),
        ("Sus números", "Ficha: bardo de nivel 7; Carisma 20, Inteligencia 16, Constitución 16, Destreza 15, Sabiduría 12 y Fuerza 10; 49 PV y CA 13. En el juego es la más bajita y una de las más ligeras: sale despedida lejos, anda y corre rápido, salta bien y tiene la guardia floja."),
    ]
    x0, y = M + 680, M + 80
    for t, txt in QUIEN:
        d.text((x0, y), t, font=F_B, fill=ACENTO); y += 34
        for ln in envolver_d(d, txt, PW - M - x0, F_TX): d.text((x0, y), ln, font=F_TX, fill=TINTA); y += 29
        y += 14

    # Habilidades: (nombre, botones, por qué la tiene, qué hace en la partida, con qué y cómo la hace, poses)
    HAB = [
        ("Inspiración bárdica", "Pasiva · 5 rombos en el marcador",
         "Es el rasgo del bardo. Tiene cinco usos porque su Carisma es 20 (+5).",
         "La gastan las órdenes potenciadas. Se recupera acertando una orden normal y tocando el laúd un segundo entero sin que la interrumpan.",
         "Se ve en el marcador: cinco rombos dorados, los dos virotes y un punto del color de su estación. Al ganar una, le estallan chispas en el pecho.",
         ["Toca el laúd", "Toca el laúd B", "4. Remate", "Guardia"]),
        ("La daga", "Ligero y Medio (también abajo, arriba y a la carrera)",
         "Es competente con la daga y la lleva en el inventario. Con Fuerza 10, un arma pesada no le sirve: lo suyo es la rapidez (Destreza 15).",
         "Golpes rápidos y de poco alcance. Hace daño perforante, así que contra Hooey pega un 25 % menos.",
         "Con la daga en la mano de atrás. La puñalada es seca y casi de perfil, con la otra mano atrás de contrapeso. El tajo cruza la daga alta por delante del pecho y barre de revés, abriendo la falda. Agachada pincha al tobillo o hace la zancadilla con la pierna bajo la falda. A la carrera se lanza a fondo con la melena al viento.",
         ["Puñalada: arma", "Puñalada", "Tajo: arma", "Tajo"]),
        ("Acorde", "Fuerte, se puede cargar (también abajo, arriba y en el aire)",
         "El laúd de su inventario y la clase de bardo: su música es su magia.",
         "Una onda de sonido corta delante de ella, que empuja más de lo que daña. Agachada, la onda corre por el suelo a los dos lados. Hacia arriba es su antiaéreo, y en el aire va hacia abajo.",
         "Con el laúd. Echa la mano por encima del hombro y lo descuelga. Se echa atrás tomando aire, con la mano alzada sobre las cuerdas mientras carga. Rasguea de golpe inclinándose hacia delante y la onda sale en arcos con notas sueltas. Sostiene la última nota con la mano en alto y vuelve a colgárselo.",
         ["Acorde: descuelga", "Acorde: carga", "Acorde", "Acorde: sostiene"]),
        ("Orden imperiosa", "←→ + golpe · con Fuerte, potenciada · la animación de referencia",
         "Es su rasgo del Colegio del Glamour: el Manto de majestad le deja lanzar Orden imperiosa una y otra vez. Ella manda. En la crónica saca a Darian del dominio con palabras.",
         "Una palabra que alcanza a media distancia delante de ella. La dirección que mantengas al soltarla elige la orden (ver «Las cuatro órdenes»). La guardia la resiste. Acertar una normal da una Inspiración. La potenciada gasta una y es más fuerte. Nunca gasta medidor.",
         "Con la voz y el gesto, sin arma. Primero el aplomo: se echa la melena atrás. Luego el gesto: el pecho de frente y el índice en alto mientras toma aire. Al dar la orden se lanza con todo el cuerpo detrás y unos anillos de luz salen del dedo. En el remate se endereza con la mano en la cadera y media sonrisa. Sobre el rival aparece el símbolo de la orden. La potenciada lleva el dedo brillando, más anillos, más chispas y un aro doble.",
         ["1. Aplomo", "2. Gesto", "3. Orden", "4. Remate"]),
        ("Las cuatro órdenes", "La dirección que mantienes al soltar la palabra",
         "Son las cuatro órdenes clásicas del conjuro: acércate, huye, al suelo y detente.",
         "← «¡Ven!» lo trae casi hasta ella, lo justo para seguir con la daga. → «¡Fuera!» lo empuja lejos. ↓ «¡Al suelo!» lo tumba (si está en el aire, lo baja de golpe). Sin dirección, «¡Alto!» lo deja quieto 40 fotogramas (70 si es potenciada). Todas hacen 2 de daño.",
         "Cada una con su gesto. «¡Fuera!» señala con el dedo (la pose aprobada). «¡Ven!» se echa atrás con la palma alzada y lo llama con los dedos. «¡Al suelo!» se inclina y señala el suelo delante de él. «¡Alto!» se planta erguida con la palma de cara y el brazo recto.",
         ["3. Orden", "3. Orden: ¡Ven!", "3. Orden: ¡Al suelo!", "3. Orden: ¡Alto!"]),
        ("Burla cruel", "↓↘→ + golpe (también en el aire)",
         "El truco Burla cruel del bardo: un insulto con magia que hace daño psíquico y le quita puntería al que lo oye.",
         "Un insulto que vuela corto y hace poco daño. Durante 5 segundos, el siguiente golpe del burlado contra ella hace un 60 % del daño y empuja un 60 %.",
         "Con la boca y la mano. Echada atrás, se lleva la mano junto a la boca con media sonrisa. Se inclina hacia él y se lo suelta, y sale volando un bocadillo con garabatos. Después se endereza con una risita. Al burlado le queda encima una nubecilla oscura con un garabato.",
         ["Burla cruel: toma aire", "Burla cruel", "Burla cruel: se ríe"]),
        ("Paso feérico", "↓↑ + golpe · su recuperación",
         "Es el teletransporte de los eladrin, que lleva además el efecto de su estación.",
         "Desaparece y aparece a 84 píxeles en la dirección que mantengas (arriba si no mantienes nada), con un instante de invulnerabilidad. Al llegar: en otoño encanta al rival más cercano, en invierno aparta a los rivales, en primavera trae consigo a un aliado y en verano estalla un poco de fuego. Si lo usa en el aire, termina indefensa.",
         "Sin arma. Gira sobre la punta del pie con los brazos recogidos y la falda en campana. Se deshace en hojas secas, copos, pétalos o chispas, según la estación. Reaparece entre ellas con los brazos abiertos y la falda flotando.",
         ["Paso feérico: gira", "Paso feérico: aparece", "Indefensa"]),
        ("La pequeña cabaña", "↓·↓ + golpe · una vez cada 10 segundos",
         "El conjuro La pequeña cabaña de Leomund: una cúpula de fuerza que nadie puede atravesar.",
         "Una cúpula de 2 segundos que para los golpes y los proyectiles y echa a quien intente entrar. Se rompe si ataca o si sale. Tocar el laúd dentro no la rompe, pero un agarre desde fuera sí la atrapa.",
         "Con un conjuro. Alza la mano con los dedos abiertos y murmura con los ojos cerrados. Después se arrodilla y apoya la palma en el suelo, y la cúpula brota a su alrededor con el color de su estación y un reflejo que la recorre. Antes de acabarse, parpadea.",
         ["La pequeña cabaña: conjura", "La pequeña cabaña"]),
        ("Ballesta", "←↙↓↘→ + golpe · dos virotes por vida",
         "Es competente con la ballesta y lleva dos virotes en el inventario.",
         "Un virote recto y rápido que empuja poco. Los dos virotes se reponen al reaparecer. Sin virotes, el gesto solo hace clic.",
         "Con una ballesta de mano. La saca de la cadera sin dejar de mirarlo. Apunta casi de perfil con el brazo estirado y un ojo entornado, y el disparo le sube la mano. Sin virotes, se oye el clic y mira la ballesta con fastidio.",
         ["Ballesta: la saca", "Ballesta: apunta", "Ballesta: dispara", "Ballesta: clic"]),
        ("Persona encantadora", "Ligero + Medio agarrando",
         "El conjuro Persona encantadora: el encantado la ve como una amiga.",
         "El agarrado queda encantado 4 segundos, y su siguiente golpe contra ella no sale. Con el Manto de majestad, el encantado obedece sus órdenes aunque se cubra.",
         "Con encanto. Se acerca de puntillas sin soltarle, le levanta la barbilla con un dedo y le susurra algo, y le salen corazones. Luego le aparta con un toque de la palma, como quien despide a un admirador. Mientras dura el encanto, al rival le giran corazoncitos sobre la cabeza.",
         ["Sujeta", "Persona encantadora: se acerca", "Persona encantadora", "Persona encantadora: le suelta"]),
        ("Lanzar abajo", "↓ agarrando",
         "Sale de la crónica: después de la pelea, se aseguró de que Tobi no volviera a levantarse clavándole la daga.",
         "Lo tira al suelo, lo deja tumbado y la daga le hace 8 de daño perforante. Sin sangre.",
         "Con la daga. Tira de él hacia abajo con todo su peso. Se arrodilla sobre él con la daga en alto y se la clava de un golpe seco.",
         ["Lanzar abajo: tira", "Lanzar abajo", "Lanzar abajo: clava"]),
        ("Los otros agarres", "Agarre y dirección",
         "Es pequeña y no tiene fuerza (Fuerza 10): no puede cargar con nadie, así que empuja y gira.",
         "Lanzar adelante, atrás y arriba, y un golpe con el pomo mientras sujeta.",
         "Le sujeta de la ropa de puntillas, porque es más bajita que casi todos. Le da con el pomo de la daga sin soltarle. Le empuja con las dos palmas y un gesto de desprecio, gira con él y lo suelta atrás, o se agacha debajo y lo lanza hacia arriba estirada.",
         ["Sujeta", "Agarrada: pomo", "Lanzar adelante", "Lanzar arriba"]),
        ("Tocar el laúd", "Burla",
         "Es la Actuación cautivadora del Colegio del Glamour, que exige actuar sin que la interrumpan.",
         "Si toca un segundo entero sin que la interrumpan, gana una Inspiración. Mientras toca está vendida.",
         "Con el laúd. Toca con los ojos cerrados, meciéndose de un lado a otro, y las notas suben. Al ganar la Inspiración le estallan chispas.",
         ["Toca el laúd", "Toca el laúd B"]),
        ("Ascendencia feérica", "Pasiva",
         "Es un rasgo de los eladrin: a los feéricos cuesta encantarlos.",
         "Los encantamientos de los demás le durarían la mitad. Todavía no hace nada, porque nadie del elenco encanta.",
         "No se ve.",
         ["Guardia"]),
        ("Manto de majestad", "Definitiva: ↓↘→ + Medio + Fuerte con la barra llena",
         "Es el Manto de majestad del Colegio del Glamour (órdenes una tras otra; los hechizados no se resisten), junto con el Manto de inspiración, que protege a sus aliados.",
         "Durante 8 segundos, cada orden sale más rápida, potenciada y sin gastar Inspiración, y quien está encantado por ella la obedece aunque se cubra. Al activarla, ella y sus aliados reciben un escudo que absorbe 10 de daño y andan y corren un 15 % más rápido.",
         "Con magia. Alza los dos brazos despacio, con la barbilla alta y los ojos cerrados. Después los abre de golpe y la luz estalla a su alrededor: resplandece, con el pelo flotando. Mientras dura, las chispas del Glamour la rodean, y una burbuja fina envuelve a cada aliado con escudo.",
         ["Manto de majestad: alza", "Manto de majestad", "4. Remate"]),
        ("Ataques aéreos", "En el aire, cada dirección con Medio (y Ligero o Fuerte a su ritmo)",
         "Es ágil (Destreza 15) y no tiene fuerza: en el aire usa la daga, la falda, el tacón y el laúd.",
         "Neutro alrededor, adelante en diagonal, atrás de taconazo, arriba al cielo y abajo con el acorde.",
         "Cada uno con su silueta. El neutro es una vuelta con la falda abierta del todo, como una peonza. Adelante clava la daga en diagonal, estirada entera. Atrás suelta un taconazo volcada hacia delante, con la falda abierta detrás. Arriba sube la daga por encima de la cabeza. Abajo rasguea el laúd bajo los pies.",
         ["Vuelta con la falda", "Puñalada aérea", "Taconazo", "Acorde hacia abajo"]),
        ("Moverse y cubrirse", "Siempre",
         "Los eladrin son ágiles, y su CA es baja (13).",
         "Rápida al andar y al correr y con buen salto. La guardia es floja.",
         "Anda con paso corto, casi de puntillas y con la barbilla alta, y la falda se mece. Corre inclinada, con la melena y la falda al viento. El doble salto es una pirueta con la falda en campana. Para cubrirse pone el laúd de canto delante del cuerpo, como un escudo.",
         ["Andar", "Correr", "Pirueta", "Se cubre"]),
        ("Entrada, victoria y derrota", "Momentos de la partida",
         "Es bardo y actúa para el público.",
         "Solo aspecto.",
         "Entra tocando unos acordes y hace una reverencia de corte, recogiéndose la falda. Al ganar pone la mano en la cadera y el índice al cielo, resplandeciente. Al perder se sienta en el suelo con los brazos cruzados y el ceño fruncido, mirando a otro lado.",
         ["Entrada: reverencia", "Victoria", "Derrota"]),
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
        if est == "quieto" and carpeta not in ("ryn-reposo", "ryn-momentos") and b - a < 300:
            if not any(fs[j]["luchadores"][0]["dibujo"] in ("Frenar",) for j in range(a, b)): continue
        if carpeta == "ryn-reposo" and est == "quieto" and a == 0: b = min(b, 360)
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
d.text((M, M), "Ryn — el personaje, sus habilidades y sus animaciones", font=F_T, fill=TINTA)
d.text((M, M + 80), f"Brawl · para evaluar · {datetime.date.today().strftime('%d-%m-%Y')}", font=F_P, fill=ACENTO)
intro = [
    "Primero, quién es Ryn (su historia, su aspecto y su carácter) y cada una de sus habilidades: por qué la tiene, qué hace",
    "en la partida y con qué y cómo la hace. Después, cada página es una animación grabada en el juego real (app/dist-brawl),",
    "fotograma a fotograma, a 60 por segundo. No falta ninguno: se ven todos los fotogramas que el juego dibuja mientras dura",
    "cada animación, numerados desde 0, con el nombre del dibujo que toca en cada uno. Los fotogramas más claros, al principio",
    "y al final, son los vecinos: de dónde llega y a dónde sale.",
    "Las animaciones con ciclo (andar, correr) y el reposo se muestran enteras; el reposo, un bucle completo de 360 fotogramas",
    "con su respiración y sus gestos. Al final, todos los dibujos con su descripción.",
    "",
    f"{total_anim} animaciones · {total_fotogramas} fotogramas · {len(nombres)} dibujos distintos · {len(paginas) + 1} páginas",
    "",
    "Cómo se grabó: node tools/brawl-grabar.mjs ryn-<guion> (reposo, desplazamiento, orden, golpes, suelo, kit, aire, aereos,",
    "reacciones y momentos), en otoño salvo donde el guion cambia la estación. El rival es el maniquí de pruebas, que no pega",
    "salvo en las reacciones. La Orden imperiosa es la secuencia de referencia ya aprobada; el insulto que vuela, la cúpula,",
    "el símbolo de la orden y los virotes se dibujan en el mundo, y pueden quedar fuera del recorte.",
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
