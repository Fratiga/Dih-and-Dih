/* Brawl: la lista de movimientos de cada personaje, como en los juegos de pelea (pedido del usuario, 25-dic-2026). Se
   ve en la pausa y desde la tarjeta de cada jugador en la selección (lista-movimientos-ui.ts).
   Las flechas son relativas a hacia dónde mira el luchador: → es hacia delante y ← hacia atrás. «Golpe» es Ligero o Medio.
   Cada personaje nuevo añade aquí su lista (LISTAS[id]) cuando su kit esté hecho; los que no la tengan ven solo la
   parte común. */

export interface FilaMov { nombre: string; entrada: string; texto: string }
export interface SeccionMov { titulo: string; filas: FilaMov[] }

/* Lo que vale para todos */
export const COMUNES: SeccionMov[] = [
  {
    titulo: "Moverse",
    filas: [
      { nombre: "Andar y correr", entrada: "← →  ·  doble toque o Correr", texto: "Correr se mantiene con el botón Correr o tocando dos veces la dirección." },
      { nombre: "Saltar", entrada: "Salto", texto: "Soltándolo enseguida, salto corto. En el aire queda otro salto, y uno en la pared por vuelo." },
      { nombre: "Caída rápida", entrada: "↓ en el aire", texto: "Cae de golpe." },
      { nombre: "Bajar de una plataforma", entrada: "↓ sobre ella", texto: "En las plataformas que se pueden atravesar." },
    ],
  },
  {
    titulo: "Golpes",
    filas: [
      { nombre: "Golpes de suelo", entrada: "Ligero · Medio · Fuerte", texto: "El Fuerte se carga manteniéndolo." },
      { nombre: "Golpes bajos", entrada: "↓ + golpe", texto: "Agachado." },
      { nombre: "Golpes hacia arriba", entrada: "↑ + golpe", texto: "↑ + Fuerte es el antiaéreo." },
      { nombre: "Golpe a la carrera", entrada: "Ligero corriendo", texto: "Cada personaje tiene el suyo." },
      { nombre: "Aéreos", entrada: "dirección + golpe en el aire", texto: "La dirección elige el golpe (neutro, adelante, atrás, arriba o abajo) y el botón, su fuerza." },
    ],
  },
  {
    titulo: "Defensa",
    filas: [
      { nombre: "Guardia", entrada: "Bloqueo", texto: "Se gasta con los golpes y se rompe. Justo en el primer instante del golpe, parada: el rival se queda paralizado." },
      { nombre: "Esquivar y rodar", entrada: "Bloqueo + ↓ o ← →", texto: "En el sitio o rodando. Seguidas, cada vez cuestan más." },
      { nombre: "Esquiva en el aire", entrada: "Bloqueo en el aire", texto: "Una por vuelo, en la dirección que se marque." },
    ],
  },
  {
    titulo: "Agarres",
    filas: [
      { nombre: "Agarrar", entrada: "Agarre", texto: "Gana a la guardia y pierde contra los golpes." },
      { nombre: "Lanzar", entrada: "dirección con el rival agarrado", texto: "Adelante, atrás, arriba o abajo." },
      { nombre: "Golpear al agarrado", entrada: "Ligero · Medio · Fuerte", texto: "Ligero lo deja cerca, Medio lo aleja y Fuerte remata con porcentaje alto." },
      { nombre: "Agarre especial", entrada: "Ligero + Medio", texto: "Lo que haga cada personaje." },
      { nombre: "Pasar por detrás o soltar", entrada: "Bloqueo · Agarre", texto: "Bloqueo pasa por detrás y lo deja de espaldas; Agarre otra vez lo suelta." },
    ],
  },
  {
    titulo: "Especiales y medidor",
    filas: [
      { nombre: "Especial", entrada: "movimiento de palanca + golpe", texto: "Cada personaje tiene sus movimientos (abajo, en su lista)." },
      { nombre: "Especial potenciado", entrada: "movimiento + Fuerte", texto: "Gasta un segmento de medidor." },
      { nombre: "Cancelar", entrada: "Ligero + Medio al acertar", texto: "Corta un golpe que dio o fue bloqueado. Un segmento." },
      { nombre: "Definitiva", entrada: "movimiento + Medio y Fuerte", texto: "Con el medidor lleno (tres segmentos)." },
      { nombre: "Burla", entrada: "Burla", texto: "Solo en el suelo y sin estar haciendo otra cosa." },
    ],
  },
];

export const LISTAS: Record<string, SeccionMov[]> = {
  torvrena: [
    {
      titulo: "Arpones y trampas",
      filas: [
        { nombre: "Arpones", entrada: "3", texto: "El que falla se queda en el escenario y se recoge. El enganchado no puede alejarse más que la cadena." },
        { nombre: "Trampas", entrada: "2", texto: "Si se la rompen, le vuelve al rato." },
      ],
    },
    {
      titulo: "Especiales",
      filas: [
        { nombre: "Arpón encadenado", entrada: "↓↘→ + golpe", texto: "Si engancha, repetirlo tira de la cadena y acerca al rival (al que está en el aire, lo baja). En el aire, en picado." },
        { nombre: "Estudiar a la presa", entrada: "↓↙← + golpe", texto: "Mira al rival un momento: su siguiente golpe le hace más daño y lo aturde más. También en el aire." },
        { nombre: "Escalada", entrada: "↓↘→↗ + golpe", texto: "Lanza un arpón hacia arriba o a una pared y tira de sí misma. Su recuperación." },
        { nombre: "Trampa de mandíbula", entrada: "↓·↓ + golpe", texto: "Deja una trampa en el suelo; quien la pisa queda atrapado. En el aire, la lanza." },
        { nombre: "Agarre especial", entrada: "Ligero + Medio agarrando", texto: "Le clava un arpón con cadena y lo aparta de un empujón." },
      ],
    },
    {
      titulo: "Siempre",
      filas: [
        { nombre: "Aguantar el impacto", entrada: "pasiva", texto: "Dos veces por vida, un golpe recibido mientras ataca no la interrumpe." },
        { nombre: "Rematar a la bestia", entrada: "pasiva", texto: "Más daño contra rivales de 100 % o más, y contra los atrapados, enganchados, tumbados o agarrados." },
        { nombre: "Burla", entrada: "Burla", texto: "No hace nada w solo se cruje el cuello" },
      ],
    },
    {
      titulo: "Definitiva",
      filas: [{ nombre: "Cacería", entrada: "movimiento + Medio y Fuerte", texto: "Los tres arpones en abanico, tira de todos los enganchados y remata con la hachuela." }],
    },
  ],

  cassius: [
    {
      titulo: "La ballesta y el coraje",
      filas: [
        { nombre: "Coraje", entrada: "la barra amarilla", texto: "Empieza llena y la gastan la postura, cargar, disparar y los golpes que recibe. Se recupera presumiendo, acertando, marcando o descansando lejos del rival. Con poco, apunta peor; a cero, se le cae la ballesta." },
        { nombre: "Cargador", entrada: "5 virotes", texto: "Se ven en el marcador. Sin virotes, la ballesta hace clic." },
      ],
    },
    {
      titulo: "Especiales",
      filas: [
        { nombre: "Desenfundar", entrada: "↓↙← + golpe", texto: "Saca la ballesta: postura de tiro (anda despacio y no se cubre). En el aire, disparo al vuelo." },
        { nombre: "Marca del cazador", entrada: "←→ + golpe", texto: "Lanza una marca en arco: los virotes le hacen más daño al marcado y la mira se asienta sola." },
        { nombre: "Resbalón", entrada: "Medio corriendo", texto: "Se tira en plancha con la bota por delante y barre a ras de suelo. Acaba sentado." },
        { nombre: "Tropezón", entrada: "Fuerte corriendo", texto: "Tropieza y cae encima del rival. Si falla, se queda tirado." },
        { nombre: "Golpe del céfiro", entrada: "←↙↓↘→ + golpe", texto: "Cruza al rival sin que le peguen; el siguiente virote pega más." },
        { nombre: "Zancada", entrada: "↓↙←↖ + golpe", texto: "Un salto enorme hacia atrás y arriba. Su recuperación." },
        { nombre: "Recargar", entrada: "↓·↓ + golpe", texto: "Fuera de la postura. Un virote cada medio segundo; cualquier acción la corta." },
      ],
    },
    {
      titulo: "En la postura de tiro",
      filas: [
        { nombre: "Recargar", entrada: "Ligero", texto: "Un virote cada medio segundo." },
        { nombre: "Disparo de frente", entrada: "Medio (mantener para cargar)", texto: "Tres niveles de carga; cargado del todo, el virote atraviesa." },
        { nombre: "Disparo alto", entrada: "Fuerte (mantener para cargar)", texto: "En diagonal hacia arriba, contra los que saltan." },
        { nombre: "¡Cúbreme!", entrada: "↓·↓ + golpe", texto: "Billy, Voss o Victor aparecen y se comen el siguiente golpe. Medio segmento." },
        { nombre: "Enfundar", entrada: "Bloqueo", texto: "Guarda la ballesta (y ya se puede cubrir)." },
      ],
    },
    {
      titulo: "Siempre",
      filas: [
        { nombre: "Agarre especial", entrada: "Ligero + Medio agarrando", texto: "A quemarropa: el único lanzamiento que hace daño de verdad. Gasta un virote." },
        { nombre: "Patada de tierra", entrada: "↓ + Medio", texto: "Ciega un momento al de delante." },
        { nombre: "Burla", entrada: "Burla", texto: "Presume y recupera coraje (un segundo quieto y vulnerable)." },
      ],
    },
    {
      titulo: "Definitiva",
      filas: [{ nombre: "Sin Perdón", entrada: "movimiento + Medio y Fuerte", texto: "Vacía el cargador sobre el rival marcado (o el más cercano). Necesita virotes." }],
    },
  ],

  hooey: [
    {
      titulo: "La furia",
      filas: [
        { nombre: "Barra de furia", entrada: "la barra roja", texto: "Se llena cuando le pegan." },
        { nombre: "Entrar en furia", entrada: "↓·↓ + golpe", texto: "Gratis con la barra llena; si no, un segmento de medidor. Ocho segundos: pega más, sale menos despedido y sale un efecto de Magia salvaje." },
        { nombre: "Magia salvaje", entrada: "al azar", texto: "Estallido necrótico que absorbe daño · teletransporte (↓·↓ otra vez) · espíritu que persigue · martillo arrojadizo (Medio) · espinas · luces que protegen · enredaderas que frenan · rayo de luz." },
      ],
    },
    {
      titulo: "Especiales",
      filas: [
        { nombre: "Tragar", entrada: "↓↘→ + golpe", texto: "Se traga al de delante, lo mastica y lo escupe: mantén ↑ o ← para escupirlo hacia arriba o hacia atrás. También se come los proyectiles." },
        { nombre: "Hechizo de mentira", entrada: "←↙↓↘→ + golpe", texto: "Gestos de mago, no pasa nada... y martillazo. Potenciado (con Fuerte), sale una Magia salvaje de verdad." },
        { nombre: "Estirarse", entrada: "↓↑ + golpe", texto: "Se estira hacia arriba como un chicle y lanza lo que toca. Su recuperación." },
        { nombre: "Pulso", entrada: "Fuerte corriendo", texto: "El brazo se le hincha el triple y suelta un puñetazo enorme." },
      ],
    },
    {
      titulo: "Siempre",
      filas: [
        { nombre: "Ataque temerario", entrada: "Fuerte (el martillazo)", texto: "No lo interrumpen los golpes flojos, pero mientras lo hace sale más despedido." },
        { nombre: "Cuerpo de slime", entrada: "pasiva", texto: "Los filos y las puntas le hacen un 25 % menos; el agua y el calor, un 25 % más. Al esquivar se hace charco." },
      ],
    },
    {
      titulo: "Definitiva",
      filas: [{ nombre: "Furia total", entrada: "movimiento + Medio y Fuerte", texto: "Salta y golpea el suelo: la onda alcanza a todos los de esa plataforma. Entra en furia doble y con la Magia salvaje reforzada." }],
    },
  ],

  eledar: [
    {
      titulo: "La tirada",
      filas: [
        { nombre: "La mano", entrada: "5 cartas en el marcador", texto: "Cada especial gasta la de arriba y su palo decide el efecto. La carta vuelve a los 4 segundos. Con la mano vacía, sale una carta en blanco." },
        { nombre: "Los palos", entrada: "el color de la carta", texto: "Bastos quema y trae al zorro · Copas frena (la figura clava) · Oros le baja a Eledar la mitad del daño que hace · Espadas empuja más (la figura atraviesa). Las figuras pegan más." },
        { nombre: "Zorro de los destinos", entrada: "con una carta de bastos", texto: "El zorro le acompaña: el siguiente golpe que reciba hace la mitad de daño." },
      ],
    },
    {
      titulo: "Especiales",
      filas: [
        { nombre: "Lanzar carta", entrada: "↓↘→ + Ligero", texto: "Lanza la carta de arriba, recta y rápida." },
        { nombre: "Rayo de escarcha", entrada: "↓↘→ + Medio", texto: "Un truco: no gasta carta. Un rayo de hielo recto que frena al rival." },
        { nombre: "Carta roja", entrada: "←↙↓↘→ + Ligero", texto: "La carta cae a media distancia y estalla un momento después. Con el zorro, Fuego fatuo: el zorro corre y estalla en llamas, más fuerte cuantos más bastos tenga en la mano." },
        { nombre: "Crear fogata", entrada: "←↙↓↘→ + Medio", texto: "Un truco: no gasta carta. Prende una hoguera en el suelo, delante, que quema a quien la pisa durante dos segundos." },
        { nombre: "Paso brumoso", entrada: "↓↑ + golpe", texto: "Desaparece en la niebla y reaparece más arriba. Su recuperación. Con una carta de espadas arriba, deja un trueno donde estaba." },
        { nombre: "Mulligan", entrada: "↓·↓ + golpe", texto: "Rehace la mano entera. Casi un segundo quieto." },
      ],
    },
    {
      titulo: "Siempre",
      filas: [
        { nombre: "Toque vampírico", entrada: "Ligero + Medio agarrando", texto: "Le hace daño y a Eledar le baja el porcentaje." },
        { nombre: "Afortunado", entrada: "Burla", texto: "Tres veces por vida: manda la carta de arriba al fondo de la mano." },
      ],
    },
    {
      titulo: "Definitiva",
      filas: [{ nombre: "La Estrella", entrada: "movimiento + Medio y Fuerte", texto: "Cae una estrella sobre cada rival. Después rehace la mano con cinco figuras." }],
    },
  ],
  darian: [
    {
      titulo: "Desgarro",
      filas: [
        { nombre: "Los dientes", entrada: "hasta 4 en el marcador", texto: "Le crece uno cada 4 segundos. Con dientes, los tajos hacen más daño." },
        { nombre: "Ataque múltiple", entrada: "Medio", texto: "Dos tajos seguidos." },
        { nombre: "Arrastre", entrada: "Medio corriendo", texto: "Arrastra la espada rayando el suelo y la saca de abajo arriba. Lanza hacia arriba." },
        { nombre: "Tajo del verdugo", entrada: "Fuerte corriendo", texto: "La alza sin dejar de correr y la descarga hasta el suelo. Si falla, queda vendido." },
      ],
    },
    {
      titulo: "Especiales",
      filas: [
        { nombre: "Diente arrojadizo", entrada: "↓↘→ + golpe", texto: "Arranca un diente y lo lanza. Sin dientes no sale." },
        { nombre: "Golpe Cauterizante", entrada: "←→ + golpe", texto: "Un tajo de fuego. El golpeado no se cura en 5 segundos. Tarda en volver a salir." },
        { nombre: "Zarpazo de carne", entrada: "↓↑ + golpe", texto: "El muñón se estira hacia arriba y se agarra a un borde. Su recuperación, corta." },
        { nombre: "«Sujétalo, yo lo abro»", entrada: "↓·↓ + golpe", texto: "Se planta. Si le pegan de cerca, sujeta al rival y lo abre de un tajo. Si no, se queda vendido." },
      ],
    },
    {
      titulo: "Siempre",
      filas: [
        { nombre: "Injerto del Dominio", entrada: "con 100 % o más", texto: "Se cura poco a poco, salvo justo después de recibir fuego." },
        { nombre: "Demasiado Terco", entrada: "una vez por vida", texto: "El primer golpe que lo sacaría no lo saca. Aguanta un momento sin poder rodar hacia atrás." },
        { nombre: "Duro", entrada: "siempre", texto: "Los golpes flojos lo empujan menos." },
        { nombre: "Afilar", entrada: "Burla", texto: "Le arranca un diente a la espada y lo tira." },
      ],
    },
    {
      titulo: "Definitiva",
      filas: [{ nombre: "Abrir el núcleo", entrada: "movimiento + Medio y Fuerte", texto: "Los tentáculos sujetan a los rivales cercanos y Desgarro los abre de un tajo." }],
    },
  ],

  laia: [
    {
      titulo: "Ataque furtivo",
      filas: [
        { nombre: "Ataque furtivo", entrada: "pasiva", texto: "Sus golpes hacen un 50 % más y aturden más si el rival está de espaldas, ocupado (atacando a otro o recuperándose de un golpe fallado), junto a un aliado de Laia, leído, o si Laia sale de su escondite." },
        { nombre: "Virotes", entrada: "4", texto: "Los gasta la ballesta de mano. Recupera uno cada 4 segundos." },
      ],
    },
    {
      titulo: "Especiales",
      filas: [
        { nombre: "Ballesta de mano", entrada: "↓↘→ + golpe", texto: "Saca la ballesta del abrigo y dispara un virote recto y rápido: poco daño, pero corta lo que esté haciendo el rival. Sin virotes no dispara. También en el aire." },
        { nombre: "Leer las intenciones", entrada: "↓↙← + golpe", texto: "Abre la guardia a propósito. Si le atacan, se aparta y aparece a su espalda con una puñalada furtiva. Si no, el rival queda leído 4 segundos." },
        { nombre: "Estocada al cielo", entrada: "↓↘→↗ + golpe", texto: "Desenvaina y sale volando en diagonal detrás del estoque. Su recuperación." },
        { nombre: "Esconderse", entrada: "↓·↓ + golpe", texto: "Se funde con el fondo 4 segundos (6 potenciado). El primer golpe al salir es furtivo; recibir un golpe o agarrar lo descubre." },
      ],
    },
    {
      titulo: "La daga y el estoque",
      filas: [
        { nombre: "La daga", entrada: "Ligero · Medio · aéreos", texto: "Cortos y rápidos, desde la daga escondida junto al muslo." },
        { nombre: "Estocada a fondo", entrada: "Fuerte", texto: "Desenvaina y se tira a fondo: cruza medio escenario." },
        { nombre: "Aéreos con el estoque", entrada: "Fuerte en el aire", texto: "Sacan el estoque: llegan más lejos hacia donde apunta la hoja." },
        { nombre: "Resbalón", entrada: "Ligero corriendo", texto: "Resbala muy bajo y corta a la altura de la cintura." },
        { nombre: "Zancadilla", entrada: "Medio corriendo", texto: "Se tira al suelo y barre el tobillo: el rival queda tumbado. Poco daño; si falla, se queda en el suelo." },
        { nombre: "Estocada en picado", entrada: "Fuerte corriendo", texto: "Salta corto desenvainando y al caer clava el estoque en diagonal hacia abajo, delante." },
      ],
    },
    {
      titulo: "Siempre",
      filas: [
        { nombre: "Forma ajena", entrada: "Ligero + Medio agarrando", texto: "Le toca la cara y toma su forma 8 segundos: sus golpes normales y aéreos pasan a ser los del rival. Sus ojos negros lo delatan. No funciona con los maniquíes." },
        { nombre: "Manos largas", entrada: "Ligero agarrando", texto: "En vez del golpe corto, le roba medio segmento de medidor." },
        { nombre: "Esquiva asombrosa", entrada: "pasiva", texto: "Una vez cada 8 segundos, el primer golpe que recibe le hace la mitad de daño y de retroceso." },
        { nombre: "Evasión", entrada: "pasiva", texto: "Las ondas y los estallidos le hacen la mitad." },
        { nombre: "Burla", entrada: "Burla", texto: "Imita la burla del rival más cercano con su aspecto. Si no puede, limpia la hoja sin mirarlo." },
      ],
    },
    {
      titulo: "Definitiva",
      filas: [{ nombre: "Por la espalda", entrada: "movimiento + Medio y Fuerte", texto: "Desaparece, aparece detrás del rival leído (o del más cercano) y lo acribilla a puñaladas furtivas. Remata con una estocada a fondo." }],
    },
  ],

  ryn: [
    {
      titulo: "Inspiración bárdica",
      filas: [
        { nombre: "Inspiración", entrada: "5 rombos en el marcador", texto: "La gastan las órdenes potenciadas. Se recupera acertando una orden normal y tocando el laúd un segundo entero." },
        { nombre: "Estación", entrada: "el punto de color del marcador", texto: "Una por partida (se elige en Más opciones). Decide el efecto del Paso feérico." },
      ],
    },
    {
      titulo: "Especiales",
      filas: [
        { nombre: "Orden imperiosa", entrada: "←→ + golpe", texto: "Una palabra a media distancia. La dirección que mantengas al soltarla elige: ← ¡Ven! (lo acerca), → ¡Fuera! (lo empuja), ↓ ¡Al suelo! (lo tumba) y sin dirección ¡Alto! (lo deja quieto). La guardia la resiste. Con Fuerte, potenciada: gasta una Inspiración." },
        { nombre: "Burla cruel", entrada: "↓↘→ + golpe", texto: "Un insulto que vuela corto. Su siguiente golpe contra Ryn hace menos daño y empuja menos." },
        { nombre: "Paso feérico", entrada: "↓↑ + golpe", texto: "Desaparece y aparece donde mantengas (arriba si no mantienes nada). Al llegar: otoño encanta, invierno aparta, primavera trae a un aliado y verano quema." },
        { nombre: "La pequeña cabaña", entrada: "↓·↓ + golpe", texto: "Una cúpula de dos segundos que para golpes y proyectiles. Si ataca o sale, se rompe. Una vez cada diez segundos." },
        { nombre: "Ballesta", entrada: "←↙↓↘→ + golpe", texto: "Un virote recto y rápido. Dos por vida." },
      ],
    },
    {
      titulo: "Siempre",
      filas: [
        { nombre: "Batazo", entrada: "Medio corriendo", texto: "Agarra el laúd por el mástil y pega de lado como con un bate." },
        { nombre: "Mazazo", entrada: "Fuerte corriendo", texto: "Levanta el laúd por encima de la cabeza y lo estampa contra el suelo; el acorde corre a ras del suelo." },
        { nombre: "Persona encantadora", entrada: "Ligero + Medio agarrando", texto: "Lo encanta cuatro segundos: su siguiente golpe contra Ryn no sale." },
        { nombre: "El laúd", entrada: "Burla", texto: "Toca un segundo entero sin que la interrumpan y gana una Inspiración." },
      ],
    },
    {
      titulo: "Definitiva",
      filas: [{ nombre: "Manto de majestad", entrada: "movimiento + Medio y Fuerte", texto: "Ocho segundos de órdenes rápidas, potenciadas y gratis; quien esté encantado por ella la obedece aunque se cubra. Da a ella y a sus aliados un escudo de 10 y algo más de velocidad." }],
    },
  ],
};
