window.STATS = [
  {
    id: "rook",
    imagen: "assets/enemigos/rook.png",
    personajeId: "rook",
    nombre: "Rook",
    rol: "Asesino / Ejecutor",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 8,
    pv: 145,
    ca: 19,
    velocidad: "40 pies",
    stats: { fue: 18, des: 22, con: 18, int: 13, sab: 17, car: 11 },
    equipo: ["Arpón con cadena", "Daga de degüello", "Cuchillo oculto", "Bombas de humo"],
    habilidades: [
      { nombre: "Depredador (Pasiva)", descripcion: "Mientras ningún enemigo esté adyacente a él, obtiene ventaja en todas las tiradas de ataque." },
      { nombre: "Cazador Solitario (Pasiva)", descripcion: "Mientras solo tenga un enemigo a 30 pies o menos: +2 CA, +10 pies de velocidad, +2d6 daño." },
      { nombre: "Arpón (Acción)", descripcion: "Alcance 60 pies. +10 al impacto. Daño: 2d8+5 perforante. El objetivo queda Enganchado." },
      { nombre: "Arrastre (Bonus)", descripcion: "Una criatura Enganchada es arrastrada hasta quedar adyacente. No requiere tirada." },
      { nombre: "Degüello (Acción)", descripcion: "Solo puede usarse sobre criaturas Enganchadas. +10 al impacto. Daño: 3d8+5 cortante. Si el objetivo está por debajo del 40% de su vida, debe superar una salvación de Constitución CD 18 o muere instantáneamente." },
      { nombre: "Paso entre Sombras (Bonus)", descripcion: "Se teletransporta hasta 30 pies entre zonas oscuras." },
      { nombre: "Bomba de Humo (Recarga 5-6)", descripcion: "Crea una nube de 20 pies. Obtiene Ocultamiento Total." },
      { nombre: "No Escapas (Reacción)", descripcion: "Cuando una criatura abandona su alcance puede realizar inmediatamente un ataque de Arpón." },
      { nombre: "Mirada del Verdugo (Rasgo único)", descripcion: "Al inicio de cada turno elige una criatura que pueda ver. Solo esa criatura puede realizar ataques de oportunidad contra él hasta el inicio de su siguiente turno." }
    ],
    estrategia: "Nunca pelea contra grupos."
  },
  {
    id: "bull",
    imagen: "assets/enemigos/bull.png",
    personajeId: "bull",
    nombre: "Bull",
    rol: "Tanque / Control",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 5,
    pv: 95,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 18, des: 12, con: 18, int: 9, sab: 14, car: 10 },
    equipo: ["Escopeta de perdigones"],
    habilidades: [
      { nombre: "Disparo de Perdigones (Acción)", descripcion: "Ataque en cono de 15 pies. Daño: 2d8 + Fuerza. Todas las criaturas golpeadas superan una salvación de Fuerza CD 15 o son empujadas 10 pies." },
      { nombre: "Culatazo (Acción)", descripcion: "Ataque cuerpo a cuerpo. Daño: 1d10 + Fuerza. Si impacta puede Derribar." },
      { nombre: "¡Quieto! (Reacción)", descripcion: "Cuando una criatura abandona su alcance, realiza un Disparo de Perdigones." },
      { nombre: "Aguantar Posición (Acción Bonus)", descripcion: "Hasta el inicio de su siguiente turno obtiene resistencia al daño contundente, cortante y perforante." }
    ],
    estrategia: "Bull nunca persigue, ocupa puertas, pasillos y puentes. Su trabajo consiste en impedir que alguien llegue hasta Baraja mientras Garra trae enemigos hacia él; Bull los recibe con la escopeta."
  },
  {
    id: "garra",
    imagen: "assets/enemigos/garra.png",
    personajeId: "garra",
    nombre: "Garra",
    rol: "Controlador / Cazador",
    tipo: "Humanoide",
    raza: "Semi Gigante",
    nivel: 5,
    ca: 16,
    pv: 80,
    stats: { fue: 20, des: 13, con: 17, int: 8, sab: 12, car: 8 },
    equipo: ["Arpón con cadena"],
    habilidades: [
      { nombre: "Arpón (Acción)", descripcion: "Rango 30 pies. Ataque: 1d10 + Fuerza. Si impacta el objetivo queda Enganchado (velocidad 0 mientras dure; puede liberarse con una salvación de Fuerza)." },
      { nombre: "Arrastrar (Bonus)", descripcion: "Si una criatura está Enganchada, puede moverla hasta 20 pies hacia él." },
      { nombre: "Lanzamiento Brutal (Acción)", descripcion: "Si una criatura está adyacente puede lanzarla con una prueba enfrentada de Atletismo. Si gana, la lanza hasta 20 pies. Daño: 2d6 contundente." },
      { nombre: "Cadena Viva (Pasiva)", descripcion: "Mientras una criatura permanezca Enganchada, tiene desventaja para escapar." }
    ],
    estrategia: "Nunca busca hacer daño, busca separar. Siempre intenta atraer al sanador o al mago; después Bull termina el trabajo."
  },
  {
    id: "baraja",
    imagen: "assets/enemigos/baraja.png",
    personajeId: "baraja",
    nombre: "Baraja",
    rol: "Control / Apoyo",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 4,
    pv: 55,
    ca: 14,
    stats: { fue: 8, des: 18, con: 12, int: 16, sab: 13, car: 17 },
    equipo: ["3 Cartas Carmesí", "3 Cartas Azules", "3 Cartas Doradas (se recuperan tras un descanso corto)"],
    habilidades: [
      { nombre: "Cartas Carmesí (Acción)", descripcion: "Selecciona un punto a 60 pies, radio 9 pies. Todas las criaturas en el área reciben 3d6 de daño de fuerza (mitad con salvación de Destreza)." },
      { nombre: "Cartas Azules (Acción)", descripcion: "Ataque a 60 pies. Daño: 1d6 + Destreza. Hasta el inicio de su siguiente turno, el siguiente ataque de un aliado contra ese objetivo inflige 2d6 de daño adicional." },
      { nombre: "Cartas Doradas (Acción)", descripcion: "A 60 pies, el objetivo hace una salvación de Destreza o queda Inmovilizado hasta el final de su siguiente turno; puede repetir la tirada al final de cada turno." },
      { nombre: "Truco Bajo la Manga (Pasiva)", descripcion: "Una vez por ronda puede robar una carta al azar, recuperando una ya utilizada." }
    ],
    estrategia: "Jamás entra en cuerpo a cuerpo. Siempre actúa el último. Prioridad: inmovilizar al sanador, marcar con Carta Carmesí al objetivo de Bull, y lanzar la Carmesí si tres o más enemigos están agrupados."
  },
  {
    id: "verdam",
    personajeId: "verdam",
    nombre: "Verdam",
    rol: "Cazador / Francotirador / Asesino",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 20,
    equipo: ["Arco de Caza"],
    pv: 180,
    ca: 19,
    velocidad: "35 pies",
    stats: { fue: 14, des: 24, con: 18, int: 14, sab: 20, car: 10 },
    habilidades: [
      { nombre: "Marca de la Presa (Acción Bonus)", descripcion: "Marca a una criatura visible a 120 pies. Mientras esté marcada, siempre sabe su ubicación en el mismo plano y obtiene +2 al ataque y +2d8 al daño contra ella. Solo una marca a la vez." },
      { nombre: "Disparo de Caza (Acción)", descripcion: "Ataque +11, alcance 150 pies. Daño: 2d10+7 perforante. Si el objetivo está por debajo de la mitad de sus PV, inflige 2d10 adicional (3d10 contra humanoides y no-muertos)." },
      { nombre: "Disparo Perforante (Acción)", descripcion: "Ataque +11, alcance 120 pies, atraviesa al objetivo. Daño: 4d10+7 perforante, ignora media y tres cuartos de cobertura. Contra humanoide o no-muerto reduce su velocidad 15 pies hasta el final de su siguiente turno." },
      { nombre: "Flecha de Ejecución (Acción)", descripcion: "Contra una criatura con menos de la mitad de sus PV. Daño: 6d10+7 perforante. Si queda con 30 PV o menos, salvación de Constitución CD 19 o cae a 0 PV." },
      { nombre: "Trampa de Cazador (Acción Bonus)", descripcion: "Coloca una trampa a 5 pies. La primera criatura que la pise hace una salvación de Destreza CD 19 o recibe 3d10 perforante y queda Restringida (puede repetir la salvación cada turno)." },
      { nombre: "Paso del Cazador (Reacción)", descripcion: "Cuando una criatura se acerca a 10 pies, se desplaza hasta 20 pies sin provocar ataques de oportunidad; si termina en cobertura, puede hacer una prueba de Sigilo inmediata." },
      { nombre: "Contraataque (Reacción)", descripcion: "Cuando una criatura falla un ataque contra él, realiza inmediatamente un Disparo de Caza contra ella." },
      { nombre: "Cazador de Humanoides (Pasiva)", descripcion: "Ventaja en ataques contra humanoides; una vez por turno, al impactar a un humanoide inflige 2d10 de daño adicional. Ventaja en Supervivencia para rastrearlos." },
      { nombre: "Cazador de No-Muertos (Pasiva)", descripcion: "Ventaja en ataques contra no-muertos; una vez por turno, al impactar a un no-muerto inflige 3d10 de daño radiante adicional, ignorando su resistencia a necrótico." },
      { nombre: "Aprovechar la Debilidad (Pasiva)", descripcion: "Ventaja en ataques contra criaturas con menos de la mitad de sus PV; al impactar a una de ellas, puede hacer un segundo ataque como Acción Bonus." },
      { nombre: "Cazador Paciente (Pasiva)", descripcion: "Si no se mueve durante su turno, obtiene +2 al ataque y +2d10 al daño de su próximo ataque; el beneficio termina si se mueve voluntariamente." }
    ],
    estrategia: "No entra en combate mientras el enemigo esté en buenas condiciones. Observa desde antes de la batalla y espera a que terminen de enfrentarse al dragón. Cuando los aventureros estén debilitados, dispara desde una posición elevada y cubierta: primero elimina a quienes puedan curar o devolver aliados a la batalla, después apunta a los que tengan menos PV. Nunca permanece en el mismo lugar después de disparar. Si alguien se acerca, usa Paso del Cazador y una Trampa de Cazador para recuperar distancia, y si lo persiguen, los conduce hacia un terreno que haya preparado previamente."
  },
  {
    id: "eklino",
    personajeId: "eklino-a",
    nombre: "Eklino",
    rol: "Defensor",
    tipo: "Humanoide",
    nivel: 3,
    pv: 42,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 16, des: 12, con: 16, int: 9, sab: 13, car: 11 },
    habilidades: [
      { nombre: "Ataque", descripcion: "+5 al impacto. Daño: 1d8+3 perforante." },
      { nombre: "Empujar (Bonus)", descripcion: "Una criatura hace una salvación de Fuerza CD 13 o retrocede 5 pies." },
      { nombre: "Defender Refugio (Pasiva)", descripcion: "Mientras permanezca a menos de 10 pies de un aldeano, obtiene +2 CA y los enemigos tienen desventaja para atacar a los civiles." },
      { nombre: "Aguantar (Una vez por combate)", descripcion: "Recupera 2d8+3 PV." }
    ],
    estrategia: "Jamás abandona la entrada. Su prioridad es salvar civiles."
  },
  {
    id: "adam-kovacs",
    personajeId: "adam-kovacs",
    nombre: "Adam Kovacs",
    rol: "Capitán de los caballeros de Brurland",
    tipo: "Humanoide",
    nivel: "Desconocido, muy fuerte por lo que se sabe de sus historias, incomparable a casi nadie en poder.",
    habilidades: [],
    estrategia: ""
  },
  {
    id: "aldeano-comun",
    nombre: "Aldeano Común",
    rol: "Civil",
    tipo: "Humanoide",
    nivel: 0,
    pv: 8,
    ca: 10,
    velocidad: "60 pies",
    stats: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    habilidades: [
      { nombre: "Improvisar Arma (Acción)", descripcion: "+2 al ataque. Daño: 1d4 contundente." },
      { nombre: "Pánico (Pasiva)", descripcion: "Cuando un enemigo termina su turno a 10 pies o menos, debe superar una salvación de Sabiduría CD 10 o usa toda su velocidad para huir." }
    ],
    estrategia: "No pelea. Solo intenta sobrevivir."
  },
  {
    id: "miliciano-brurland",
    nombre: "Miliciano de Brurland",
    rol: "Infantería",
    tipo: "Humanoide",
    pv: 28,
    ca: 17,
    velocidad: "30 pies",
    equipo: ["Espada larga", "Escudo", "Armadura de malla"],
    stats: { fue: 16, des: 11, con: 14, int: 10, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Espada Larga (Acción)", descripcion: "Ataque cuerpo a cuerpo. +5 al impacto. Daño: 1d8+3 cortante." },
      { nombre: "Empuje con Escudo (Acción Bonus)", descripcion: "Una criatura adyacente hace una salvación de Fuerza CD 13 o es empujada 5 pies." },
      { nombre: "Formación Cerrada (Pasiva)", descripcion: "Mientras esté adyacente a otro Miliciano obtiene +1 CA, hasta un máximo de +2." }
    ],
    estrategia: "Nunca combate solo. Siempre intenta formar una línea de escudos. No persigue enemigos aislados."
  },
  {
    id: "arquero-milicia",
    nombre: "Arquero de la Milicia",
    rol: "Apoyo",
    tipo: "Humanoide",
    pv: 20,
    ca: 14,
    stats: { fue: 10, des: 16, con: 12, int: 10, sab: 13, car: 10 },
    habilidades: [
      { nombre: "Arco Largo (Acción)", descripcion: "Alcance 150/600 pies. +5 al impacto. Daño: 1d8+3 perforante." },
      { nombre: "Disparo de Cobertura (Pasiva)", descripcion: "Una criatura golpeada reduce su velocidad en 10 pies hasta el final del siguiente turno." },
      { nombre: "Objetivo Marcado (Bonus)", descripcion: "Marca a un enemigo. El siguiente aliado que lo golpee inflige 1d4 de daño adicional." }
    ],
    estrategia: "Siempre permanece detrás de los escuderos. Prioriza enemigos rápidos."
  },
  {
    id: "sargento-milicia",
    nombre: "Sargento de la Milicia",
    rol: "Líder",
    tipo: "Humanoide",
    pv: 45,
    ca: 18,
    stats: { fue: 17, des: 12, con: 16, int: 12, sab: 14, car: 15 },
    equipo: ["Espada bastarda"],
    habilidades: [
      { nombre: "Espada Bastarda (Acción)", descripcion: "+6 al impacto. Daño: 1d10+4." },
      { nombre: "Orden (Bonus)", descripcion: "Un Miliciano puede moverse hasta la mitad de su velocidad sin provocar ataques de oportunidad." },
      { nombre: "Mantener la Formación (Reacción)", descripcion: "Cuando un aliado a 5 pies recibe daño, lo reduce en 1d8+2." },
      { nombre: "¡Adelante! (Recarga 5-6)", descripcion: "Todos los Milicianos cercanos pueden moverse 10 pies y realizar un ataque." }
    ],
    estrategia: "Nunca lidera desde delante. Mantiene unida la formación. Es el objetivo prioritario si los jugadores quieren romper la disciplina enemiga."
  },
  {
    id: "caballero-brurland",
    nombre: "Caballero de Brurland",
    rol: "Caballería Pesada",
    tipo: "Humanoide",
    pv: 75,
    ca: 19,
    stats: { fue: 19, des: 12, con: 18, int: 11, sab: 14, car: 15 },
    equipo: ["Espada de caballero"],
    habilidades: [
      { nombre: "Espada de Caballero (Acción)", descripcion: "+7 al impacto. Daño: 2d6+4." },
      { nombre: "Embestida (Acción)", descripcion: "Si se mueve al menos 20 pies en línea recta antes de atacar, añade 2d6 de daño; el objetivo hace una salvación de Fuerza CD 15 o cae Derribado." },
      { nombre: "Proteger al Rey (Reacción)", descripcion: "Intercepta un ataque dirigido contra un aliado a 10 pies." },
      { nombre: "Resolución Inquebrantable (Una vez por combate)", descripcion: "La primera vez que llegue a 0 PV, queda en 1 PV en su lugar." }
    ],
    estrategia: "Busca enfrentarse al personaje más fuerte. Jamás ataca enemigos indefensos. Si un aliado cae, intenta cubrir la retirada antes que perseguir."
  },
  {
    id: "kobold",
    nombre: "Kobold",
    rol: "Infantería Ligera",
    tipo: "Dracónico",
    nivel: 1,
    pv: 12,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 8, des: 15, con: 10, int: 9, sab: 8, car: 8 },
    equipo: ["Daga oxidada", "Honda"],
    habilidades: [
      { nombre: "Daga (Acción)", descripcion: "+4 al impacto. Daño: 1d4+2 perforante." },
      { nombre: "Honda (Acción)", descripcion: "Alcance 40 pies. +4 al impacto. Daño: 1d4 contundente." },
      { nombre: "Instinto de Manada (Pasiva)", descripcion: "Mientras un aliado kobold esté adyacente al objetivo, obtiene ventaja en el ataque." },
      { nombre: "Cobarde (Pasiva)", descripcion: "Cuando queda por debajo del 50% de vida, hace una salvación de Sabiduría CD 10 o intenta huir." }
    ],
    estrategia: "Nunca pelea solo. Busca rodear. Si mueren muchos compañeros, entra en pánico."
  },
  {
    id: "restos-de-ledros",
    imagen: "assets/enemigos/restos-de-ledros-barro.png",
    nombre: "Restos espectrales",
    rol: "Infantería",
    tipo: "No-muerto",
    nivel: 3,
    pv: 32,
    ca: 14,
    velocidad: "30 pies",
    stats: { fue: 16, des: 8, con: 16, int: 2, sab: 6, car: 1 },
    habilidades: [
      { nombre: "Cuerpo Improvisado (Rasgo)", descripcion: "Al aparecer tira 1d4 para determinar su cuerpo, que modifica ligeramente sus estadísticas: Barro (+10 PV, -2 CA, reduce la velocidad del objetivo 10 pies al golpear), Raíces (+10 pies de alcance, puede inmovilizar), Piedra (+2 CA, vulnerable al daño contundente), o Madera (+10 pies de movimiento, vulnerable al fuego)." },
      { nombre: "Golpe Deforme (Acción)", descripcion: "+5 al impacto. Daño: 2d6+3 contundente." },
      { nombre: "Aferrarse (Bonus)", descripcion: "El objetivo hace una salvación de Fuerza CD 13 o queda Restringido." },
      { nombre: "Alma Inestable (Pasiva)", descripcion: "Al morir explota: todas las criaturas a 5 pies reciben 1d6 de daño necrótico." }
    ],
    estrategia: "No tienen inteligencia. Simplemente avanzan. Si sujetan a alguien, los demás lo rodean."
  },
  {
    id: "alma-errante",
    imagen: "assets/enemigos/alma-errante.png",
    nombre: "Alma Errante",
    rol: "Espíritu",
    tipo: "No-muerto",
    nivel: 2,
    pv: 14,
    ca: 15,
    habilidades: [
      { nombre: "Toque Espectral (Acción)", descripcion: "+5 al impacto. Daño: 1d8 necrótico." },
      { nombre: "Atravesar (Pasiva)", descripcion: "Ignora terreno difícil y puede atravesar criaturas." },
      { nombre: "Lamento (Recarga 5-6)", descripcion: "Todas las criaturas a 20 pies hacen una salvación de Sabiduría CD 12 o quedan con desventaja en su siguiente ataque." }
    ],
    estrategia: "Pequeños espíritus que todavía no consiguen poseer materia. No son enemigos fuertes, son molestos."
  },
  {
    id: "colmillo-gris",
    nombre: "Colmillo Gris",
    rol: "Depredador",
    tipo: "Bestia",
    nivel: 3,
    pv: 52,
    ca: 15,
    velocidad: "50 pies",
    stats: { fue: 18, des: 15, con: 16, int: 3, sab: 14, car: 6 },
    habilidades: [
      { nombre: "Embestida (Acción)", descripcion: "Si se mueve al menos 30 pies antes de atacar: +6 al ataque. Daño: 2d10+4. El objetivo falla una salvación de Fuerza CD 14 o cae Derribado." },
      { nombre: "Colmillos (Acción)", descripcion: "+6 al ataque. Daño: 2d8+4. Si el objetivo está Derribado, añade 1d8 adicional." },
      { nombre: "Instinto Cazador (Pasiva)", descripcion: "Siempre ataca al enemigo con menos PV visibles." },
      { nombre: "Olfato (Pasiva)", descripcion: "Ventaja para detectar criaturas ocultas." },
      { nombre: "Huida Desesperada (Pasiva)", descripcion: "Cuando baja del 20% de vida intenta escapar; si lo logra, puede reaparecer más adelante con cicatrices." }
    ],
    estrategia: "No lucha hasta morir. Hace una gran embestida inicial, intenta derribar a una presa, la muerde un par de veces y, si el combate deja de favorecerle, huye."
  },
  {
    id: "guillotina",
    imagen: "assets/enemigos/guillotina.png",
    nombre: "Guillotina",
    rol: "Superdepredador",
    tipo: "Bestia",
    nivel: 7,
    pv: 180,
    ca: 17,
    velocidad: "60 pies",
    stats: { fue: 22, des: 18, con: 18, int: 4, sab: 18, car: 6 },
    habilidades: [
      { nombre: "Depredador Felino (Pasiva)", descripcion: "Conoce la dirección aproximada de cualquier felino en 1 milla; ventaja en ataques contra criaturas de tipo Felino." },
      { nombre: "Instinto Animal (Pasiva)", descripcion: "No provoca ataques de oportunidad al abandonar el alcance de criaturas inferiores a tamaño Grande." },
      { nombre: "Cazadora Incansable (Pasiva)", descripcion: "Mientras persiga a un objetivo felino, ignora terreno difícil, no puede ser asustada y su velocidad aumenta 10 pies." },
      { nombre: "Mordida Guillotina (Acción)", descripcion: "+9 al ataque. Daño: 3d10+6 perforante. Si el objetivo es un Felino añade 2d10 de daño." },
      { nombre: "Zarpazo (Acción)", descripcion: "+9 al ataque. Daño: 2d8+6 cortante. Si impacta puede empujar 10 pies." },
      { nombre: "Salto Depredador (Acción)", descripcion: "Se mueve hasta 40 pies sin provocar ataques de oportunidad y puede atacar de inmediato al terminar." },
      { nombre: "Desmembrar (Recarga 5-6)", descripcion: "+10 al ataque. Daño: 4d10+6 cortante. Si deja al objetivo por debajo del 25% de sus PV, este falla una salvación de Constitución CD 17 y pierde una extremidad." },
      { nombre: "Instinto de Caza (Pasiva)", descripcion: "Si logra sujetar a una criatura felina, su siguiente acción siempre es huir con ella; jamás permanece luchando innecesariamente." }
    ],
    estrategia: "Ignora a quien no represente una amenaza inmediata. Si alguien se interpone, lo aparta de un zarpazo. Si consigue atrapar a su presa felina, escapa de inmediato hacia el bosque."
  },
  {
    id: "dragarto",
    nombre: "Dragarto",
    rol: "Bestia de Choque",
    tipo: "Dracónico",
    nivel: 3,
    pv: 48,
    ca: 15,
    velocidad: "40 pies",
    stats: { fue: 18, des: 14, con: 16, int: 3, sab: 12, car: 5 },
    habilidades: [
      { nombre: "Mordisco (Acción)", descripcion: "+6 al ataque. Daño: 2d8+4 perforante." },
      { nombre: "Zarpazo (Acción)", descripcion: "+6 al ataque. Daño: 1d10+4 cortante." },
      { nombre: "Embestida (Acción)", descripcion: "Si se mueve al menos 20 pies en línea recta, inflige 2d6 de daño adicional; el objetivo falla una salvación de Fuerza CD 14 o cae Derribado." },
      { nombre: "Frenesí (Pasiva)", descripcion: "Cuando baja del 50% de vida obtiene ventaja en ataques cuerpo a cuerpo y sus ataques infligen +2 de daño." }
    ],
    estrategia: "Corre hacia el enemigo más cercano y rompe líneas defensivas. Persigue a los enemigos caídos."
  },
  {
    id: "protodraco",
    nombre: "Protodraco",
    rol: "Depredador Aéreo",
    tipo: "Dracónico",
    raza: "Dragón Grande",
    nivel: 6,
    pv: 145,
    ca: 18,
    velocidad: "40 pies, vuelo 80 pies",
    stats: { fue: 22, des: 16, con: 20, int: 6, sab: 14, car: 10 },
    notas: [
      "Salvaciones: Fue +9, Des +6, Con +8, Sab +5",
      "Habilidades: Percepción +5, Atletismo +9, Acrobacias +6",
      "Percepción pasiva: 15",
      "Resistencia al daño: el tipo asociado a su aliento",
      "Inmune a asustado"
    ],
    habilidades: [
      { nombre: "Instinto Depredador (Pasiva)", descripcion: "Ventaja en iniciativa y en Percepción relacionada con criaturas heridas; ventaja al atacar a quien tenga menos de la mitad de sus PV." },
      { nombre: "Alas Inmaduras (Pasiva)", descripcion: "Puede hacer movimientos bruscos en vuelo sin perder altura; ante un ataque de oportunidad en vuelo puede desplazarse hasta 15 pies antes de que se resuelva, sin provocar más ataques." },
      { nombre: "Sangre Dracónica (Pasiva)", descripcion: "Ventaja en salvaciones contra veneno, enfermedad y efectos que alteren su cuerpo." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza tres ataques: una Mordida y dos Garras." },
      { nombre: "Mordida (Acción)", descripcion: "+9 al ataque, alcance 10 pies. Daño: 2d10+6 perforante. El objetivo falla una salvación de Fuerza CD 17 o queda agarrado." },
      { nombre: "Garra (Acción)", descripcion: "+9 al ataque, alcance 10 pies. Daño: 2d6+6 cortante." },
      { nombre: "Cola (Acción)", descripcion: "+9 al ataque, alcance 15 pies. Daño: 2d8+6 contundente." },
      { nombre: "Aliento Dracónico (Recarga 5-6)", descripcion: "Cono de 30 pies. Salvación de Destreza CD 16: 6d8 de daño elemental (mitad si supera). Por debajo de la mitad de sus PV inflige 8d8 en su lugar." },
      { nombre: "Aleteo Violento (Acción Especial)", descripcion: "Todas las criaturas a 10 pies fallan una salvación de Fuerza CD 17 o reciben 2d8+6 de daño contundente y son desplazadas 10 pies; después puede volar hasta la mitad de su velocidad." },
      { nombre: "Embestida Aérea (Acción Especial)", descripcion: "Si vuela al menos 30 pies en línea recta y golpea con Mordida, inflige 3d8 de daño adicional y el objetivo falla una salvación de Fuerza CD 17 o cae Derribado." }
    ],
    estrategia: "No es inteligente como un dragón verdadero, ni protege tesoros: es un depredador territorial. Ataca desde el aire, separa a una presa del grupo, la derriba y la arrastra lejos; usa su aliento cuando puede alcanzar a varios objetivos. Por debajo de 30 PV intenta huir, salvo que esté protegiendo un nido."
  },
  {
    id: "guiverno",
    nombre: "Guiverno",
    rol: "Depredador Aéreo",
    tipo: "Dracónico",
    raza: "Dragón Grande",
    nivel: 9,
    pv: 210,
    ca: 20,
    velocidad: "50 pies, vuelo 140 pies",
    stats: { fue: 24, des: 22, con: 22, int: 5, sab: 16, car: 10 },
    notas: [
      "Salvaciones: Fue +12, Des +11, Con +11, Sab +6",
      "Habilidades: Acrobacias +11, Percepción +8, Supervivencia +8",
      "Percepción pasiva: 18",
      "Resistencia al daño: el tipo asociado a su aliento",
      "Inmune a asustado"
    ],
    habilidades: [
      { nombre: "Depredador del Cielo (Pasiva)", descripcion: "Ventaja en iniciativa; no provoca ataques de oportunidad al volar fuera de alcance." },
      { nombre: "Cazador Aéreo (Pasiva)", descripcion: "Si se desplaza al menos 30 pies en línea recta antes de golpear, ese ataque inflige 2d8 de daño adicional hasta el final del turno." },
      { nombre: "Sangre Dracónica (Pasiva)", descripcion: "Ventaja en salvaciones contra veneno, enfermedad y efectos que alteren su cuerpo." },
      { nombre: "Vuelo Instintivo (Pasiva)", descripcion: "Puede girar hasta 180 grados en vuelo sin perder velocidad ni altura." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza cuatro ataques: una Mordida, dos Garras y una Cola." },
      { nombre: "Mordida (Acción)", descripcion: "+12 al ataque, alcance 10 pies. Daño: 2d10+7 perforante." },
      { nombre: "Garra (Acción)", descripcion: "+12 al ataque, alcance 10 pies. Daño: 2d8+7 cortante." },
      { nombre: "Cola (Acción)", descripcion: "+12 al ataque, alcance 15 pies. Daño: 2d10+7 perforante. El objetivo falla una salvación de Constitución CD 19 o queda envenenado 1 minuto, recibiendo 2d8 de daño de veneno al inicio de cada turno (puede repetir la salvación cada turno)." },
      { nombre: "Aliento Dracónico (Recarga 5-6)", descripcion: "Línea de 60x5 pies. Salvación de Destreza CD 18: 8d10 de daño elemental (mitad si supera)." },
      { nombre: "Embestida del Cielo (Acción Especial)", descripcion: "Si vuela al menos 60 pies en línea recta y golpea con Mordida, inflige 4d8 de daño adicional y el objetivo falla una salvación de Fuerza CD 19 o cae Derribado." },
      { nombre: "Picado Mortal (Acción Especial)", descripcion: "Desciende hasta 80 pies hacia un objetivo; si termina a 5 pies, ataca con Garra y, si impacta, inflige 3d8 de daño adicional." },
      { nombre: "Giro Aéreo (Reacción)", descripcion: "Ante un ataque, se desplaza hasta 20 pies en cualquier dirección sin provocar ataques de oportunidad; si el ataque queda fuera de alcance, falla." }
    ],
    estrategia: "Rara vez lucha en tierra. Ataca desde grandes alturas, realiza picados y usa su velocidad para retirarse antes de que puedan responderle. No protege tesoros; su inteligencia es la de un depredador excepcionalmente astuto."
  },
  {
    id: "draco",
    nombre: "Draco",
    rol: "Depredador Terrestre",
    tipo: "Dracónico",
    raza: "Dragón Grande",
    nivel: 12,
    pv: 260,
    ca: 21,
    velocidad: "40 pies, excavar 20 pies",
    stats: { fue: 30, des: 14, con: 28, int: 6, sab: 16, car: 12 },
    notas: [
      "Salvaciones: Fue +15, Des +7, Con +14, Sab +8",
      "Habilidades: Atletismo +15, Percepción +8, Supervivencia +8",
      "Percepción pasiva: 18",
      "Resistencia al daño: el tipo asociado a su aliento",
      "Inmune a asustado"
    ],
    habilidades: [
      { nombre: "Fuerza Monstruosa (Pasiva)", descripcion: "Cuenta como criatura Enorme para empujar, arrastrar, levantar o transportar; ventaja para resistir ser empujado, derribado o agarrado." },
      { nombre: "Cuerpo Blindado (Pasiva)", descripcion: "Al recibir daño de un ataque cuerpo a cuerpo, puede reducirlo en 10 puntos." },
      { nombre: "Sangre Dracónica (Pasiva)", descripcion: "Ventaja en salvaciones contra veneno, enfermedad y efectos que alteren su cuerpo." },
      { nombre: "Embestida Brutal (Pasiva)", descripcion: "Si se mueve al menos 20 pies en línea recta y golpea con Mordida, inflige 3d10 de daño adicional y el objetivo falla una salvación de Fuerza CD 23 o cae Derribado." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza cuatro ataques: una Mordida, dos Garras y una Cola." },
      { nombre: "Mordida (Acción)", descripcion: "+15 al ataque, alcance 15 pies. Daño: 3d12+10 perforante." },
      { nombre: "Garra (Acción)", descripcion: "+15 al ataque, alcance 10 pies. Daño: 2d10+10 cortante." },
      { nombre: "Cola (Acción)", descripcion: "+15 al ataque, alcance 20 pies. Daño: 3d10+10 contundente. El objetivo falla una salvación de Fuerza CD 23 o cae Derribado." },
      { nombre: "Aliento Dracónico (Recarga 5-6)", descripcion: "Cono de 45 pies. Salvación de Constitución CD 21: 10d10 de daño elemental (mitad si supera)." },
      { nombre: "Pisotón (Acción Especial)", descripcion: "Todas las criaturas a 15 pies hacen una salvación de Destreza CD 23: si fallan reciben 3d10+10 de daño contundente y caen Derribadas; si superan, solo mitad de daño." },
      { nombre: "Mordida Aplastante (Acción Especial)", descripcion: "Ataque de Mordida contra una criatura Derribada; si impacta, inflige 4d12+10 de daño perforante en lugar del daño normal." },
      { nombre: "Resistencia Muscular (Reacción)", descripcion: "Al recibir daño de un ataque, lo reduce en 25 puntos; si el ataque era cuerpo a cuerpo, el atacante recibe 2d10 de daño contundente." }
    ],
    estrategia: "No necesita alas para dominar: se lanza directamente contra sus enemigos, usa su enorme fuerza para derribarlos y permanece sobre ellos hasta matarlos. A diferencia del guiverno, no depende de la velocidad."
  },
  {
    id: "dragonante",
    nombre: "Dragonante",
    rol: "Guerrero Dracónico",
    tipo: "Dracónico",
    raza: "Dragón Grande",
    nivel: 16,
    pv: 340,
    ca: 23,
    velocidad: "40 pies",
    stats: { fue: 28, des: 18, con: 28, int: 16, sab: 18, car: 20 },
    notas: [
      "Salvaciones: Fue +14, Des +9, Con +14, Int +8, Sab +9, Car +10",
      "Habilidades: Atletismo +14, Percepción +9, Intimidación +10, Supervivencia +9",
      "Percepción pasiva: 19",
      "Resistencia al daño: el tipo asociado a su aliento",
      "Inmune a asustado y encantado"
    ],
    habilidades: [
      { nombre: "Sangre Dracónica (Pasiva)", descripcion: "Ventaja en salvaciones contra veneno, enfermedad y efectos que alteren su cuerpo; resistencia al daño mágico elemental de su propia estirpe." },
      { nombre: "Disciplina Dracónica (Pasiva)", descripcion: "Suficiente inteligencia para tácticas coordinadas y usar herramientas; ventaja en iniciativa y no puede ser sorprendido mientras esté consciente." },
      { nombre: "Escamas Endurecidas (Pasiva)", descripcion: "Al recibir daño de un ataque, puede reducirlo en 10 puntos." },
      { nombre: "Ferocidad Dracónica (Pasiva)", descripcion: "Por debajo de la mitad de sus PV obtiene ventaja en todas sus tiradas de ataque y sus ataques infligen +5 de daño." },
      { nombre: "Corazón Elemental (Pasiva)", descripcion: "No necesita tirada de recarga para su aliento mientras esté por debajo de la mitad de sus PV." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza cuatro ataques: una Mordida, dos Garras y una Cola." },
      { nombre: "Mordida (Acción)", descripcion: "+14 al ataque, alcance 10 pies. Daño: 3d10+9 perforante + 2d8 elemental." },
      { nombre: "Garra (Acción)", descripcion: "+14 al ataque, alcance 10 pies. Daño: 2d8+9 cortante." },
      { nombre: "Cola (Acción)", descripcion: "+14 al ataque, alcance 15 pies. Daño: 3d10+9 contundente. El objetivo falla una salvación de Fuerza CD 22 o cae Derribado." },
      { nombre: "Aliento Dracónico (Recarga 5-6)", descripcion: "Cono de 60 pies. Salvación de Destreza CD 22: 12d10 de daño elemental (mitad si supera); por debajo de la mitad de sus PV inflige 16d10 en su lugar." },
      { nombre: "Embestida Dracónica (Acción Especial)", descripcion: "Se mueve hasta su velocidad en línea recta y ataca con Mordida; si impacta, inflige 4d10 de daño adicional y el objetivo falla una salvación de Fuerza CD 22 o cae Derribado." },
      { nombre: "Golpe de Escamas (Acción Especial)", descripcion: "Prueba enfrentada de Atletismo contra una criatura a 10 pies; si gana, ambas reciben 3d8 de daño contundente pero solo el objetivo cae Derribado." },
      { nombre: "Rugido de Guerra (Acción Especial)", descripcion: "Hasta tres aliados a 60 pies que lo escuchen pueden usar de inmediato su reacción para atacar." },
      { nombre: "Contraataque Dracónico (Reacción)", descripcion: "Cuando falla un ataque cuerpo a cuerpo contra él, realiza de inmediato un ataque de Garra." },
      { nombre: "Endurecer Escamas (Reacción)", descripcion: "Al recibir daño, lo reduce en 25 puntos; si venía de un ataque cuerpo a cuerpo, el atacante recibe 2d8 de daño elemental." },
      { nombre: "Acciones Legendarias (hasta 3 por ronda)", descripcion: "Movimiento (hasta la mitad de su velocidad sin provocar ataques de oportunidad), Garra, Cola, Rugido (2 acciones: salvación de Sabiduría CD 22 a 60 pies o queda asustado), Aliento (3 acciones: usa su Aliento Dracónico si está disponible)." },
      { nombre: "Segunda Fase — Ascensión Dracónica (Rasgo especial)", descripcion: "Al llegar a 0 PV no muere: recupera 150 PV, termina toda condición y entra en una fase mejorada (CA 25, +5 al daño, velocidad 50 pies, 4 acciones legendarias, regeneración 20 PV/turno). Núcleo Desatado acumula +1d8 elemental cada turno; el Aliento Primordial pasa a 18d10 en cono de 90 pies. Devastación (3 acciones legendarias) encadena Mordida y dos Garras con 2d8 elemental extra cada uno; Rugido del Heredero (4 acciones legendarias) somete a los enemigos a 90 pies a una salvación de Sabiduría CD 25 o sufren 6d10 de daño psíquico y quedan asustados 1 minuto." },
      { nombre: "Muerte", descripcion: "Al llegar de nuevo a 0 PV, su núcleo elemental colapsa definitivamente y su cuerpo queda inmóvil mientras las escamas se desprenden." }
    ],
    estrategia: "Lucha con disciplina y tácticas, no solo instinto: embiste, encadena Garra y Cola, y reserva su aliento para cuando pueda alcanzar a varios objetivos a la vez. Si cae, su Segunda Fase lo devuelve al combate todavía más agresivo."
  },
  {
    id: "dragon",
    nombre: "Dragón",
    rol: "Jefe Final",
    tipo: "Dracónico",
    raza: "Dragón Gargantuesco",
    nivel: 20,
    pv: 1500,
    ca: 32,
    velocidad: "60 pies, vuelo 120 pies, excavar 40 pies",
    stats: { fue: 40, des: 28, con: 40, int: 30, sab: 32, car: 36 },
    notas: [
      "Salvaciones: Fue +27, Des +21, Con +27, Int +22, Sab +23, Car +25",
      "Habilidades: Percepción +23, Perspicacia +23, Atletismo +27, Intimidación +25",
      "Percepción pasiva: 33",
      "Resistencia legendaria: 5/día",
      "Inmune a asustado, encantado, paralizado, petrificado, envenenado, aturdido",
      "Resistencia al daño contundente, cortante y perforante de ataques no mágicos",
      "Inmune al daño elemental de su propio aliento"
    ],
    habilidades: [
      { nombre: "Resistencia Legendaria (Pasiva, 5/día)", descripcion: "Si falla una salvación, puede elegir superarla en su lugar." },
      { nombre: "Regeneración Dracónica (Pasiva)", descripcion: "Recupera 30 PV al inicio de cada turno; si recibió daño de al menos tres criaturas distintas en la ronda anterior, recupera 20 PV adicionales." },
      { nombre: "Instinto del Depredador (Pasiva)", descripcion: "Ventaja en iniciativa y no puede ser sorprendido; ventaja para evitar ser derribado, agarrado o desplazado contra su voluntad." },
      { nombre: "Voluntad Inquebrantable (Pasiva)", descripcion: "La primera vez que quedaría incapacitado, paralizado, aturdido o impedido de actuar en el combate, puede ignorar el efecto." },
      { nombre: "Presencia Aterradora (Acción)", descripcion: "Cada criatura elegida a 120 pies falla una salvación de Sabiduría CD 30 o queda asustada 1 minuto; quien la supere es inmune 24 horas." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza cinco ataques: una Mordida, dos Garras y dos ataques de Cola o Garra." },
      { nombre: "Mordida (Acción)", descripcion: "+27 al ataque, alcance 20 pies. Daño: 4d12+15 perforante + 4d10 elemental. El objetivo falla una salvación de Fuerza CD 30 o queda agarrado." },
      { nombre: "Garra (Acción)", descripcion: "+27 al ataque, alcance 15 pies. Daño: 4d8+15 cortante." },
      { nombre: "Cola (Acción)", descripcion: "+27 al ataque, alcance 30 pies. Daño: 4d10+15 contundente. El objetivo falla una salvación de Fuerza CD 30 o es desplazado 30 pies y cae Derribado." },
      { nombre: "Aliento del Dragón (Recarga 4-6)", descripcion: "Cono de 150 pies. Salvación de Destreza CD 30: 30d10 de daño elemental (mitad si supera). Recibirlo dos veces en el combate causa Saturación Elemental, que anula la resistencia a este daño." },
      { nombre: "Acciones Legendarias (hasta 5 por ronda)", descripcion: "Movimiento, Garra, Cola, Rugido (2 acciones: salvación de Sabiduría CD 30 a 120 pies o quedan asustadas y sin reacciones), Golpe de Alas (3 acciones: salvación de Destreza CD 30 a 40 pies, 15d10+15 de daño contundente y Derribo con desplazamiento de 30 pies; después puede volar la mitad de su velocidad)." },
      { nombre: "Desviar (Reacción)", descripcion: "Cuando una criatura visible lo ataca, obtiene +10 CA contra ese ataque." },
      { nombre: "Resistencia (Reacción)", descripcion: "Al recibir daño, puede reducirlo en 50 puntos." },
      { nombre: "Contraataque (Reacción)", descripcion: "Cuando una criatura a 30 pies falla un ataque cuerpo a cuerpo contra él, realiza de inmediato un ataque de Cola contra ella." },
      { nombre: "Segunda Fase — El Dragón Desatado (Rasgo especial)", descripcion: "Al llegar a 0 PV no muere: recupera 500 PV, termina toda condición y recupera de inmediato su Aliento del Dragón. CA sube a 35, velocidad de vuelo a 150 pies, ataques con +1 dado de daño, 6 acciones legendarias por ronda y Regeneración Dracónica a 50 PV. Furia del Dragón acumula +2 al daño por turno (máx. +20). Aliento Desatado pasa a 40d10 en cono de 180 pies. Devastación (3 acciones legendarias) encadena Mordida, Garra y Cola ignorando resistencias. Rugido del Fin (5 acciones legendarias) somete a los enemigos a 180 pies a una salvación de Sabiduría CD 35 o sufren 10d12 de daño psíquico y quedan aturdidos hasta el final de su siguiente turno." },
      { nombre: "Muerte", descripcion: "Al llegar de nuevo a 0 PV, muere definitivamente: su cuerpo colosal cae al suelo provocando un terremoto. Todas las criaturas a 60 pies fallan una salvación de Destreza CD 30 o reciben 10d10 de daño contundente y caen Derribadas." }
    ],
    estrategia: "El jefe final de la campaña. Abre con Presencia Aterradora y castiga a quien se acerque con Multiataque; reserva el Aliento del Dragón para golpear a varios objetivos a la vez y usa sus acciones legendarias entre turnos para no dejar respiro. Su Segunda Fase lo hace notablemente más letal, así que el grupo debe estar preparado para una pelea en dos actos."
  },
  {
    id: "voss",
    nombre: "Voss",
    rol: "Velocidad / Destreza / Hostigamiento",
    tipo: "Humanoide",
    raza: "Humana",
    nivel: 4,
    pv: 34,
    ca: 16,
    velocidad: "40 pies",
    stats: { fue: 8, des: 20, con: 12, int: 11, sab: 14, car: 14 },
    equipo: ["Estoque"],
    notas: [
      "Iniciativa: +5",
      "Salvaciones: Des +7",
      "Habilidades: Acrobacias +7, Engaño +4, Percepción +4, Sigilo +7",
      "Percepción pasiva: 14"
    ],
    habilidades: [
      { nombre: "Estoque veloz (Acción)", descripcion: "Ataque cuerpo a cuerpo, alcance 5 pies. +7 al ataque. Daño: 1d8+5 perforante. Si recorrió al menos 15 pies antes de atacar, inflige 1d6 de daño adicional." },
      { nombre: "Paso evasivo (Acción Adicional)", descripcion: "Puede Correr, Destrabarse o Esconderse." },
      { nombre: "Corte al pasar (Pasiva)", descripcion: "Una vez por turno, después de golpear a una criatura, puede moverse hasta 10 pies sin provocar ataques de oportunidad de ese objetivo." },
      { nombre: "Finta sonriente (Recarga 5-6)", descripcion: "Elige una criatura a 15 pies que pueda verla. El objetivo realiza una salvación de Sabiduría CD 15. Si falla, Voss tiene ventaja en su siguiente ataque contra ella y el objetivo no puede realizar reacciones hasta el comienzo de su próximo turno." },
      { nombre: "Desvío (Reacción)", descripcion: "Cuando recibe un ataque cuerpo a cuerpo que pueda ver, aumenta su CA en 3 contra ese ataque. Debe decidirlo antes de saber si el ataque impacta." }
    ],
    estrategia: "Hostiga y se reposiciona: nunca se queda al alcance de un solo enemigo por mucho tiempo. Rodea a Billy, golpea al objetivo que marcó Victor y se retira antes de que puedan responderle."
  },
  {
    id: "billy",
    nombre: "Billy",
    rol: "Constitución / Fuerza / Tanque",
    tipo: "Humanoide",
    raza: "Hombre bestia (Cabra)",
    nivel: 5,
    pv: 58,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 20, des: 10, con: 20, int: 8, sab: 13, car: 9 },
    equipo: ["Hachón pesado"],
    notas: [
      "Iniciativa: +0",
      "Salvaciones: Fue +7, Con +7",
      "Habilidades: Atletismo +7, Intimidación +1, Percepción +3",
      "Percepción pasiva: 13"
    ],
    habilidades: [
      { nombre: "Hachón pesado (Acción)", descripcion: "Ataque cuerpo a cuerpo, alcance 5 pies. +8 al ataque. Daño: 1d12+5 cortante." },
      { nombre: "Cornada de embestida (Pasiva)", descripcion: "Si se mueve al menos 15 pies en línea recta antes de golpear con su hachón, el objetivo recibe 1d6 de daño perforante adicional y debe superar una salvación de Fuerza CD 16 o caer Derribado." },
      { nombre: "Golpe contra el suelo (Recarga 5-6)", descripcion: "Golpea el suelo. Todas las criaturas a su elección en un radio de 10 pies deben realizar una salvación de Destreza CD 16. Fallo: 2d6+3 de daño contundente y quedan Derribadas. Éxito: la mitad del daño y no caen." },
      { nombre: "Muro de carne (Pasiva, 1/ronda)", descripcion: "Los enemigos provocan un ataque de oportunidad de Billy incluso si se mueven usando la acción Destrabarse, siempre que intenten pasar junto a él para acercarse a uno de sus aliados." },
      { nombre: "Interponerse (Reacción)", descripcion: "Cuando un aliado a 5 pies recibe un ataque, Billy se convierte en el objetivo en su lugar." },
      { nombre: "Demasiado terco para caer (Rasgo único)", descripcion: "La primera vez que baja a 20 PV o menos, obtiene inmediatamente 10 PV temporales y no puede ser empujado ni derribado hasta el final de su siguiente turno." }
    ],
    estrategia: "Contiene al grupo: se coloca entre sus compañeros y el peligro, y derriba a cualquiera que intente atravesar su posición. Avanza primero y bloquea el acceso a Victor; si alguien alcanza a un aliado, usa Interponerse. Si el grupo se agrupa demasiado, es el momento de un Golpe contra el suelo."
  },
  {
    id: "victor",
    nombre: "Victor",
    rol: "Inteligencia / Carisma / Control",
    tipo: "Humanoide",
    raza: "Hombre bestia (Murciélago)",
    nivel: 4,
    pv: 31,
    ca: 14,
    velocidad: "30 pies",
    stats: { fue: 8, des: 16, con: 13, int: 20, sab: 12, car: 18 },
    equipo: [],
    notas: [
      "Iniciativa: +3",
      "Salvaciones: Int +7, Car +6",
      "Habilidades: Arcana +7, Engaño +6, Investigación +7, Persuasión +6"
    ],
    habilidades: [
      { nombre: "Aguja mental (Acción)", descripcion: "Ataque mágico a distancia, alcance 60 pies. +7 al ataque. Daño: 2d8+3 psíquico." },
      { nombre: "Exponer debilidad (Acción Adicional)", descripcion: "Marca a una criatura que pueda ver a 60 pies hasta el comienzo de su siguiente turno. La primera vez que un aliado de Victor golpee al objetivo marcado, el ataque inflige 1d6 de daño adicional." },
      { nombre: "Palabras paralizantes (Recarga 5-6)", descripcion: "Una criatura a 30 pies que pueda escucharlo realiza una salvación de Sabiduría CD 15. Si falla, recibe 2d6 de daño psíquico y queda Restringida por pensamientos intrusivos hasta el final de su siguiente turno. Puede repetir la salvación inmediatamente después de recibir daño, terminando el efecto si tiene éxito." },
      { nombre: "Orden humillante (1/combate)", descripcion: "Hasta dos criaturas a 30 pies deben superar una salvación de Sabiduría CD 15. Quien falle elige de inmediato: alejarse 15 pies de Victor sin provocar ataques de oportunidad, soltar un objeto que sostenga, o caer Derribada." },
      { nombre: "Ya lo había previsto (Reacción)", descripcion: "Cuando una criatura marcada por Exponer debilidad lo ataca, impone desventaja a esa tirada. Debe declarar la reacción antes de conocer el resultado." }
    ],
    estrategia: "Dirige el combate: marca al personaje más vulnerable o peligroso apenas empieza la pelea. Si el grupo intenta rodearlos, usa Orden humillante para romper su formación. Si alguien logra llegar hasta él, confía en que Billy use Interponerse antes de que eso pase."
  },
  {
    id: "torvrena",
    nombre: "Torvrena",
    rol: "Fuerza / Constitución / Captura",
    tipo: "Humanoide",
    raza: "Hombre bestia (Gato)",
    nivel: 7,
    pv: 78,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 20, des: 16, con: 22, int: 11, sab: 18, car: 9 },
    equipo: ["Hachuela de carnicero", "Tres arpones encadenados", "Dos trampas de mandíbula", "Cuerda reforzada de 50 pies", "Herramientas para recolectar partes de monstruos", "Una poción de curación común", "Ungüento contra quemaduras", "Abrigo y equipo de escalada"],
    notas: [
      "Iniciativa: +3",
      "Salvaciones: Fue +8, Con +9",
      "Habilidades: Atletismo +8, Investigación +3, Naturaleza +3, Percepción +7, Supervivencia +7",
      "Percepción pasiva: 17"
    ],
    habilidades: [
      { nombre: "Carne recompuesta (Pasiva)", descripcion: "La reconstrucción de Dexter la dejó mejor que antes. Al empezar su turno, si tiene la mitad de sus PV o menos y al menos 1, recupera 5. No funciona si recibió daño de fuego desde su último turno." },
      { nombre: "Costura central (1/descanso largo)", descripcion: "Cuando caería a 0 PV, la costura aguanta y queda a 1 PV." },
      { nombre: "Cada mitad por su lado (Acción Adicional, 1/descanso corto)", descripcion: "Dexter la cosió de arriba abajo y sus dos mitades aún pueden moverse por separado. Ataca a dos criaturas distintas, una con la hachuela y otra con un arpón. +8 al impacto. Daño: 1d10+5 cortante con la hachuela. El arpón inflige 1d8+5 perforante." },
      { nombre: "Hachuela de carnicero (Acción)", descripcion: "Dos ataques cuerpo a cuerpo, alcance 5 pies. +8 al ataque. Daño: 1d10+5 cortante. Contra una criatura Agarrada, Restringida o Derribada, inflige 1d6 de daño adicional." },
      { nombre: "Arpón encadenado (Acción)", descripcion: "Ataque a distancia, alcance 30/60 pies. +8 al ataque. Daño: 1d8+5 perforante. Una criatura Grande o menor golpeada queda enganchada: no puede alejarse a más de 30 pies de Torvrena, que puede arrastrarla 10 pies como acción adicional ganando una prueba enfrentada de Atletismo, y una criatura voladora debe superar una salvación de Fuerza CD 16 al empezar su turno o descender 20 pies. La criatura enganchada puede usar su acción para una prueba de Fuerza CD 16 y arrancarse el arpón. Torvrena solo lleva tres." },
      { nombre: "Trampa de mandíbula (Acción)", descripcion: "Instala una de sus dos trampas en un espacio a 5 pies. La primera criatura que entre debe superar una salvación de Destreza CD 16 o recibir 1d6+5 de daño perforante y quedar Restringida (puede detectarse con Percepción CD 13; liberarse con Fuerza CD 16)." },
      { nombre: "Estudiar a la presa (Acción Adicional)", descripcion: "Estudia a una criatura visible a 60 pies con una prueba de Supervivencia CD 10 + la mitad del nivel o VD de la criatura. Con éxito, el DM revela una resistencia/inmunidad, su ataque más peligroso, un rasgo de movimiento, una vulnerabilidad, o el estado aproximado de sus PV; además el próximo ataque de Torvrena contra ella tiene ventaja. Una vez por criatura por combate." },
      { nombre: "Aguantar el impacto (Reacción, 2/descanso corto)", descripcion: "Cuando recibe daño, reduce el daño en 1d10+7." },
      { nombre: "Presa contra el suelo (Acción Adicional)", descripcion: "Cuando golpea cuerpo a cuerpo a una criatura Grande o menor enganchada por su arpón, intenta Derribarla con una prueba enfrentada de Atletismo. Si gana, la criatura cae Derribada y no puede levantarse hasta liberarse del arpón o superar Fuerza CD 16 al empezar su turno." },
      { nombre: "Rematar a la bestia (1/turno)", descripcion: "Cuando golpea a una criatura a la mitad de sus PV máximos o menos, añade 1d4 al daño (1d6 si es bestia, monstruosidad o dragón)." },
      { nombre: "Instinto de supervivencia (Pasiva)", descripcion: "Ventaja en salvaciones contra Asustado y en pruebas para rastrear bestias, monstruosidades y dragones. No puede ser sorprendido por criaturas cuyo rastro haya estado siguiendo." }
    ],
    estrategia: "«Todo monstruo tiene una parte blanda. El problema es sobrevivir hasta encontrarla.» No intenta superar a las bestias en velocidad: las inmoviliza con arpón y trampas, soporta su furia con Aguantar el impacto y espera el momento para rematarlas. No reemplaza a un miembro del grupo — su aporte es retener al objetivo, revelar información con Estudiar a la presa y crear oportunidades de ataque. Solo se compromete a entrar en la guarida si se le garantiza quedarse con una parte valiosa del cadáver."
  },
  {
    id: "rojo-ultimo-apunte",
    personajeId: "rojo-ultimo-apunte",
    nombre: "Rojo",
    rol: "El Bocazas · Daño y liderazgo",
    tipo: "Humanoide",
    nivel: 4,
    pv: 42,
    ca: 15,
    velocidad: "30 pies",
    iniciativa: "+2",
    stats: { fue: 10, des: 14, con: 14, int: 16, sab: 10, car: 14 },
    notas: [
      "Encuentro difícil para seis personajes de nivel 4 (con los puntos de característica adicionales). Rasgos compartidos por Los Seis del Último Apunte: Competencia +2, CD de habilidades de conjuro 13, ataques mágicos +5.",
      "Cobardía organizada: mientras tenga a otro miembro consciente a 10 pies, +1 a la CA. Pierden el beneficio cuando quedan tres o menos con vida.",
      "Objetivo prioritario: siempre conocen la ubicación de Hooey mientras esté a 60 pies y no pueden ser engañados por ilusiones que imiten su aspecto. Intentan derribarlo, pero no rematarlo. Primero quieren abrirlo y recuperar lo que quede del maestro."
    ],
    habilidades: [
      { nombre: "Proyectil Carmesí (Ataque mágico)", descripcion: "A 60 pies: +5, daño 1d10 + 3 de fuego." },
      { nombre: "¡Todos contra ese idiota! (Recarga 5–6)", descripcion: "Elige una criatura a 60 pies. Hasta el comienzo del siguiente turno de Rojo, el primer ataque que cada uno de sus compañeros realice contra ella inflige 1d4 de daño adicional." },
      { nombre: "Salida espectacular (1/combate)", descripcion: "Rojo arroja una carga al suelo. Todas las criaturas a 10 pies hacen una salvación de Destreza CD 13. Fallo: 2d6 de fuego y son empujadas 10 pies. Éxito: mitad del daño y no son empujadas. Rojo puede desplazarse inmediatamente hasta 15 pies sin provocar ataques de oportunidad." }
    ],
    estrategia: "«¡Lo teníamos acorralado hasta que ustedes decidieron participar!» Señala a Hooey como objetivo prioritario y da órdenes evidentes que después finge que salieron según su plan."
  },
  {
    id: "verde-ultimo-apunte",
    personajeId: "verde-ultimo-apunte",
    nombre: "Verde",
    rol: "El Rastrero · Hostigador",
    tipo: "Humanoide",
    nivel: 4,
    pv: 34,
    ca: 16,
    velocidad: "35 pies",
    iniciativa: "+4",
    stats: { fue: 9, des: 18, con: 12, int: 14, sab: 13, car: 10 },
    notas: [
      "Rasgos compartidos por Los Seis del Último Apunte: Competencia +2, CD de habilidades de conjuro 13, ataques mágicos +5.",
      "Cobardía organizada: mientras tenga a otro miembro consciente a 10 pies, +1 a la CA. Pierden el beneficio cuando quedan tres o menos con vida.",
      "Objetivo prioritario: siempre conocen la ubicación de Hooey mientras esté a 60 pies y no pueden ser engañados por ilusiones que imiten su aspecto. Intentan derribarlo, pero no rematarlo. Primero quieren abrirlo y recuperar lo que quede del maestro."
    ],
    habilidades: [
      { nombre: "Cuchillada de Tiza (Ataque cuerpo a cuerpo)", descripcion: "+6, daño 1d6 + 4 cortante. Inflige 1d6 adicional si uno de sus aliados está a 5 pies del objetivo." },
      { nombre: "Paso por la Manga (Acción adicional)", descripcion: "Se teletransporta hasta 20 pies hacia un espacio junto a una criatura. Su siguiente ataque durante ese turno tiene ventaja." },
      { nombre: "Eso era importante, ¿no? (1/combate)", descripcion: "Una criatura a 5 pies hace una salvación de Destreza CD 14. Si falla, Verde le roba un foco, bolsa de componentes u objeto pequeño que lleve visible. La víctima no puede lanzar conjuros que requieran ese objeto hasta recuperarlo arrebatándoselo con una acción o derribando a Verde." }
    ],
    estrategia: "«¿Tu plan necesitaba esto? Qué mala suerte.» Se teletransporta detrás de los lanzadores de conjuros y roba sus focos apenas puede."
  },
  {
    id: "morado-ultimo-apunte",
    personajeId: "morado-ultimo-apunte",
    nombre: "Morado",
    rol: "El Aguafiestas · Control y contramagia",
    tipo: "Humanoide",
    nivel: 4,
    pv: 36,
    ca: 14,
    velocidad: "30 pies",
    iniciativa: "+2",
    stats: { fue: 8, des: 14, con: 14, int: 17, sab: 12, car: 13 },
    notas: [
      "Rasgos compartidos por Los Seis del Último Apunte: Competencia +2, CD de habilidades de conjuro 13, ataques mágicos +5.",
      "Cobardía organizada: mientras tenga a otro miembro consciente a 10 pies, +1 a la CA. Pierden el beneficio cuando quedan tres o menos con vida.",
      "Objetivo prioritario: siempre conocen la ubicación de Hooey mientras esté a 60 pies y no pueden ser engañados por ilusiones que imiten su aspecto. Intentan derribarlo, pero no rematarlo. Primero quieren abrirlo y recuperar lo que quede del maestro.",
      "Contramagia Callejera (Reacción, 3 usos compartidos entre Azul, Morado y Gris): cuando una criatura que puedan ver a 60 pies lance un conjuro, uno de ellos intenta arruinarlo con 1d20 + 5 contra 10 + nivel del conjuro. Éxito: el conjuro se pierde. Fracaso: el conjuro funciona y su lanzador obtiene ventaja en el siguiente ataque mágico que realice contra quien intentó contrarrestarlo."
    ],
    habilidades: [
      { nombre: "Cadena Violeta (Ataque mágico)", descripcion: "A 60 pies: +5, daño 1d8 + 3 psíquico y la velocidad del objetivo se reduce 10 pies hasta su siguiente turno." },
      { nombre: "Quédate ahí (Recarga 5–6)", descripcion: "Una criatura a 60 pies hace una salvación de Fuerza CD 13. Fallo: queda Restringida por cadenas mágicas, puede repetir la salvación al final de cada turno. Las cadenas también pueden destruirse: CA 13, 10 PV." },
      { nombre: "No, no, inténtalo otra vez (Reacción, 1/combate)", descripcion: "Después de que una criatura supere una salvación, Morado la obliga a repetirla. Debe aceptar el segundo resultado." }
    ],
    estrategia: "«Casi te sale. Lo cual, sinceramente, lo hace más gracioso.» Inmoviliza a quien esté protegiendo a Hooey."
  },
  {
    id: "amarillo-ultimo-apunte",
    personajeId: "amarillo-ultimo-apunte",
    nombre: "Amarillo",
    rol: "El Matón · Tanque y protección",
    tipo: "Humanoide",
    nivel: 4,
    pv: 52,
    ca: 17,
    velocidad: "30 pies",
    iniciativa: "+0",
    stats: { fue: 18, des: 10, con: 17, int: 10, sab: 12, car: 9 },
    notas: [
      "Rasgos compartidos por Los Seis del Último Apunte: Competencia +2, CD de habilidades de conjuro 13, ataques mágicos +5.",
      "Cobardía organizada: mientras tenga a otro miembro consciente a 10 pies, +1 a la CA. Pierden el beneficio cuando quedan tres o menos con vida.",
      "Objetivo prioritario: siempre conocen la ubicación de Hooey mientras esté a 60 pies y no pueden ser engañados por ilusiones que imiten su aspecto. Intentan derribarlo, pero no rematarlo. Primero quieren abrirlo y recuperar lo que quede del maestro."
    ],
    habilidades: [
      { nombre: "Bastonazo Académico (Ataque cuerpo a cuerpo)", descripcion: "+6, daño 1d10 + 4 contundente." },
      { nombre: "Aparta, intelectual (Acción adicional)", descripcion: "Después de golpear, el objetivo hace una salvación de Fuerza CD 14. Si falla, Amarillo lo empuja 10 pies o lo derriba." },
      { nombre: "Le pegabas a otro (Reacción)", descripcion: "Cuando un aliado a 5 pies sea golpeado, Amarillo intercambia posiciones con él y recibe el daño en su lugar. Después puede realizar un Bastonazo Académico contra el atacante." },
      { nombre: "Cabezazo (Recarga 6)", descripcion: "Ataque cuerpo a cuerpo: +6, daño 2d6 + 4. El objetivo no puede utilizar reacciones hasta el comienzo de su siguiente turno." }
    ],
    estrategia: "«No sé qué significa 'profano'. ¿Es un insulto? Porque te rompo la cara.» Bloquea el camino hacia Gris y Azul."
  },
  {
    id: "azul-ultimo-apunte",
    personajeId: "azul-ultimo-apunte",
    nombre: "Azul",
    rol: "El Tramposo · Contramagia y manipulación",
    tipo: "Humanoide",
    nivel: 4,
    pv: 35,
    ca: 15,
    velocidad: "30 pies",
    iniciativa: "+2",
    stats: { fue: 8, des: 14, con: 13, int: 18, sab: 12, car: 10 },
    notas: [
      "Rasgos compartidos por Los Seis del Último Apunte: Competencia +2, CD de habilidades de conjuro 13, ataques mágicos +5.",
      "Cobardía organizada: mientras tenga a otro miembro consciente a 10 pies, +1 a la CA. Pierden el beneficio cuando quedan tres o menos con vida.",
      "Objetivo prioritario: siempre conocen la ubicación de Hooey mientras esté a 60 pies y no pueden ser engañados por ilusiones que imiten su aspecto. Intentan derribarlo, pero no rematarlo. Primero quieren abrirlo y recuperar lo que quede del maestro.",
      "Contramagia Callejera (Reacción, 3 usos compartidos entre Azul, Morado y Gris): cuando una criatura que puedan ver a 60 pies lance un conjuro, uno de ellos intenta arruinarlo con 1d20 + 5 contra 10 + nivel del conjuro. Éxito: el conjuro se pierde. Fracaso: el conjuro funciona y su lanzador obtiene ventaja en el siguiente ataque mágico que realice contra quien intentó contrarrestarlo."
    ],
    habilidades: [
      { nombre: "Dardo Índigo (Ataque mágico)", descripcion: "A 60 pies: +6, daño 1d8 + 4 de fuerza." },
      { nombre: "Rebote Impertinente (Reacción, 1/combate)", descripcion: "Cuando sea objetivo de un ataque mágico que falle, puede redirigirlo contra otra criatura situada a 30 pies. Utiliza la tirada original contra la CA del nuevo objetivo." },
      { nombre: "Silencio Selectivo (Recarga 5–6)", descripcion: "Crea una esfera de 10 pies de radio a 60 pies que dura hasta el comienzo de su siguiente turno. Dentro de ella no pueden emplearse componentes verbales." }
    ],
    estrategia: "«¡No se escucha! ¡Habla más fuerte!» (Siempre grita esto desde fuera de su propio Silencio Selectivo.) Nunca ataca cuando puede interrumpir, estorbar o hacer que alguien se golpee solo, y guarda la contramagia para curaciones, huidas o conjuros de control."
  },
  {
    id: "gris-ultimo-apunte",
    personajeId: "gris-ultimo-apunte",
    nombre: "Gris",
    rol: "El Verdadero Discípulo · Apoyo y jefe secundario",
    tipo: "Humanoide",
    nivel: 4,
    pv: 46,
    ca: 14,
    velocidad: "30 pies",
    iniciativa: "+1",
    stats: { fue: 8, des: 12, con: 16, int: 18, sab: 15, car: 11 },
    notas: [
      "Rasgos compartidos por Los Seis del Último Apunte: Competencia +2, CD de habilidades de conjuro 13, ataques mágicos +5.",
      "Cobardía organizada: mientras tenga a otro miembro consciente a 10 pies, +1 a la CA. Pierden el beneficio cuando quedan tres o menos con vida.",
      "Objetivo prioritario: siempre conocen la ubicación de Hooey mientras esté a 60 pies y no pueden ser engañados por ilusiones que imiten su aspecto. Intentan derribarlo, pero no rematarlo. Primero quieren abrirlo y recuperar lo que quede del maestro.",
      "Contramagia Callejera (Reacción, 3 usos compartidos entre Azul, Morado y Gris): cuando una criatura que puedan ver a 60 pies lance un conjuro, uno de ellos intenta arruinarlo con 1d20 + 5 contra 10 + nivel del conjuro. Éxito: el conjuro se pierde. Fracaso: el conjuro funciona y su lanzador obtiene ventaja en el siguiente ataque mágico que realice contra quien intentó contrarrestarlo."
    ],
    habilidades: [
      { nombre: "Fragmento de Lección (Ataque mágico)", descripcion: "A 60 pies: +6, daño 2d6 + 4 psíquico." },
      { nombre: "Eso no fue lo que nos enseñó (Acción adicional)", descripcion: "Un aliado a 60 pies puede repetir inmediatamente una salvación que haya fallado o desplazarse hasta la mitad de su velocidad sin provocar ataques de oportunidad." },
      { nombre: "Corrección del Maestro (2/combate)", descripcion: "Cuando un aliado falle un ataque, Gris convierte el fallo en impacto. No puede utilizarse para convertir un ataque en crítico." },
      { nombre: "Examen Final (1/combate)", descripcion: "Hasta tres criaturas a 60 pies hacen una salvación de Inteligencia CD 14. Fallo: 2d6 psíquico y quedan Aturdidas hasta el final de su siguiente turno. Éxito: mitad del daño y no quedan Aturdidas. Cada objetivo puede obtener ventaja contestando rápidamente una pregunta sobre el maestro, su ropa o los conocimientos que Hooey devoró. Una respuesta convincente basta, aunque sea improvisada." }
    ],
    estrategia: "«Pueden burlarse de nosotros. Pueden llamarnos ladrones, vándalos o fracasados. Pero él nos enseñó a pensar. Y ahora mismo, una parte de él se pudre dentro de esa cosa.» El más experimentado y el único que entiende por completo el ritual del Ánima; su comportamiento ridículo desaparece cuando habla del maestro. Mantiene unido al grupo y usa Examen Final cuando puede alcanzar a al menos tres personajes. Cuando caen tres de los Seis, la fanfarronería del grupo desaparece: Gris ofrece detener la pelea si les permiten extraer del cuerpo de Hooey los restos del maestro mediante un procedimiento probablemente desagradable, pero no necesariamente mortal."
  },
  {
    id: "darian",
    personajeId: "darian",
    nombre: "Darian Veyr",
    rol: "Aliado poderoso / Destructor",
    tipo: "Humanoide",
    raza: "Humano",
    pv: 126,
    ca: 18,
    velocidad: "30 pies",
    stats: { fue: 20, des: 14, con: 19, int: 11, sab: 16, car: 12 },
    equipo: ["Desgarro (mandoble de costilla)", "Armadura de placas óseas"],
    notas: [
      "Salvaciones: FUE +8, CON +7, SAB +6. Habilidades: Atletismo +8, Percepción +6, Supervivencia +9. Resistencia: necrótico. Percepción pasiva 16.",
      "Ataque múltiple: dos ataques con Desgarro."
    ],
    habilidades: [
      { nombre: "Desgarro (Acción)", descripcion: "+8 al impacto, alcance 5 pies. Daño: 2d6+5 cortante, +1d6 contra criaturas de carne. Al reducir a una criatura a 0 PV, puede moverse hasta 10 pies y hacer un ataque adicional (uno por turno)." },
      { nombre: "Golpe Cauterizante (Recarga 5–6)", descripcion: "Ataque con Desgarro. Si impacta: 2d6+5 cortante más 3d6 de fuego. El objetivo no recupera PV hasta el final del siguiente turno de Darian y no deja Restos Palpitantes si muere." },
      { nombre: "Sujétalo, yo lo abro (Reacción, 3/descanso largo)", descripcion: "Cuando una criatura a 5 pies de Darian es golpeada por uno de los personajes, hace un ataque con Desgarro contra ella." },
      { nombre: "Demasiado Terco (Pasiva)", descripcion: "La primera vez que llega a 0 PV, cae a 1 PV y obtiene 20 PV temporales. Mientras los conserve, no puede retirarse voluntariamente de ningún enemigo." },
      { nombre: "Injerto del Dominio (Pasiva)", descripcion: "Dentro del dominio recupera 10 PV al inicio de cada uno de sus turnos si tiene menos de la mitad de sus PV, salvo que haya recibido daño de fuego o radiante desde el final de su turno anterior. Fuera del dominio su máximo de PV baja 10 por cada hora hasta que sus órganos sean reemplazados o se encuentre una cura." }
    ],
    estrategia: "Al principio cree que el grupo es una imitación del dominio y lanza un cuchillo contra la sombra de quien le hable. Para convencerlo hay que mostrarle un objeto posterior a su desaparición o contarle algo reciente que el dominio no pueda conocer. Una vez de su lado pelea en primera línea y pide que le sujeten a los enemigos para abrirlos con Desgarro. Si cae fuera del dominio, pide que tomen el cuaderno antes de curarlo."
  },
  {
    id: "coronel-tobi",
    personajeId: "coronel-tobi",
    nombre: "Coronel Tobi",
    rol: "Élite · Guardián de la puerta",
    tipo: "Humanoide",
    raza: "Humanoide mutante Grande · Caótico neutral",
    pv: 115,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 22, des: 10, con: 20, int: 6, sab: 10, car: 8 },
    notas: [
      "Salvaciones: FUE +9, CON +8. Percepción pasiva 10. Competencia +3.",
      "Resistencias: daño contundente, perforante y cortante de ataques no mágicos. Inmunidad a estados: asustado.",
      "¡Alto, intrusos! (Pasiva): mientras custodia la puerta tiene ventaja en las pruebas para evitar ser empujado o derribado, y puede usar su reacción para impedir que una criatura que intente atravesar su espacio pase de largo.",
      "Cuerpo experimental (Pasiva): la primera vez que recibe daño en cada turno, lo reduce en 5.",
      "¡No me des órdenes! (Reacción): cuando una criatura lo contradice o se burla de su rango, se mueve hasta 10 pies hacia ella sin provocar ataques de oportunidad. Si queda a su alcance, puede hacer un ataque de puñetazo."
    ],
    habilidades: [
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques de puñetazo." },
      { nombre: "Puñetazo (Acción)", descripcion: "+9 al impacto, alcance 5 pies, un objetivo. Daño: 15 (2d8+6) contundente." },
      { nombre: "¡A cubierto! (Recarga 5–6)", descripcion: "Se lanza contra un enemigo recorriendo hasta 20 pies en línea recta. Cada criatura en su trayectoria hace una salvación de Fuerza CD 16 o recibe 18 (3d8+5) contundente y cae derribada. Si el objetivo choca contra una pared, recibe 7 (2d6) adicional." },
      { nombre: "¡Fuego de artillería! (1/día)", descripcion: "Arranca un trozo de mobiliario, tubería o escombro y lo arroja a un punto a 40 pies. Las criaturas en un radio de 10 pies hacen una salvación de Destreza CD 16 o reciben 22 (4d10) contundente, o la mitad si tienen éxito." },
      { nombre: "¡La puerta no se toca! (Reacción)", descripcion: "Cuando una criatura a su alcance intenta abrir la puerta que custodia, hace un ataque de puñetazo contra ella. Si impacta, además la empuja 10 pies." }
    ],
    estrategia: "«¡Alto, intrusos!» Se planta frente a la puerta y no la abandona. Saluda a quien parezca un superior, exige credenciales y se enfurece con quien lo contradice o se burla de su rango. Guarda ¡Fuego de artillería! para grupos amontonados."
  },
  {
    id: "baltasar-sorel",
    personajeId: "baltasar-sorel",
    nombre: "Dr. Baltasar Sorel",
    rol: "Apoyo / Manipulación biológica",
    tipo: "Humanoide",
    pv: 75,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 14, des: 18, con: 18, int: 20, sab: 16, car: 12 },
    equipo: ["Fusil de inoculación (experimental)"],
    habilidades: [
      { nombre: "Disparo contaminante (Acción)", descripcion: "+7 al impacto, alcance 80/240 pies. Daño: 14 (2d8+5) perforante. El objetivo hace una salvación de Constitución CD 15 o sufre 1d6 de veneno al inicio de su siguiente turno." },
      { nombre: "Dosis de supresión (Recarga 5–6)", descripcion: "Dispara una ampolla que estalla en un radio de 10 pies. Los afectados hacen una salvación de Constitución CD 15 o tienen desventaja en su siguiente tirada de ataque." },
      { nombre: "Cambio de cargador (Acción adicional)", descripcion: "Recarga su fusil. Si un aliado está a 10 pies, puede ordenarle como reacción que se mueva hasta la mitad de su velocidad." }
    ],
    estrategia: "«No dañen los instrumentos. Ya hemos perdido suficientes muestras esta semana.» Establece la zona de fuego detrás de una cobertura y dispara a quienes se mantienen a distancia o intentan acercarse, priorizando a los que parecen capaces de curar o apoyar. Si cae Elías, deja de mantener su posición y empieza a retroceder."
  },
  {
    id: "elias-morcant",
    personajeId: "elias-morcant",
    nombre: "Dr. Elías Morcant",
    rol: "Hostigador / Combate cuerpo a cuerpo",
    tipo: "Humanoide",
    pv: 58,
    ca: 14,
    velocidad: "30 pies",
    stats: { fue: 12, des: 16, con: 16, int: 20, sab: 14, car: 14 },
    equipo: ["Instrumental quirúrgico"],
    habilidades: [
      { nombre: "Bisturí (Acción)", descripcion: "+6 al impacto, alcance 5 pies. Daño: 10 (2d4+5) cortante." },
      { nombre: "Inyección paralizante (Recarga 5–6)", descripcion: "+6 al impacto, alcance 5 pies. Daño: 7 (1d4+5) perforante. El objetivo hace una salvación de Constitución CD 14 o queda con velocidad 0 hasta el final de su siguiente turno." },
      { nombre: "Sutura de emergencia (Acción, 2/día)", descripcion: "Restaura 18 PG a un aliado a 5 pies con una mezcla de tejido regenerativo. El objetivo también puede terminar una condición de envenenado." },
      { nombre: "Incisión exploratoria (Pasiva)", descripcion: "Si impacta con el bisturí a una criatura que haya recibido daño desde el comienzo de su último turno, inflige 5 (1d10) de daño adicional." }
    ],
    estrategia: "«¡Doctor, doctor! ¡Esta vez sí que está reaccionando como esperábamos!» Inmoviliza a los jugadores con sus inyecciones y aprovecha las aperturas para curar a Baltasar o a Nico. Intenta mantenerse cerca de sus compañeros, pero se acerca a los jugadores si ve la oportunidad de probar sus instrumentos. Si cae Baltasar, se pone nervioso."
  },
  {
    id: "nico",
    personajeId: "nico",
    nombre: "Nicolás «Nico»",
    rol: "Hostigador / Combate cuerpo a cuerpo",
    tipo: "Humanoide",
    pv: 48,
    ca: 15,
    velocidad: "35 pies",
    stats: { fue: 18, des: 18, con: 16, int: 12, sab: 12, car: 10 },
    equipo: ["Jeringa de presión (lanza, compuesto que altera la musculatura)"],
    habilidades: [
      { nombre: "Pinchazo (Acción)", descripcion: "+7 al impacto, alcance 5 pies. Daño: 12 (2d6+5) perforante." },
      { nombre: "Sobredosis (Recarga 5–6)", descripcion: "+7 al impacto, alcance 5 pies. Daño: 10 (1d10+5) perforante. El objetivo hace una salvación de Constitución CD 14 o tiene desventaja en las pruebas de Fuerza hasta el final de su siguiente turno." },
      { nombre: "¡A que no me atrapas! (Acción adicional)", descripcion: "Se desplaza hasta 15 pies sin provocar ataques de oportunidad de las criaturas a las que haya atacado este turno." },
      { nombre: "Pequeño ayudante (Reacción)", descripcion: "Cuando un aliado a 10 pies impacta a un enemigo, se mueve hasta 10 pies hacia ese enemigo, siempre que no atraviese espacios ocupados." }
    ],
    estrategia: "«¡Mírame! ¡Mírame! ¡Hoy hice tres pinchazos seguidos! ¿Viste, Baltasar?» Se concentra en un jugador debilitado y aprovecha su movilidad para entrar y salir del combate. Se ríe cuando consigue inyectar sus compuestos y busca constantemente la atención de Baltasar. Si cae Baltasar, se enfurece y ataca sin pensar."
  },
  {
    id: "restos-de-ledros-piedra",
    imagen: "assets/enemigos/restos-de-ledros-piedra.png",
    personajeId: "ledros",
    nombre: "Restos espectrales (Piedra)",
    rol: "Infantería",
    tipo: "No-muerto",
    nivel: 3,
    pv: 32,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 16, des: 8, con: 16, int: 2, sab: 6, car: 1 },
    notas: [
      "Cuerpo de piedra: 2 de CA más que los restos comunes. Vulnerable al daño contundente."
    ],
    habilidades: [
      { nombre: "Cuerpo de Piedra (Pasiva)", descripcion: "Tiene 2 de CA más que los restos comunes. Es vulnerable al daño contundente." },
      { nombre: "Golpe Deforme (Acción)", descripcion: "+5 al impacto. Daño: 2d6+3 contundente." },
      { nombre: "Aferrarse (Acción adicional)", descripcion: "El objetivo hace una salvación de Fuerza CD 13 o queda Restringido." },
      { nombre: "Alma Inestable (Al morir)", descripcion: "Al morir explota: todas las criaturas a 5 pies reciben 1d6 de daño necrótico." }
    ],
    estrategia: "Avanza sin desviarse y aguanta casi todo. Los golpes pesados (mazas, martillos, empujones) son lo único que lo rompe rápido. Si sujeta a alguien, los demás lo rodean."
  },
  {
    id: "restos-de-ledros-madera",
    imagen: "assets/enemigos/restos-de-ledros-madera.png",
    personajeId: "ledros",
    nombre: "Restos espectrales (Madera)",
    rol: "Infantería",
    tipo: "No-muerto",
    nivel: 3,
    pv: 32,
    ca: 14,
    velocidad: "40 pies",
    stats: { fue: 16, des: 8, con: 16, int: 2, sab: 6, car: 1 },
    notas: [
      "Cuerpo de madera: se mueve 10 pies más rápido que los restos comunes. Vulnerable al fuego."
    ],
    habilidades: [
      { nombre: "Cuerpo de Madera (Pasiva)", descripcion: "Se mueve 10 pies más rápido que los restos comunes. Es vulnerable al fuego." },
      { nombre: "Golpe Deforme (Acción)", descripcion: "+5 al impacto. Daño: 2d6+3 contundente." },
      { nombre: "Aferrarse (Acción adicional)", descripcion: "El objetivo hace una salvación de Fuerza CD 13 o queda Restringido." },
      { nombre: "Alma Inestable (Al morir)", descripcion: "Al morir explota: todas las criaturas a 5 pies reciben 1d6 de daño necrótico." }
    ],
    estrategia: "Es el más rápido: llega primero y sujeta al que quede más separado del grupo. El fuego lo destruye enseguida."
  },
  {
    id: "restos-de-ledros-barro",
    imagen: "assets/enemigos/restos-de-ledros-barro.png",
    personajeId: "ledros",
    nombre: "Restos espectrales (Barro)",
    rol: "Infantería",
    tipo: "No-muerto",
    nivel: 3,
    pv: 42,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 16, des: 8, con: 16, int: 2, sab: 6, car: 1 },
    notas: [
      "Cuerpo de barro: 10 PV más y 2 de CA menos que los restos comunes. Sus golpes ralentizan al objetivo."
    ],
    habilidades: [
      { nombre: "Cuerpo de Barro (Pasiva)", descripcion: "Tiene 10 PV más y 2 de CA menos que los restos comunes. Cada golpe que impacta reduce 10 pies la velocidad del objetivo hasta el final de su siguiente turno." },
      { nombre: "Golpe Deforme (Acción)", descripcion: "+5 al impacto. Daño: 2d6+3 contundente. La velocidad del objetivo baja 10 pies hasta el final de su siguiente turno." },
      { nombre: "Aferrarse (Acción adicional)", descripcion: "El objetivo hace una salvación de Fuerza CD 13 o queda Restringido." },
      { nombre: "Alma Inestable (Al morir)", descripcion: "Al morir explota: todas las criaturas a 5 pies reciben 1d6 de daño necrótico." }
    ],
    estrategia: "Se acerca a quien intenta huir y lo va frenando con cada golpe. Pega poco, pero deja a los blancos en el sitio para que los demás lleguen."
  },
  {
    id: "callador",
    imagen: "assets/enemigos/callador.png",
    nombre: "Dacre, el Callador",
    rol: "Control · Silencio",
    tipo: "Humanoide",
    raza: "Inquisidor enmascarado · Legal malvado",
    nivel: 5,
    pv: 120,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 10, des: 14, con: 16, int: 16, sab: 16, car: 18 },
    notas: [
      "Salvaciones: SAB +6, CAR +7. Habilidades: Percepción +6, Perspicacia +6. Percepción pasiva 16. Competencia +3.",
      "Inmunidad al daño de trueno y a los efectos que dependan del oído. Ventaja en salvaciones contra hechizado y asustado.",
      "Silenciada: la criatura no puede hablar ni lanzar conjuros con componente verbal.",
      "Máscara agrietada: si recibe un golpe crítico, o 25 o más de daño en un solo ataque, la máscara se parte y pierde Aura de Silencio y Tragar Conjuro hasta el final del combate."
    ],
    habilidades: [
      { nombre: "Aura de Silencio (Pasiva)", descripcion: "En un radio de 15 pies a su alrededor no hay sonido. Las criaturas dentro de esa zona no pueden lanzar conjuros con componente verbal y no oyen nada mientras estén dentro." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques de Dedo en los Labios." },
      { nombre: "Dedo en los Labios (Acción)", descripcion: "+7 al impacto, alcance 30 pies, un objetivo. Daño: 3d8+4 psíquico. El objetivo queda Silenciada hasta el final de su siguiente turno." },
      { nombre: "Grito Tragado (Recarga 5-6)", descripcion: "Todas las criaturas a 20 pies que puedan oírlo hacen una salvación de Constitución CD 15 o reciben 5d8 de daño psíquico (mitad si superan). Las que fallan quedan Silenciadas y sordas hasta el final de su siguiente turno." },
      { nombre: "Tragar Conjuro (Reacción, 1/ronda)", descripcion: "Cuando una criatura a 30 pies o menos lanza un conjuro con componente verbal, la máscara se traga la palabra: hace una salvación de Carisma CD 15 o el conjuro falla y gasta el espacio de conjuro." },
      { nombre: "Paso Mudo (Acción adicional)", descripcion: "Se mueve hasta 20 pies sin hacer ruido ni provocar ataques de oportunidad." }
    ],
    estrategia: "Se mantiene a distancia y calla primero a quien lance conjuros o sane al grupo. Si hay varios sanadores o lanzadores juntos, abre con Grito Tragado. No tiene aguante: en cuerpo a cuerpo es frágil y Paso Mudo es su única salida. Un golpe fuerte en la máscara lo deja sin Aura ni Tragar Conjuro, así que conviene que el más pesado del grupo lo alcance rápido."
  },
  {
    id: "acechador-descabezado",
    imagen: "assets/enemigos/acechador-descabezado.png",
    nombre: "Bramel, el Acechador Descabezado",
    rol: "Emboscador · Rastreador",
    tipo: "Monstruosidad",
    raza: "Cérvido mutado Grande · Neutral malvado",
    nivel: 5,
    pv: 150,
    ca: 16,
    velocidad: "60 pies",
    stats: { fue: 19, des: 16, con: 18, int: 7, sab: 16, car: 8 },
    notas: [
      "Salvaciones: DES +6, SAB +6. Habilidades: Sigilo +6, Percepción +6. Percepción pasiva 16. Competencia +3.",
      "Visión ciega 60 pies. No tiene cabeza ni ojos que cegar: inmune a cegado. Inmunidad a estados: hechizado.",
      "Debilidad: la luz brillante lo desorienta. Con luz brillante a 30 pies o menos, tiene desventaja en Sigilo y no puede usar Fundirse con la Espesura."
    ],
    habilidades: [
      { nombre: "Sentido del Rastro (Pasiva)", descripcion: "Ventaja en Percepción y Supervivencia para seguir a criaturas heridas o que hayan hablado en voz alta en la última hora." },
      { nombre: "Emboscada (Pasiva)", descripcion: "La primera vez que golpea a una criatura que no lo ha visto, o que está sorprendida, inflige 3d6 de daño adicional." },
      { nombre: "Fundirse con la Espesura (Acción adicional)", descripcion: "Se esconde, incluso si solo está en penumbra o tras un obstáculo que le dé cobertura." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza un ataque de Cornada y uno de Pisotón." },
      { nombre: "Cornada (Acción)", descripcion: "+7 al impacto, alcance 10 pies, un objetivo. Daño: 2d10+4 perforante." },
      { nombre: "Pisotón (Acción)", descripcion: "+7 al impacto, alcance 5 pies, un objetivo. Daño: 2d8+4 contundente. Tiene ventaja si el objetivo está Derribado." },
      { nombre: "Embestida de Cornamenta (Recarga 5-6)", descripcion: "Si se mueve al menos 20 pies en línea recta hacia un objetivo: +7 al impacto. Daño: 3d10+4 perforante. El objetivo hace una salvación de Fuerza CD 15 o cae Derribado." },
      { nombre: "Eco Robado (Acción)", descripcion: "Imita la voz de una criatura que haya oído. Una criatura a 60 pies que lo oiga hace una salvación de Sabiduría CD 14 o queda Hechizada hasta el final de su siguiente turno: usa su movimiento para acercarse a la voz por el camino más directo, sin meterse en peligros evidentes." },
      { nombre: "Lomo de Espinas (Reacción)", descripcion: "Cuando una criatura lo agarra o se sube a él, recibe 2d6 de daño perforante." }
    ],
    estrategia: "Huye de las luces y se queda quieto entre los árboles hasta que alguien se separa del grupo. Usa Eco Robado para sacar a uno del camino, lo embosca por la espalda y lo pisotea si cae. Si pierde la emboscada y baja de 60 PV, se esconde y vuelve a atacar desde otro ángulo. Mantener al grupo junto y llevar luz le quita casi todo."
  },
  {
    id: "segador-acorazado",
    imagen: "assets/enemigos/segador-acorazado.png",
    nombre: "Karsk, el Segador Acorazado",
    rol: "Cazador · Carroñero blindado",
    tipo: "Monstruosidad",
    raza: "Artrópodo Grande · Sin alineamiento",
    nivel: 5,
    pv: 150,
    ca: 18,
    velocidad: "50 pies",
    stats: { fue: 20, des: 14, con: 18, int: 4, sab: 12, car: 4 },
    notas: [
      "Salvaciones: FUE +8, CON +7. Percepción +4, pasiva 14. Competencia +3.",
      "Resistencia al daño cortante y perforante de ataques no mágicos. Visión en la oscuridad 60 pies."
    ],
    habilidades: [
      { nombre: "Caparazón de Placas (Pasiva)", descripcion: "CA 18. Si recibe 20 o más de daño contundente de un solo ataque, una placa se rompe y su CA baja 2 (mínimo 12) hasta que use Devorar." },
      { nombre: "Carroñero (Pasiva)", descripcion: "Huele la sangre a 120 pies. Tiene ventaja en los ataques contra criaturas Derribadas, Restringidas o con la mitad de sus PV o menos." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza un ataque de Hoja de la Cabeza y uno de Garra de Tijera." },
      { nombre: "Hoja de la Cabeza (Acción)", descripcion: "+8 al impacto, alcance 10 pies, un objetivo. Daño: 2d10+5 cortante." },
      { nombre: "Garra de Tijera (Acción)", descripcion: "+8 al impacto, alcance 10 pies, un objetivo. Daño: 2d6+5 perforante. El objetivo queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 16). Esa garra no puede atacar a otra criatura mientras sujeta a una." },
      { nombre: "Devorar (Acción adicional)", descripcion: "Contra una criatura que esté Agarrada por él: recibe 2d8+5 perforante y Karsk recupera 1d10+5 PV. Además repara todas las placas rotas." },
      { nombre: "Zancada Segadora (Recarga 5-6)", descripcion: "Se mueve hasta 30 pies en línea recta sin provocar ataques de oportunidad. Cada criatura en su camino hace una salvación de Destreza CD 16 o recibe 4d8 de daño cortante y cae Derribada. Si supera la salvación, recibe la mitad y no cae." }
    ],
    estrategia: "Corta el terreno en línea recta y no se detiene por nada. Agarra al primero que alcanza, lo devora y vuelve a repararse. Usa Zancada Segadora cuando hay dos o más alineados y remata a quien cae. Un golpe fuerte de arma contundente le rompe las placas y lo deja mucho más fácil de herir."
  },
  {
    id: "desollado",
    imagen: "assets/enemigos/desollado.png",
    nombre: "Harek, el Desollado",
    rol: "Bruto · Hemorragia",
    tipo: "Monstruosidad",
    raza: "Mutante desollado Grande · Caótico malvado",
    nivel: 5,
    pv: 160,
    ca: 15,
    velocidad: "40 pies",
    stats: { fue: 20, des: 16, con: 18, int: 4, sab: 10, car: 5 },
    notas: [
      "Salvaciones: FUE +8, CON +7. Percepción pasiva 10. Competencia +3.",
      "Resistencia al daño necrótico. Inmunidad a estados: asustado.",
      "Sangrando: la criatura recibe 1d6 de daño necrótico al inicio de cada uno de sus turnos. Termina cuando alguien usa una acción para vendarla (Medicina CD 12) o cuando recupera PV."
    ],
    habilidades: [
      { nombre: "Frenesí de Sangre (Pasiva)", descripcion: "Ventaja en los ataques contra criaturas Sangrando o con la mitad de sus PV o menos. Mientras él tenga la mitad de sus PV o menos, sus Zarpazos infligen 1d6 de daño necrótico adicional." },
      { nombre: "Carne Resbaladiza (Pasiva)", descripcion: "Ventaja en pruebas y salvaciones para evitar o romper un agarre o una restricción. Los ataques de oportunidad contra él tienen desventaja." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques de Zarpazo Desgarrado." },
      { nombre: "Zarpazo Desgarrado (Acción)", descripcion: "+8 al impacto, alcance 10 pies, un objetivo. Daño: 2d8+5 cortante. El objetivo hace una salvación de Constitución CD 16 o queda Sangrando." },
      { nombre: "Látigo de Tiras (Recarga 5-6)", descripcion: "Línea de 20 pies de largo y 5 de ancho. Cada criatura en ella hace una salvación de Destreza CD 16 o recibe 4d8 de daño cortante y queda Sangrando. Si supera la salvación, recibe la mitad y no sangra." },
      { nombre: "Chupar Sangre (Acción adicional)", descripcion: "Recupera 1d10+5 PV por cada criatura Sangrando a 10 pies o menos de él (máximo 3 criaturas)." }
    ],
    estrategia: "No distingue aliados de enemigos, pero huele la sangre: va primero por el más herido y se pega al que sangra. Usa el Látigo cuando hay tres o más en línea. Si nadie sangra, retrocede 20 pies y deja que el Látigo trabaje antes de cerrar distancia otra vez. Vendar a tiempo le quita la curación, y el fuego lo frena en seco."
  },
  {
    id: "carne-triple",
    imagen: "assets/enemigos/carne-triple.png",
    nombre: "Sennet, la Carne Triple",
    rol: "Bruto · Multitudes",
    tipo: "Monstruosidad",
    raza: "Amalgama desollada Enorme · Caótico malvado",
    nivel: 5,
    pv: 178,
    ca: 15,
    velocidad: "40 pies",
    stats: { fue: 20, des: 14, con: 20, int: 6, sab: 12, car: 8 },
    notas: [
      "Salvaciones: FUE +8, CON +8, SAB +4. Percepción pasiva 11. Competencia +3.",
      "Resistencia al daño necrótico. Inmunidad a estados: asustado, hechizado.",
      "Tres torsos desollados sobre un solo cuerpo de cuadrúpedo: cada torso ataca por su cuenta."
    ],
    habilidades: [
      { nombre: "Tres Torsos (Pasiva)", descripcion: "Tiene 3 torsos si le quedan más de 125 PV, 2 si le quedan más de 75 y 1 si le quedan 75 o menos. Ve en todas las direcciones: no puede ser sorprendido ni flanqueado." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza un ataque de Zarpazo Desgarrado por cada torso que conserve." },
      { nombre: "Zarpazo Desgarrado (Acción)", descripcion: "+8 al impacto, alcance 10 pies, un objetivo. Daño: 2d8+5 cortante." },
      { nombre: "Abrazo de Carne (Acción adicional)", descripcion: "Un objetivo Mediano o menor al que haya golpeado este turno hace una salvación de Fuerza CD 16 o queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 16). Al inicio de cada turno suyo, la criatura Agarrada recibe 2d6+5 de daño contundente. Solo puede sujetar a una criatura a la vez." },
      { nombre: "Coro de Gemidos (Recarga 5-6)", descripcion: "Todas las criaturas a 30 pies que puedan oírlo hacen una salvación de Sabiduría CD 16 o reciben 4d8 de daño psíquico y quedan Asustadas hasta el final de su siguiente turno. Si superan la salvación, reciben la mitad y no quedan Asustadas." },
      { nombre: "Carne Sobrante (Reacción, 1/ronda)", descripcion: "Cuando un ataque lo impacta, un torso se interpone: reduce el daño que recibe en 1d10+5." }
    ],
    estrategia: "Carga contra el grupo apiñado y reparte los Zarpazos entre varios blancos: cada torso elige el suyo. Agarra al que quede más cerca con el Abrazo y abre con el Coro de Gemidos si tres o más lo oyen. Cada torso que pierde son menos ataques, así que centrar el daño de golpe lo desarma rápido: con 75 PV o menos casi no pega. No retrocede ni negocia."
  },
  {
    id: "colgado",
    imagen: "assets/enemigos/colgado.png",
    nombre: "Oswin, el Colgado",
    rol: "Bruto · Ejecutor",
    tipo: "Monstruosidad",
    raza: "Ejecutor mutante Grande · Caótico malvado",
    nivel: 5,
    pv: 180,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 22, des: 10, con: 20, int: 5, sab: 10, car: 5 },
    notas: [
      "Salvaciones: FUE +9, CON +8. Percepción pasiva 10. Competencia +3.",
      "Visión ciega 30 pies (los ojos están hundidos y cerrados bajo el gancho que le atraviesa el cráneo: huele y oye). Inmunidad a estados: cegado, asustado.",
      "Cadena del gancho: CA 15, 20 PV. Si se destruye, Oswin pierde Cadena del Gancho y Colgar al Intruso hasta el final del combate."
    ],
    habilidades: [
      { nombre: "Hombros de Roca (Pasiva)", descripcion: "Reduce en 3 el daño que recibe de ataques con arma. Ventaja en salvaciones contra ser derribado o empujado." },
      { nombre: "Olfato Ciego (Pasiva)", descripcion: "Visión ciega 30 pies. Ventaja en Percepción basada en el olfato o el oído." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza un ataque de Cadena del Gancho y uno de Puñetazo." },
      { nombre: "Cadena del Gancho (Acción)", descripcion: "+9 al impacto, alcance 15 pies, un objetivo. Daño: 2d10+6 perforante. El objetivo hace una salvación de Fuerza CD 17 o es arrastrado hasta 10 pies hacia él y queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 17)." },
      { nombre: "Puñetazo (Acción)", descripcion: "+9 al impacto, alcance 5 pies, un objetivo. Daño: 3d8+6 contundente." },
      { nombre: "Lengua Colgante (Acción adicional)", descripcion: "Una criatura Agarrada por él hace una salvación de Constitución CD 17 o recibe 2d6 de daño necrótico y queda Envenenada hasta el final de su siguiente turno." },
      { nombre: "Colgar al Intruso (Recarga 5-6)", descripcion: "Una criatura Agarrada por él hace una salvación de Fuerza CD 17 o queda colgada del gancho: Restringida, a 5 pies del suelo, y recibe 3d10 de daño perforante. Al inicio de cada turno suyo recibe 1d10 perforante adicional. Se libera destruyendo la cadena o con una prueba de Fuerza CD 17." }
    ],
    estrategia: "Camina hacia el sonido más cercano y no se detiene. Engancha al que se separa, lo arrastra y lo cuelga; después sigue con el siguiente. No usa tácticas: pega fuerte y despacio. Cortar la cadena libera a la víctima y le quita sus mejores armas, y por la espalda no tiene ojos que lo adviertan."
  },
  {
    id: "planidera",
    imagen: "assets/enemigos/planidera.png",
    nombre: "Ulda, la Plañidera",
    rol: "Hostigador · Terror psíquico",
    tipo: "Monstruosidad",
    raza: "Aparición encorvada Mediana · Caótico malvado",
    nivel: 5,
    pv: 115,
    ca: 16,
    velocidad: "40 pies, trepar 40 pies",
    stats: { fue: 14, des: 18, con: 14, int: 8, sab: 14, car: 16 },
    notas: [
      "Salvaciones: DES +7, CAR +6. Habilidades: Sigilo +7, Intimidación +6, Percepción +5. Percepción pasiva 15. Competencia +3.",
      "Visión en la oscuridad 60 pies. Resistencia al daño necrótico y psíquico. Inmunidad a estados: asustado.",
      "Ojos blancos sin pupila, boca desencajada y una mano siempre sobre la cara."
    ],
    habilidades: [
      { nombre: "Acurrucada (Pasiva)", descripcion: "Si no se movió en su turno anterior, tiene ventaja en las pruebas de Sigilo y en la primera tirada de ataque de su siguiente turno." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques de Garra Retorcida." },
      { nombre: "Garra Retorcida (Acción)", descripcion: "+7 al impacto, alcance 5 pies, un objetivo. Daño: 2d6+4 cortante. El objetivo recibe además 1d6 de daño psíquico." },
      { nombre: "Lamento (Acción, Recarga 5-6)", descripcion: "Cono de 30 pies. Cada criatura en el área hace una salvación de Sabiduría CD 14: si falla, recibe 5d6 de daño psíquico y queda Asustada hasta el final de su siguiente turno; si supera, recibe la mitad y no queda Asustada." },
      { nombre: "Eco del Dolor (Acción adicional)", descripcion: "Una criatura Asustada a 60 pies hace una salvación de Sabiduría CD 14 o recibe 2d6 de daño psíquico." },
      { nombre: "Manos al Rostro (Reacción, 1/ronda)", descripcion: "Cuando recibe daño de una criatura que pueda ver, reduce ese daño a la mitad y se mueve hasta 15 pies sin provocar ataques de oportunidad." }
    ],
    estrategia: "Espera acurrucada en una esquina o en el techo hasta que alguien se acerca. Abre con el Lamento sobre el grupo y remata con el Eco del Dolor a quien quedó Asustado. En cuerpo a cuerpo pega con las dos garras y se aparta con Manos al Rostro. Si el grupo no se asusta y la rodea, aguanta poco."
  },
  {
    id: "reptil-indestructible",
    imagen: "assets/enemigos/reptil-indestructible.png",
    nombre: "Vharrak, el Reptil Indestructible",
    rol: "Jefe · Adaptación",
    tipo: "Monstruosidad",
    raza: "Reptil colosal Enorme · Caótico malvado",
    nivel: 7,
    pv: 230,
    ca: 17,
    velocidad: "40 pies, nado 40 pies, excavar 20 pies (tierra y roca blanda)",
    stats: { fue: 23, des: 12, con: 24, int: 14, sab: 12, car: 10 },
    notas: [
      "Salvaciones: FUE +9, CON +10. Percepción pasiva 11. Competencia +3.",
      "Resistencia al daño ácido. Inmunidad al veneno. Inmunidad a estados: asustado, hechizado, envenenado.",
      "Entiende y habla Común. No se rinde, no negocia y no acepta tratos.",
      "Inspirado en el SCP-682, de la Fundación SCP (CC BY-SA 3.0)."
    ],
    habilidades: [
      { nombre: "Adaptación Implacable (Pasiva)", descripcion: "Cada vez que recibe daño de un tipo, obtiene resistencia a ese tipo hasta el final de su siguiente turno. Solo mantiene resistencia a dos tipos a la vez: al adaptarse a un tercero, pierde la más antigua. Si en una misma ronda recibe daño de tres o más tipos distintos, pierde todas sus resistencias adquiridas hasta el final de su siguiente turno." },
      { nombre: "Regeneración (Pasiva)", descripcion: "Recupera 15 PV al inicio de cada uno de sus turnos. Si desde su turno anterior recibió daño de fuego o ácido, no se regenera en ese turno." },
      { nombre: "Indestructible (Pasiva, 2/combate)", descripcion: "Cuando queda a 0 PV no muere: al final de la ronda se levanta con 80 PV y es inmune durante el resto del combate al tipo de daño que lo derribó. La tercera vez que queda a 0 PV, excava y huye. Si no puede excavar (suelo de piedra trabajada, metal o cemento), muere." },
      { nombre: "Odio Absoluto (Pasiva)", descripcion: "Tiene ventaja en los ataques contra criaturas que le hayan hecho daño desde su último turno, y siempre ataca primero a la que más PV le haya quitado." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza una Mordida y dos Garras." },
      { nombre: "Mordida (Acción)", descripcion: "+9 al impacto, alcance 10 pies, un objetivo. Daño: 3d10+6 perforante. Si el objetivo es Grande o menor, queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 17). Mientras lo sujeta, la Mordida no puede atacar a otra criatura." },
      { nombre: "Garra (Acción)", descripcion: "+9 al impacto, alcance 10 pies, un objetivo. Daño: 2d6+6 cortante." },
      { nombre: "Saliva Ácida (Recarga 5-6)", descripcion: "Línea de 30 pies de largo y 5 de ancho. Cada criatura en ella hace una salvación de Destreza CD 17: 6d6 de daño ácido (mitad si supera). Las armas y armaduras no mágicas de quienes fallen se corroen: -1 al daño del arma o a la CA de la armadura hasta el siguiente descanso corto." }
    ],
    estrategia: "Odia todo lo vivo y no tiene miedo ni prisa. Se lanza contra quien más daño le ha hecho y se adapta: si insistes con un solo tipo de daño, deja de sentirlo. Cambia de tipo de daño cada turno, usa fuego o ácido para parar su regeneración y gasta sus dos resurrecciones antes de intentar matarlo de verdad. Para un grupo de nivel 5 es un jefe de supervivencia: salir vivos y cerrarle la puerta es una victoria válida."
  },
  {
    id: "perseguidor",
    imagen: "assets/enemigos/perseguidor.png",
    nombre: "Mordan, el Perseguidor",
    rol: "Bruto · Cazador implacable",
    tipo: "Monstruosidad",
    raza: "Cuerpo experimental Grande · Neutral malvado",
    nivel: 5,
    pv: 190,
    ca: 15,
    velocidad: "40 pies",
    stats: { fue: 22, des: 12, con: 22, int: 4, sab: 10, car: 5 },
    notas: [
      "Salvaciones: FUE +9, CON +9. Percepción pasiva 10. Competencia +3.",
      "Inmunidad a estados: asustado. Ignora el terreno difícil."
    ],
    habilidades: [
      { nombre: "Resistencia Implacable (Pasiva, 1/día)", descripcion: "Si el daño lo dejaría a 0 PV, se queda a 1 PV." },
      { nombre: "Persecución Obstinada (Reacción, 1/ronda)", descripcion: "Cuando una criatura que él pueda ver sale de su alcance, se mueve hasta la mitad de su velocidad hacia ella sin provocar ataques de oportunidad." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza un ataque de Puñetazo Demoledor y uno de Tentáculo." },
      { nombre: "Puñetazo Demoledor (Acción)", descripcion: "+9 al impacto, alcance 5 pies, un objetivo. Daño: 3d8+6 contundente." },
      { nombre: "Tentáculo (Acción)", descripcion: "+9 al impacto, alcance 15 pies, un objetivo. Daño: 2d8+6 contundente. El objetivo queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 17). Solo puede sujetar a una criatura a la vez." },
      { nombre: "Arrastre de Carne (Acción adicional)", descripcion: "Atrae hasta 15 pies hacia él a una criatura Agarrada por su Tentáculo." },
      { nombre: "Marca del Cazador (Acción adicional)", descripcion: "Elige a una criatura que pueda ver. Mientras la persigue (hasta que ella muera, salga de su vista durante 1 minuto o se elija otra marca), su velocidad aumenta 10 pies y tiene ventaja en los ataques contra ella." }
    ],
    estrategia: "Elige a la criatura que más daño le ha hecho y la persigue sin tregua, ignorando a los demás salvo que se interpongan. La atrapa con el Tentáculo, la arrastra y la golpea. No negocia, no se asusta y apenas siente el dolor. Para pararlo hay que bloquear el paso o usar a un aliado como señuelo y cortarle el camino con terreno que no pueda atravesar."
  },
  {
    id: "mortaja-de-ojos",
    imagen: "assets/enemigos/mortaja-de-ojos.png",
    nombre: "Yssel, la Mortaja de Ojos",
    rol: "Control · Terror psíquico",
    tipo: "Aberración",
    raza: "Aberración informe Grande · Caótico malvado",
    nivel: 5,
    pv: 142,
    ca: 15,
    velocidad: "30 pies, vuelo 30 pies (flota)",
    stats: { fue: 14, des: 12, con: 18, int: 12, sab: 14, car: 18 },
    notas: [
      "Salvaciones: SAB +5, CAR +7. Habilidades: Percepción +5. Percepción pasiva 15. Competencia +3.",
      "Resistencia al daño necrótico y psíquico, y al contundente, perforante y cortante de ataques no mágicos. Vulnerabilidad al daño radiante. Inmunidad a estados: asustado, cegado.",
      "Visión en la oscuridad 120 pies."
    ],
    habilidades: [
      { nombre: "Mil Ojos (Pasiva)", descripcion: "Ve a criaturas invisibles a 60 pies, no puede ser sorprendida y tiene ventaja en Percepción basada en la vista." },
      { nombre: "Cuerpo de Sombra (Pasiva)", descripcion: "Si empieza su turno en luz brillante recibe 1d8 de daño radiante, y mientras la luz le dé, no puede usar Pozo de Sombra." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza una Mordida Babosa y un Zarcillo de Sombra." },
      { nombre: "Mordida Babosa (Acción)", descripcion: "+7 al impacto, alcance 5 pies, un objetivo. Daño: 2d10+2 perforante. El objetivo recibe además 2d6 de daño necrótico." },
      { nombre: "Zarcillo de Sombra (Acción)", descripcion: "+7 al impacto, alcance 15 pies, un objetivo. Daño: 2d6+2 necrótico. El objetivo queda Agarrado (escapa con una prueba de Fuerza o Destreza CD 13). Solo puede agarrar a una criatura a la vez." },
      { nombre: "Mirada Múltiple (Recarga 5-6)", descripcion: "Todas las criaturas a 30 pies que puedan ver sus ojos hacen una salvación de Sabiduría CD 15 o reciben 4d8 de daño psíquico y quedan Asustadas hasta el final de su siguiente turno. Si superan la salvación, reciben la mitad. Una criatura que aparta la mirada tiene ventaja en la salvación, pero tiene desventaja en sus ataques contra Yssel hasta el inicio de su siguiente turno." },
      { nombre: "Pozo de Sombra (Acción adicional)", descripcion: "Apaga toda luz no mágica en un radio de 20 pies a su alrededor hasta el inicio de su siguiente turno. Las luces mágicas de nivel 2 o menor también se apagan." }
    ],
    estrategia: "Flota hacia quien más ruido hace. Abre con Mirada Múltiple en cuanto tres o más la ven, agarra con el Zarcillo al que intenta huir y lo acerca para morderlo. La luz brillante la hiere y la obliga a retroceder: si el grupo la tiene, se esconde en la oscuridad y espera. Es mala persiguiendo y peor en espacios abiertos y bien iluminados."
  },
  {
    id: "miron",
    imagen: "assets/enemigos/miron.png",
    nombre: "Pelham, el Mirón",
    rol: "Acechador · Terror",
    tipo: "Monstruosidad",
    raza: "Aparición pálida · Caótico malvado",
    nivel: 5,
    pv: 125,
    ca: 16,
    velocidad: "40 pies",
    stats: { fue: 14, des: 18, con: 14, int: 8, sab: 14, car: 6 },
    notas: [
      "Salvaciones: DES +7, SAB +5. Habilidades: Sigilo +10, Percepción +5. Percepción pasiva 15. Competencia +3.",
      "Visión en la oscuridad 120 pies. Inmunidad a estados: asustado. Resistencia al daño necrótico y psíquico."
    ],
    habilidades: [
      { nombre: "Ojos Blancos (Pasiva)", descripcion: "La primera vez que una criatura lo ve en un combate, hace una salvación de Sabiduría CD 13 o queda Asustada hasta el final de su siguiente turno. Si supera la salvación, es inmune a esta ventaja durante 24 horas." },
      { nombre: "Quieto Bajo la Mirada (Pasiva)", descripcion: "Mientras al menos una criatura enemiga que no esté Cegada lo mire de frente a 60 pies o menos, su velocidad baja a 10 pies, no puede usar Aparecer a la Espalda y sus ataques tienen desventaja. Si al inicio de su turno nadie lo mira, se mueve el doble de su velocidad." },
      { nombre: "Cuerpo Elástico (Pasiva)", descripcion: "Puede pasar por espacios de 6 pulgadas de ancho sin comprimirse. Ventaja en pruebas de Sigilo." },
      { nombre: "Aparecer a la Espalda (Acción adicional)", descripcion: "Si ninguna criatura lo está mirando, se teletransporta hasta 40 pies a un espacio libre adyacente a una criatura que no lo vea." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques de Zarpazo Largo." },
      { nombre: "Zarpazo Largo (Acción)", descripcion: "+7 al impacto, alcance 10 pies, un objetivo. Daño: 2d8+4 cortante. Si el objetivo no lo estaba mirando, inflige 2d6 de daño cortante adicional." },
      { nombre: "Sonrisa Rota (Recarga 5-6)", descripcion: "Una criatura a 30 pies que pueda verlo hace una salvación de Sabiduría CD 13 o recibe 4d8 de daño psíquico y queda Asustada y Restringida hasta el final de su siguiente turno (mitad del daño si supera la salvación, y no queda afectada)." },
      { nombre: "Descoyuntarse (Reacción)", descripcion: "Cuando es agarrado o restringido, se libera sin tirada y se mueve hasta 10 pies sin provocar ataques de oportunidad." }
    ],
    estrategia: "Se queda quieto a plena vista, medio escondido, y cuando alguien parpadea o se da vuelta aparece a la espalda del más débil. Mientras alguien lo mire se arrastra despacio y casi no ataca: lo peor que puede hacer un grupo es dejar de vigilarlo. Con alguien siempre atento y la formación pegada, es manejable. Sin eso, va picando de uno en uno."
  },
  {
    id: "gigante-velludo",
    imagen: "assets/enemigos/gigante-velludo.png",
    nombre: "Gruvok, el Gigante Velludo",
    rol: "Bruto · Emboscador",
    tipo: "Gigante",
    raza: "Gigante Grande · Neutral",
    nivel: 5,
    pv: 200,
    ca: 15,
    velocidad: "40 pies",
    stats: { fue: 23, des: 10, con: 20, int: 6, sab: 12, car: 7 },
    notas: [
      "Salvaciones: FUE +9, CON +8. Percepción +4, pasiva 14. Competencia +3.",
      "Resistencia al daño de frío. Vulnerabilidad al daño de fuego.",
      "Ardiendo: recibe 1d6 de daño de fuego al inicio de cada uno de sus turnos hasta que use su acción para apagar el pelaje."
    ],
    habilidades: [
      { nombre: "Doble Mirada (Pasiva)", descripcion: "Tiene un ojo en la cabeza y otro en el pecho: no puede ser sorprendido y tiene ventaja en Percepción. Punto ciego: los ataques contra él desde su espalda tienen ventaja y ignoran Ojo del Pecho." },
      { nombre: "Pelaje Inflamable (Pasiva)", descripcion: "Al recibir daño de fuego queda Ardiendo (ver notas)." },
      { nombre: "Emboscada del Pilar (Pasiva)", descripcion: "Si empieza el combate oculto tras una columna o una cobertura que lo tape por completo, la primera vez que golpea a una criatura que no lo ve inflige 3d8 de daño contundente adicional." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques de Puñetazo Aplastante." },
      { nombre: "Puñetazo Aplastante (Acción)", descripcion: "+9 al impacto, alcance 10 pies, un objetivo. Daño: 3d8+6 contundente." },
      { nombre: "Agarrón y Estrujar (Acción)", descripcion: "Un objetivo Grande o menor al que haya golpeado con Puñetazo Aplastante este turno hace una salvación de Fuerza CD 17 o queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 17). Al inicio de cada turno suyo, la criatura Agarrada recibe 2d8+6 de daño contundente." },
      { nombre: "Lanzar Escombro (Acción)", descripcion: "+9 al impacto, alcance 40/80 pies, un objetivo. Daño: 3d10+6 contundente." },
      { nombre: "Ojo del Pecho (Reacción, 1/ronda)", descripcion: "Cuando una criatura lo ataca a distancia o lo apunta con un conjuro desde su frente, ese ataque o conjuro tiene desventaja. No funciona contra lo que venga desde su espalda." }
    ],
    estrategia: "Se queda tras una columna o un muro y espera a que alguien pase para salirle a golpes. Agarra al más frágil y lo exprime, y lanza escombros a los que se quedan lejos. Si pierde la cobertura, se pone de espaldas a la pared para que nadie le llegue por detrás. Rodearlo y el fuego lo derrumban."
  },
  {
    id: "tejedor",
    imagen: "assets/enemigos/tejedor.png",
    nombre: "Nesk, el Tejedor",
    rol: "Control · Emboscador",
    tipo: "Monstruosidad",
    raza: "Arácnido esquelético Grande · Neutral malvado",
    nivel: 5,
    pv: 130,
    ca: 16,
    velocidad: "40 pies, trepar 40 pies",
    stats: { fue: 14, des: 18, con: 16, int: 12, sab: 14, car: 8 },
    notas: [
      "Salvaciones: DES +7, CON +6. Habilidades: Sigilo +7, Percepción +5. Percepción pasiva 15. Competencia +3.",
      "Visión ciega 30 pies, visión en la oscuridad 60 pies. Vulnerabilidad al daño contundente. Resistencia al daño necrótico y de veneno. Inmunidad a estados: envenenado.",
      "Cara de calavera sobre un cuerpo de patas largas y hueso, envuelto en jirones negros."
    ],
    habilidades: [
      { nombre: "Telaraña de Hueso (Pasiva)", descripcion: "En un radio de 20 pies a su alrededor hay hilos: ese terreno es difícil para sus enemigos y no para él, y las criaturas dentro tienen desventaja en las pruebas de Sigilo." },
      { nombre: "Rostro de Calavera (Pasiva)", descripcion: "La primera vez en un combate que una criatura lo ve a 10 pies o menos, hace una salvación de Sabiduría CD 13 o queda Asustada hasta el final de su siguiente turno." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza un ataque de Mordida Hueca y uno de Hilo Sepulcral." },
      { nombre: "Mordida Hueca (Acción)", descripcion: "+7 al impacto, alcance 5 pies, un objetivo. Daño: 2d8+4 perforante. El objetivo recibe además 2d6 de daño de veneno y hace una salvación de Constitución CD 14 o queda Envenenado hasta el final de su siguiente turno." },
      { nombre: "Hilo Sepulcral (Acción)", descripcion: "+7 al impacto, alcance 40 pies, un objetivo. Daño: 1d8+4 contundente. El objetivo es arrastrado hasta 15 pies hacia él y queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 15). Solo puede sujetar a una criatura a la vez." },
      { nombre: "Capullo (Acción adicional, Recarga 5-6)", descripcion: "Una criatura Agarrada por él hace una salvación de Fuerza CD 15 o queda Restringida en un capullo de hilo (escapa con una prueba de Fuerza CD 15 o destruyéndolo: CA 10, 15 PV). Mientras esté Restringida, recibe 2d6 de daño necrótico al inicio de cada turno de Nesk." },
      { nombre: "Descolgarse (Reacción)", descripcion: "Cuando una criatura se mueve a 10 pies o menos de él mientras está colgado del techo o de una pared, baja hasta ella sin provocar ataques de oportunidad y hace un ataque de Mordida Hueca con ventaja." }
    ],
    estrategia: "Se cuelga del techo sobre el pasillo y deja que el grupo entre en sus hilos. Engancha al más ligero con el Hilo Sepulcral, lo arrastra y lo envuelve en un Capullo para quitarlo del combate; después baja con Descolgarse sobre quien intente rescatarlo. Los golpes contundentes le quiebran los huesos y el fuego le quema la red. Si pierde la ventaja del techo, se retira trepando."
  },
  {
    id: "nurse-harrow",
    nombre: "Nurse Harrow",
    rol: "Élite · Soporte hostil · Control",
    tipo: "Humanoide",
    raza: "Humanoide Mediana · Médica de campo",
    nivel: 5,
    pv: 95,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 10, des: 16, con: 16, int: 18, sab: 16, car: 14 },
    equipo: ["Jeringa hipodérmica enorme", "Maletín de recuperación (con un ojo dentro)", "Instrumental quirúrgico"],
    notas: [
      "Salvaciones: CON +6, INT +7, SAB +6. Habilidades: Medicina +9 (pericia), Investigación +7, Percepción +6. Percepción pasiva 16. Competencia +3.",
      "Bonificador de ataque +7 y CD de sus habilidades 15 (Inteligencia).",
      "Tiene una acción y una acción adicional por turno. No usa dos veces en el mismo turno una habilidad con recarga.",
      "Concepto: enfermera de combate. Pelea con una jeringa enorme y un maletín con un ojo dentro. Cura a los suyos para que sigan en pie y a los demás les corta la curación."
    ],
    habilidades: [
      { nombre: "Yo sé lo que te conviene (Reacción)", descripcion: "Cuando un aliado a 30 pies o menos cae a 0 PV, Harrow puede estabilizarlo al instante: el aliado recupera 1 PV y obtiene 10 PV temporales. Una criatura solo se beneficia de este efecto una vez por descanso largo. Harrow no puede usarlo sobre sí misma." },
      { nombre: "Jeringa hipodérmica (Acción)", descripcion: "Ataque a distancia, alcance 60 pies. +7 al impacto. Daño: 2d8+3 perforante. El objetivo recibe 1d6 de daño necrótico adicional y hace una salvación de Constitución CD 15 o no puede recuperar PV hasta el inicio del siguiente turno de Harrow." },
      { nombre: "Jeringa curativa (Acción)", descripcion: "Dispara la jeringa contra un aliado a 60 pies: sin tirada de ataque, el aliado recupera 2d8+4 PV." },
      { nombre: "Maletín de recuperación (Acción adicional, Recarga 5-6)", descripcion: "El ojo del maletín se abre y absorbe la vitalidad de una criatura herida que Harrow pueda ver a 40 pies. El objetivo hace una salvación de Constitución CD 15 o recibe 3d8 de daño necrótico (mitad si supera). Harrow o un aliado a 30 pies de ella recupera PV iguales a la mitad del daño infligido. No funciona contra criaturas sin vida biológica." },
      { nombre: "Sanguijuelas de asistencia (Recarga 4-6)", descripcion: "Acción. Libera una nube de sanguijuelas en una esfera de 15 pies de radio centrada en un punto a 60 pies. Los enemigos en el área hacen una salvación de Destreza CD 15: si fallan, reciben 3d6 de daño necrótico y su velocidad se reduce a la mitad durante 1 turno; si superan, la mitad del daño y sin reducción. Elige hasta dos aliados dentro del área: cada uno recupera 2d8 PV. Las sanguijuelas los evitan a propósito." },
      { nombre: "Terror acechante (Acción adicional, 1/combate)", descripcion: "El maletín flota, sus cierres se abren y algo observa desde dentro. Durante 3 turnos: tiene velocidad de vuelo de 30 pies y flota; ventaja en pruebas de Medicina y en salvaciones de Constitución para mantener la concentración; una vez por turno, cuando daña a alguien con su jeringa, puede curar a un aliado a 30 pies (1d8+4 PV); los enemigos a 10 pies tienen desventaja en pruebas de Percepción basadas en la vista. Al terminar no puede volver a activarlo hasta un descanso largo." }
    ],
    estrategia: "Estricta y aterradora, pero convencida de que salva vidas. «No se mueva. Está empeorando su condición.» «Puede gritar si lo necesita. No afecta al procedimiento.» «¿Ve? Ya está mejorando. Debería darme las gracias.» «Usted no está autorizado para morir.» Abre disparando la jeringa al más peligroso del grupo para cortarle la recuperación. En mitad del combate usa las Sanguijuelas cuando varios enemigos se agrupan, y sostiene a los suyos. Cuando un aliado está a punto de caer, activa el Maletín para robar vitalidad y salvarlo. En la fase final usa Terror acechante para flotar sobre la primera línea y seguir tratando a sus aliados mientras ataca. Funciona mejor acompañada de dos o tres experimentadores débiles: sola aguanta, pero su peligro real es impedir que los jugadores terminen con sus compañeros. Con 4 jugadores de nivel 5 y atributos reforzados, empieza con estos PV y súmale o quítale según cuántos enemigos la acompañen."
  },
  {
    id: "ulis",
    personajeId: "ulis",
    nombre: "Ulis",
    rol: "Élite · Bruto · Cambiaformas",
    tipo: "Humanoide",
    raza: "Ajolote Pequeña / Grande · Cambiaformas",
    nivel: 5,
    pv: 126,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 22, des: 16, con: 20, int: 10, sab: 12, car: 8 },
    notas: [
      "Salvaciones: FUE +9, CON +8. Habilidades: Percepción +4 (pasiva 14), Sigilo +6, Atletismo +9. Competencia +3. Anfibia: respira aire y agua y nada a 40 pies.",
      "Los atributos de arriba son los de su forma de monstruo. En forma de niña tiene FUE 10 (modificador +0) y es de tamaño Pequeño; en forma de monstruo es de tamaño Grande. Los PV, la CA y la regeneración son los mismos en las dos formas.",
      "Tiene una acción y una acción adicional por turno. Transformarse usa la acción adicional.",
      "Concepto: niña ajolote que se transforma a voluntad en un monstruo ajolote grande, sin desgaste aparente."
    ],
    habilidades: [
      { nombre: "Transformación (Acción adicional, a voluntad)", descripcion: "Cambia entre su forma de niña y su forma de monstruo ajolote. Puede hacerlo todas las veces que quiera, sin límite de usos y sin coste: no queda agotada, no pierde PV y no necesita descansar entre un cambio y otro. Conserva los PV que tenga al transformarse." },
      { nombre: "Regeneración de ajolote (Pasiva)", descripcion: "Al inicio de su turno recupera 5 PV si tiene al menos 1 PV. Si recibió daño de fuego o de ácido desde su último turno, no se regenera ese turno." },
      { nombre: "Escurridiza (Pasiva, forma de niña)", descripcion: "Es de tamaño Pequeño: puede atravesar el espacio de criaturas Medianas o mayores y no provoca ataques de oportunidad al moverse." },
      { nombre: "Arañazo (Acción, forma de niña)", descripcion: "+6 al impacto, alcance 5 pies, un objetivo. Daño: 2d6+3 cortante." },
      { nombre: "Piel resbaladiza (Reacción, forma de niña)", descripcion: "Cuando un ataque la impacta, reduce el daño que recibe en 1d10+5." },
      { nombre: "Multiataque (Acción, forma de monstruo)", descripcion: "Realiza un ataque de Mordisco y uno de Coletazo." },
      { nombre: "Mordisco (Acción, forma de monstruo)", descripcion: "+9 al impacto, alcance 10 pies, un objetivo. Daño: 3d8+6 perforante. Un objetivo Mediano o menor queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 17). Mientras sujeta a una criatura no puede morder a otra." },
      { nombre: "Coletazo (Acción, forma de monstruo)", descripcion: "+9 al impacto, alcance 10 pies, un objetivo. Daño: 2d10+6 contundente. El objetivo hace una salvación de Fuerza CD 17 o cae Derribado." },
      { nombre: "Oleada viscosa (Acción, forma de monstruo, Recarga 5–6)", descripcion: "Vomita una oleada de agua y limo en un cono de 15 pies. Las criaturas en el área hacen una salvación de Destreza CD 16: si fallan, reciben 4d6 contundente y son empujados 10 pies; si superan, la mitad del daño y no se mueven." }
    ],
    estrategia: "Habla poco y casi siempre hace lo que Clef le manda. Empieza como niña, se cuela entre los enemigos sin provocar ataques de oportunidad y se transforma en cuanto está pegada al objetivo. Muerde y agarra al más peligroso, derriba con la cola a quien la rodea y usa la Oleada cuando hay varios en el cono. Si se está llevando mucho daño vuelve a ser niña para recortar el golpe con la Piel resbaladiza y se transforma otra vez en su turno, porque cambiar no le cuesta nada. Contra ella funcionan el fuego y el ácido: sin regeneración se queda sin su mejor defensa. Con 4 jugadores de nivel 5 y atributos reforzados, empieza con estos PV y súmale o quítale según cuántos enemigos la acompañen."
  },
  {
    id: "sujeto-rojo",
    imagen: "assets/enemigos/sujeto-rojo.png",
    nombre: "Rojo (Sujeto T)",
    rol: "Élite · Bruto · Regeneración",
    tipo: "Humanoide",
    raza: "Humanoide Mediano · Compuesto de sangre de troll · Caótico neutral",
    nivel: 6,
    pv: 140,
    ca: 15,
    velocidad: "40 pies",
    stats: { fue: 20, des: 16, con: 20, int: 8, sab: 10, car: 14 },
    notas: [
      "Salvaciones: FUE +8, CON +8. Habilidades: Atletismo +8, Percepción +3, Intimidación +5. Percepción pasiva 13. Competencia +3.",
      "Resistencia al daño necrótico. Inmunidad al estado Dormido y a cualquier efecto de sueño, mágico o de sedantes (el conjuro Sueño, canciones de cuna, dardos tranquilizantes, gas somnífero). Visión en la oscuridad 60 pies.",
      "Tiene una acción y una acción adicional por turno. No usa dos veces en el mismo turno una habilidad con recarga.",
      "Enfoque de estudio: regeneración. El compuesto de troll hace que su cuerpo se reconstruya solo; el Nigredo hace que se reconstruya mal, más rápido y con más cosas.",
      "Es un chico del laboratorio que no entiende que lo que hace hace daño. Para él es un juego contra Morado, y los demás son el escenario."
    ],
    habilidades: [
      { nombre: "Regeneración de troll (Pasiva)", descripcion: "Al inicio de su turno recupera 10 PV si tiene al menos 1 PV. Si desde su último turno recibió daño de fuego, ácido o radiante, no se regenera ese turno." },
      { nombre: "Rebrote (Pasiva, 1/combate)", descripcion: "Cuando queda a 0 PV y no recibió fuego, ácido ni radiante desde su último turno, no cae: al inicio de su siguiente turno se levanta con 25 PV y deja un Resto Palpitante en el sitio donde cayó. Si el golpe que lo derribó fue de fuego, ácido o radiante, muere." },
      { nombre: "Sangre sin sueño (Pasiva)", descripcion: "Los compuestos del laboratorio le quitaron el sueño: es inmune al estado Dormido y a cualquier efecto de sueño, sea magia o sedante, y no se duerme aunque esté agotado. Tiene ventaja en las salvaciones contra conjuros y otros efectos mágicos que le causen un estado (Hechizado, Asustado, Paralizado, Aturdido, Cegado o Restringido)." },
      { nombre: "Rivalidad (Pasiva)", descripcion: "Al inicio de su turno, si Morado está consciente a 60 pies o menos, se mueve hacia él y lo ataca antes que a nadie. Solo ataca a otra criatura si alguien le hizo daño desde su último turno, o si Morado está fuera de su alcance y no puede llegar a él." },
      { nombre: "Daño colateral (Pasiva)", descripcion: "Cuando Rojo o Morado golpean al otro, todas las criaturas a 10 pies del objetivo (menos ellos dos) hacen una salvación de Destreza CD 14 o reciben 2d6 contundente por los escombros y la onda del golpe. Una vez por ronda." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques, que pueden ser de Puñetazo o uno de Puñetazo y uno de Mordisco." },
      { nombre: "Puñetazo desgarrado (Acción)", descripcion: "+8 al impacto, alcance 5 pies, un objetivo. Daño: 2d6+5 contundente más 1d6 necrótico." },
      { nombre: "Mordisco (Acción)", descripcion: "+8 al impacto, alcance 5 pies, un objetivo. Daño: 2d8+5 perforante. Si el objetivo ya estaba herido, queda Sangrando: recibe 1d6 necrótico al inicio de cada uno de sus turnos hasta que alguien le dedique una acción para detener la hemorragia (Medicina CD 13) o reciba curación." },
      { nombre: "Brazo arrancado (Acción adicional, 1/turno)", descripcion: "Se arranca un brazo y lo lanza a un punto a 30 pies. Pierde 10 PV (no puede bajar de 1 por esto). Las criaturas a 5 pies del punto hacen una salvación de Destreza CD 14 o reciben 2d8+5 contundente. El brazo queda como un Resto Palpitante (CA 10, 10 PV, no se mueve) que al inicio de cada turno de Rojo hace un ataque a una criatura adyacente (+8, 1d6+3 contundente) hasta que se destruya. El brazo le vuelve a crecer en cuanto se regenera." }
    ],
    estrategia: "«¡Te gané! ¡Te gané otra vez! ¿Ves? ¿Viste lo que hice?» Se lanza contra Morado en cuanto lo ve y se olvida del resto: la gente alrededor recibe los escombros, no los golpes. Usa el Brazo arrancado para cubrir distancia o cuando alguien le hace daño. Cuando los jugadores lo hieren, deja de perseguir a Morado y se ríe, porque cree que ahora hay tres jugando. Cae y se levanta una vez. Contra él funcionan el fuego, el ácido y la luz: sin regeneración ni Rebrote es un bruto de 140 PV. Darian lo pone de rodillas con Golpe Cauterizante, que además impide los Restos Palpitantes. Torvrena puede sujetarlo con arpones y trampas, y entonces Rojo se queda sin salir a buscar a Morado. Con 4 jugadores de nivel 6 más Darian y Torvrena, empieza con estos PV; si el grupo es menor, quita 20 de cada uno."
  },
  {
    id: "sujeto-morado",
    imagen: "assets/enemigos/sujeto-morado.png",
    nombre: "Morado (Sujeto O)",
    rol: "Élite · Tanque · Aguante",
    tipo: "Humanoide",
    raza: "Humanoide Mediano · Compuesto de sangre de orco · Caótico neutral",
    nivel: 6,
    pv: 150,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 22, des: 12, con: 22, int: 8, sab: 10, car: 12 },
    notas: [
      "Salvaciones: FUE +9, CON +9. Habilidades: Atletismo +9, Percepción +3, Intimidación +4. Percepción pasiva 13. Competencia +3.",
      "Resistencia al daño necrótico. Inmunidad al estado Dormido y a cualquier efecto de sueño, mágico o de sedantes (el conjuro Sueño, canciones de cuna, dardos tranquilizantes, gas somnífero). Visión en la oscuridad 60 pies.",
      "Tiene una acción y una acción adicional por turno. No usa dos veces en el mismo turno una habilidad con recarga.",
      "Enfoque de estudio: inmortalidad. El compuesto de orco hace que su cuerpo se niegue a caer; el Nigredo lo recorre en forma de descargas moradas que le salen por las venas.",
      "Es el otro chico del laboratorio. Tampoco entiende que lo que hace hace daño. Para él es un juego contra Rojo, y los demás son el escenario."
    ],
    habilidades: [
      { nombre: "Aguante de orco (Pasiva, 1/combate)", descripcion: "Cuando un ataque o efecto lo dejaría a 0 PV, queda en cambio a 1 PV y obtiene 25 PV temporales. Si el golpe fue de daño radiante, no funciona." },
      { nombre: "Sangre que cierra (Pasiva)", descripcion: "Al inicio de su turno, si tiene menos de la mitad de sus PV, recupera 8 PV. No funciona si desde su último turno recibió daño de fuego o radiante." },
      { nombre: "Furia de orco (Pasiva)", descripcion: "Mientras tenga menos de la mitad de sus PV, sus ataques cuerpo a cuerpo infligen 1d6 de daño adicional y tiene ventaja en salvaciones de Constitución." },
      { nombre: "Sangre sin sueño (Pasiva)", descripcion: "Los compuestos del laboratorio le quitaron el sueño: es inmune al estado Dormido y a cualquier efecto de sueño, sea magia o sedante, y no se duerme aunque esté agotado. Tiene ventaja en las salvaciones contra conjuros y otros efectos mágicos que le causen un estado (Hechizado, Asustado, Paralizado, Aturdido, Cegado o Restringido)." },
      { nombre: "Rivalidad (Pasiva)", descripcion: "Al inicio de su turno, si Rojo está consciente a 60 pies o menos, se mueve hacia él y lo ataca antes que a nadie. Solo ataca a otra criatura si alguien le hizo daño desde su último turno, o si Rojo está fuera de su alcance y no puede llegar a él." },
      { nombre: "Daño colateral (Pasiva)", descripcion: "Cuando Rojo o Morado golpean al otro, todas las criaturas a 10 pies del objetivo (menos ellos dos) hacen una salvación de Destreza CD 14 o reciben 2d6 contundente por los escombros y la onda del golpe. Una vez por ronda." },
      { nombre: "Agresivo (Acción adicional)", descripcion: "Se mueve hasta su velocidad hacia una criatura hostil que pueda ver." },
      { nombre: "Multiataque (Acción)", descripcion: "Realiza dos ataques de Puño de piedra." },
      { nombre: "Puño de piedra (Acción)", descripcion: "+9 al impacto, alcance 5 pies, un objetivo. Daño: 2d8+6 contundente. Un objetivo Grande o menor hace una salvación de Fuerza CD 17 o es empujado 10 pies." },
      { nombre: "Descarga de Nigredo (Acción, Recarga 5–6)", descripcion: "Las venas se le iluminan y suelta una descarga morada en una línea de 40 pies de largo y 5 de ancho. Cada criatura en ella hace una salvación de Destreza CD 15: 5d8 necrótico (mitad si supera). Quien quede a 0 PV por esta descarga no puede estabilizarse con una prueba de Medicina; solo la curación mágica o una poción de curación lo salva." }
    ],
    estrategia: "«¡Esta vez no te voy a dejar! ¡Aguanta!» Va directo a por Rojo y lo aguanta casi todo con su Aguante de orco. No esquiva ni se cubre: se planta y golpea. Usa la Descarga de Nigredo cuando Rojo y varios jugadores quedan alineados. Cuanto más herido está, más peligroso se pone y más se ríe. Contra él funcionan el fuego y la luz, que le cortan la Sangre que cierra y el Aguante. Si Rojo cae de verdad, Morado se queda quieto un turno entero, sin acción, mirando el sitio donde estaba (el juego ya no tiene con quién jugarse). Con 4 jugadores de nivel 6 más Darian y Torvrena, empieza con estos PV; si el grupo es menor, quita 20 de cada uno."
  },
  {
    id: "viktor-reanimado",
    imagen: "assets/enemigos/viktor.png",
    nombre: "Viktor, el Reanimado",
    rol: "Jefe · Aguante · Descargas",
    tipo: "Monstruosidad",
    raza: "Reanimado Grande · Neutral",
    nivel: 6,
    pv: 320,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 24, des: 12, con: 22, int: 10, sab: 12, car: 8 },
    notas: [
      "Salvaciones: FUE +10, CON +9. Percepción pasiva 11. Competencia +3. +10 al impacto y CD 17 en sus habilidades.",
      "Resistencia al daño necrótico. Inmunidad al daño eléctrico y de veneno, y a los estados envenenado y asustado. Visión en la oscuridad 60 pies.",
      "Tiene una acción y una acción adicional por turno. No usa dos veces en el mismo turno una habilidad con recarga.",
      "Empieza la escena sin despertar. Despierta cuando el Ensamblaje llega a 6 (ver la escena). Cada Cable del tanque que los jugadores corten antes de que despierte le quita un rasgo: el primero Arranque, el segundo la onda y 50 PV de Reanimación eléctrica, el tercero Batería de dolor.",
      "Despierta sin memoria y sin saber dónde está. Su primer turno ataca a lo más cercano que se mueva."
    ],
    habilidades: [
      { nombre: "Dedos en ráfaga (Pasiva)", descripcion: "Empieza cada combate haciendo 2 uñas en su Multiataque. Gana 1 uña más por cada turno consecutivo que termina sin haberse movido, hasta un máximo de 4. Si se mueve, vuelve a 2." },
      { nombre: "Multiataque (Acción)", descripcion: "Lanza tantas uñas como tenga. Cada uña puede ir a un objetivo distinto." },
      { nombre: "Uña eléctrica (Acción)", descripcion: "Se arranca una uña de los dedos y la lanza, cargada de corriente. +10 al impacto, alcance 60/120 pies, un objetivo. Daño: 2d8+4 perforante más 1d8 eléctrico. Con desventaja si el objetivo está a más de 60 pies. Las uñas le vuelven a crecer enseguida." },
      { nombre: "Batería de dolor (Pasiva)", descripcion: "Gana 1 carga por cada 25 PV de daño que recibe (guarda el resto). Con 4 cargas o más puede usar Descarga de dolor. No pierde las cargas si no las usa." },
      { nombre: "Descarga de dolor (Acción adicional, 4 cargas)", descripcion: "Gasta 4 cargas y lanza rayos contra hasta tres criaturas distintas que vea a 40 pies. Cada una hace una salvación de Destreza CD 17 o recibe 4d10 de daño eléctrico (mitad si supera). Las criaturas sobre charcos de fluido tienen desventaja en la salvación." },
      { nombre: "Arranque (Acción adicional, 2/combate)", descripcion: "Se da un golpe de corriente a sí mismo. Pierde 15 PV y hasta el final de su siguiente turno tiene +10 pies de velocidad, ventaja en salvaciones contra efectos que lo ralenticen o lo inmovilicen, y recupera 10 PV al inicio de su turno. El daño cuenta para su Batería de dolor." },
      { nombre: "Aura de sufrimiento (Acción, Recarga 5–6)", descripcion: "Canaliza durante hasta 3 turnos suyos un aura de 20 pies. Las criaturas que empiecen su turno dentro hacen una salvación de Constitución CD 17: 2d8 eléctrico el primer turno, 3d8 el segundo y 4d8 el tercero (mitad si superan), y su velocidad se reduce a la mitad. Viktor recibe 10, 15 y 20 de daño en esos turnos, que no se puede reducir. Mientras la canaliza no puede usar la Uña eléctrica ni moverse más de 10 pies. Termina si queda Aturdido, Incapacitado o a 0 PV." },
      { nombre: "Cosido sin remedio (2/combate)", descripcion: "Cuando falla una salvación, puede elegir superarla." },
      { nombre: "Reanimación eléctrica (Pasiva, 1/combate)", descripcion: "Cuando queda a 0 PV no cae. Libera una onda y las criaturas a 15 pies hacen una salvación de Fuerza CD 17 o tienen velocidad 0 hasta el final de su siguiente turno. Al final de esa ronda se levanta con 100 PV y suelta una descarga de 20 pies: Constitución CD 17 o 4d8 eléctrico y quedan Aturdidas hasta el final de su siguiente turno (si superan, la mitad y sin aturdir). No funciona si la Bobina madre está destruida." },
      { nombre: "Sobrecarga (Pasiva)", descripcion: "Mientras le queden la mitad de sus PV o menos, la Uña eléctrica hace 1d8 eléctrico adicional y la Descarga de dolor solo pide 3 cargas." }
    ],
    estrategia: "Despierta confundido y dispara a lo que se mueve, sin distinguir a nadie. Después se coloca en un punto con vista a todo el cuarto y se queda quieto para que Dedos en ráfaga llegue a 4 uñas. Usa la Descarga de dolor en cuanto tiene cargas, sobre todo si tres o más jugadores están a la vista. Abre el Aura de sufrimiento cuando el grupo se le acerca a pegarle, porque se hace daño a sí mismo y eso alimenta su Batería. Contra él funciona el daño repartido en el tiempo antes que un solo golpe grande: las cargas se acumulan con lo que pierde. Cortar los Cables del tanque antes de que despierte y destruir la Bobina madre le quitan sus mejores trucos. Con 4 jugadores de nivel 6 más Darian y Torvrena empieza con estos PV. Si el grupo es menor, quítale 40 PV por cada miembro que falte."
  },
  {
    id: "doctor-ayudante",
    nombre: "Doctor ayudante",
    rol: "Soporte · Ensamblaje",
    tipo: "Humanoide",
    raza: "Humano · Neutral",
    nivel: 4,
    pv: 45,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 8, des: 14, con: 12, int: 16, sab: 12, car: 10 },
    notas: [
      "Salvaciones: INT +5, SAB +3. Habilidades: Medicina +5, Arcanos +5. Percepción pasiva 11. Competencia +3.",
      "En la escena de Viktor hay dos. No se mueven de la consola del tanque mientras Viktor esté sin despertar.",
      "Tiene una acción y una acción adicional por turno."
    ],
    habilidades: [
      { nombre: "Conectar (Acción)", descripcion: "Si está a 5 pies de la consola del tanque o de la Bobina madre, suma 1 al Ensamblaje. Si no lo hace en su turno, el Ensamblaje no sube por él." },
      { nombre: "Estabilizar (Acción adicional)", descripcion: "Mientras Viktor esté sin despertar, le devuelve 15 PV si estaban por debajo de su máximo. Cuando ya despertó, lo toca a 5 pies y le da 5 PV temporales." },
      { nombre: "Escalpelo (Acción)", descripcion: "+5 al impacto, alcance 5 pies, un objetivo. Daño: 1d6+3 cortante." },
      { nombre: "¡Está vivo! ¡Fuera! (Reacción)", descripcion: "Cuando Viktor despierta o cuando queda a 15 PV o menos, se mueve hasta su velocidad hacia la salida sin provocar ataques de oportunidad y deja de ser un objetivo para el resto del combate." }
    ],
    estrategia: "Trabaja sin mirar a nadie. Prefiere terminar el ensamblaje antes que defenderse, y se queja de que lo interrumpan. Si le pegan sigue conectando cables hasta que se lo impidan. Huye en cuanto Viktor despierta."
  },
  {
    id: "dexter-bondrewd",
    nombre: "Dexter Bondrewd",
    rol: "Jefe final · Control · Inmortalidad",
    tipo: "Humanoide",
    raza: "Humano · Científico · Legal malvado",
    nivel: 7,
    pv: 380,
    ca: 18,
    velocidad: "30 pies",
    stats: { fue: 12, des: 16, con: 20, int: 22, sab: 18, car: 20 },
    notas: [
      "Salvaciones: INT +10, SAB +8, CON +9. Habilidades: Medicina +10, Arcanos +10, Perspicacia +8, Persuasión +9. Percepción pasiva 14. Competencia +4. +11 al impacto y CD 18 en sus habilidades.",
      "Resistencia al daño necrótico. Inmunidad al veneno y a los estados asustado y hechizado. Ventaja en las salvaciones contra conjuros y otros efectos mágicos.",
      "Resistencia legendaria (3/combate): cuando falla una salvación, puede elegir superarla.",
      "Tiene una acción y una acción adicional por turno, y 3 acciones legendarias por ronda (las usa al final del turno de otra criatura, una sola a la vez).",
      "Lleva una bandolera con tres cartuchos de Nigredo. Mientras los conserve, no puede morir (ver Cartuchos de Nigredo).",
      "Trata a los jugadores con una cortesía tranquila, como a pacientes. No se altera aunque el combate vaya mal."
    ],
    habilidades: [
      { nombre: "Multiataque (Acción)", descripcion: "Realiza tres ataques de Mano de Umbra. Cada ataque puede ir a un objetivo distinto." },
      { nombre: "Mano de Umbra (Acción)", descripcion: "Un brazo largo y oscuro sale de su manga. +11 al impacto, alcance 20 pies, un objetivo. Daño: 2d8+5 contundente más 1d8 necrótico. Un objetivo Mediano o menor queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 18). Puede mantener hasta tres criaturas Agarradas a la vez, una por Mano. Cada Mano tiene CA 16 y 30 PV. Si se destruye, suelta a la criatura y vuelve a crecer al inicio del siguiente turno de Dexter. El daño a una Mano no afecta a los PV de Dexter." },
      { nombre: "Cobertura viva (Reacción)", descripcion: "Cuando una criatura lo ataca a distancia o cuerpo a cuerpo mientras tiene a una criatura Agarrada, el ataque va contra la criatura Agarrada en lugar de contra él." },
      { nombre: "Ascender a la Estrella Matutina (Acción, Recarga 5–6)", descripcion: "Apunta con la palma y dispara un rayo de aniquilación en una línea de 90 pies de largo y 10 de ancho. Cada criatura en ella hace una salvación de Destreza CD 18 o recibe 7d10 de daño de fuerza (mitad si supera). Los objetos y estructuras no mágicos de la línea quedan destruidos." },
      { nombre: "Cartuchos de Nigredo (Pasiva, 3 cartuchos)", descripcion: "Cuando queda a 0 PV, consume uno sin gastar acción: no cae y recupera 80 PV, y una onda de Nigredo sale de él en 20 pies. Las criaturas en el área hacen una salvación de Constitución CD 18 o reciben 4d8 de daño necrótico y no recuperan PV hasta el final del siguiente turno de Dexter (mitad y sin esa pérdida si superan). Cuando se agotan los tres cartuchos, el siguiente 0 PV lo mata. Una criatura a 5 pies de él puede, como acción, hacer una prueba de Atletismo o Juego de manos contra CD 18 para arrancarle un cartucho de la bandolera. Con ventaja si Dexter está Agarrado o Restringido. Ese cartucho ya no puede usarlo." },
      { nombre: "Regeneración de laboratorio (Pasiva)", descripcion: "Al inicio de su turno recupera 10 PV si tiene al menos 1 PV. Si desde su último turno recibió daño de fuego, ácido o radiante, no se regenera ese turno." },
      { nombre: "Mente fría (Pasiva)", descripcion: "No puede ser sorprendido y siempre sabe cuántos aliados le quedan cerca. Los efectos que lo obliguen a moverse contra su voluntad lo mueven la mitad." },
      { nombre: "Mano rápida (Acción legendaria, cuesta 1)", descripcion: "Realiza un ataque de Mano de Umbra." },
      { nombre: "Paso de sombra (Acción legendaria, cuesta 1)", descripcion: "Se mueve hasta 20 pies sin provocar ataques de oportunidad. Las criaturas Agarradas por él se mueven con él." },
      { nombre: "Cartucho de reserva (Acción legendaria, cuesta 2)", descripcion: "Gasta un cartucho de Nigredo sin esperar a caer y recupera 40 PV. Solo puede hacerlo si le queda al menos uno, y entonces se pierde ese cartucho." }
    ],
    estrategia: "«Pasen. No toquen nada. Cada cosa aquí tiene su lugar.» Empieza en el centro de la sala sin moverse y deja que los jugadores se acerquen. Abre con el rayo si tres o más están en línea. Usa las Manos para agarrar a los que más daño hacen y los pone delante como cobertura. Concentra las Manos en un blanco y las demás en otro, así nadie escapa de todo. Tarda en gastar un cartucho, porque confía en poder terminar el combate antes. Con el primer cartucho consumido deja de hablar. Contra él funciona el fuego, el ácido y la luz, que le cortan la regeneración. Darian con Golpe Cauterizante le impide curarse. Torvrena puede sujetarlo con arpones y trampas, y entonces cualquiera puede arrancarle un cartucho con ventaja. Destruir las Manos no le hace daño, pero libera a los agarrados y le obliga a perder tiempo. Con 4 jugadores de nivel 6 más Darian y Torvrena empieza con estos PV. Si el grupo es menor, quítale 40 PV por cada miembro que falte."
  },
  {
    id: "elemental-oscuridad",
    imagen: "assets/enemigos/elemental-oscuridad.png",
    nombre: "Elemental menor de oscuridad",
    rol: "Jefe final de la Grieta · Control · Tres fases",
    tipo: "Elemental",
    raza: "Elemental menor de oscuridad",
    nivel: 12,
    pv: 650,
    ca: 19,
    iniciativa: "+8",
    velocidad: "40 pies, levita 40 pies",
    stats: { fue: 22, des: 20, con: 24, int: 18, sab: 22, car: 24 },
    notas: [
      "Salvaciones: DES +11, CON +13, SAB +12, CAR +13. Percepción +12, pasiva 22. Competencia +6. +12 al impacto y CD 19 en sus habilidades.",
      "Resistencia al daño necrótico, al frío y al daño contundente, cortante y perforante de ataques no mágicos. Inmunidad al veneno y a los estados asustado, hechizado, envenenado y derribado. Vulnerabilidad al daño radiante.",
      "Resistencia legendaria (3/combate): cuando falla una salvación, puede elegir superarla.",
      "Cada turno tiene una acción, una acción adicional y una reacción. Tiene 3 acciones legendarias por ronda, que usa al final del turno de otra criatura. Desde la fase 2 actúa también en la cuenta 20 de iniciativa con Grieta.",
      "Fases: la fase 1 va de 650 a 431 PV, la fase 2 de 430 a 216 y la fase 3 de 215 a 0. Cambia de fase en cuanto cruza el umbral, aunque sea en mitad de un turno. Al cambiar recupera la recarga de Rayo.",
      "Anclas: en el escenario hay tres anclas. Una criatura a 5 pies de una puede usar su acción y hacer una prueba CD 17 de Arcanos, Atletismo o Religión para activarla. La primera que se active le quita Forma, la segunda Paso y la tercera Cambio y Trueque, hasta el final del combate. Cada vez que se activa una, recibe 30 de daño de fuerza y queda Expuesto hasta el final de su siguiente turno: pierde sus resistencias.",
      "En el tablero: la Grieta de la página hace sus alteraciones (Giro, Volteo, Contracción, Fractura e Intercambio con dos fichas seleccionadas) y los intercambios de estadísticas (Cambio es el nivel 1, Trueque el nivel 3, con las dos fichas seleccionadas). Los indicadores de fase, forma, carga y expuesto se ponen desde Estados.",
      "Al llegar a 0 PV se deshace. Lo que la Grieta alteró con él se deshace también: el DJ recompone el mapa y restaura las estadísticas desde el panel de la Grieta."
    ],
    habilidades: [
      { nombre: "Oscuridad (Pasiva)", descripcion: "Emite oscuridad mágica en un radio de 30 pies que se mueve con él. Dentro, la luz no mágica se apaga y las criaturas sin visión verdadera no ven más allá de 5 pies. Él ve con normalidad. Un conjuro de luz de nivel 3 o superior disipa la oscuridad hasta el inicio de su siguiente turno." },
      { nombre: "Hambre (Pasiva)", descripcion: "Cuando una criatura cae a 0 PV dentro de su oscuridad, recupera 20 PV. Como mucho dos veces por ronda." },
      { nombre: "Multiataque (Acción)", descripcion: "Hace tres ataques de Garra. Puede cambiar uno de ellos por Sombras." },
      { nombre: "Garra (Acción)", descripcion: "+12 al impacto, alcance 15 pies, un objetivo. Daño: 2d10+6 contundente. Además inflige 2d6 de daño necrótico adicional. Puede empujar al objetivo hasta 10 pies." },
      { nombre: "Sombras (Acción)", descripcion: "Hasta cuatro criaturas que vea a 60 pies o menos hacen una salvación de Fuerza CD 19. Daño: 3d8 necrótico, la mitad si la superan. Las que fallan quedan Apresadas por su propia sombra hasta el final del siguiente turno del elemental (escapan con una prueba de Fuerza o Acrobacias CD 19)." },
      { nombre: "Rayo (Acción, Recarga 5-6)", descripcion: "Línea de 90 pies de largo y 10 de ancho. Cada criatura en ella hace una salvación de Destreza CD 19. Daño: 10d8 fuerza, la mitad si la supera." },
      { nombre: "Forma (Bonus)", descripcion: "Elige una forma que le dura hasta el inicio de su siguiente turno. Intangible: atraviesa criaturas y objetos, y tiene resistencia a todo el daño salvo el radiante y el de fuerza. Densa: su Garra hace 2d10 de daño más y nada puede moverlo. Extensa: el alcance de su Garra pasa a 30 pies. Solo tiene una a la vez." },
      { nombre: "Paso (Bonus)", descripcion: "Se teletransporta hasta 60 pies a un espacio que vea dentro de oscuridad o penumbra. No provoca ataques de oportunidad." },
      { nombre: "Represalia (Reacción)", descripcion: "Cuando una criatura falla un ataque cuerpo a cuerpo contra él, hace un ataque de Garra contra ella." },
      { nombre: "Desvío (Reacción)", descripcion: "Cuando una criatura a 60 pies o menos se teletransporta, el elemental elige dónde aparece, a 30 pies o menos del punto que ella había elegido." },
      { nombre: "Acciones legendarias (3 por ronda)", descripcion: "Garra (cuesta 1). Paso (cuesta 1). Intercambio (cuesta 2): dos criaturas que vea a 120 pies o menos cambian de sitio; cada una puede hacer una salvación de Carisma CD 19 y, si alguna la supera, no pasa nada. Empuje (cuesta 2): mueve a una criatura que vea a 60 pies o menos hasta 30 pies, a un espacio libre que él elija; una salvación de Fuerza CD 19 lo evita." },
      { nombre: "Aislar (Fase 1, Acción, 1/combate)", descripcion: "Tres criaturas que vea hacen una salvación de Sabiduría CD 19. Las que fallan desaparecen de la vista de sus aliados hasta el inicio del siguiente turno del elemental: nadie puede verlas, curarlas ni ayudarlas. Él sí las ve y puede atacarlas." },
      { nombre: "Grieta (Fase 2, cuenta 20 de iniciativa)", descripcion: "Elige una alteración del escenario, distinta de la de la ronda anterior. Giro: todo el escenario gira 90 grados alrededor de su centro, con las criaturas encima. Volteo: el escenario se voltea de un lado a otro. Contracción: el escenario se encoge y todas las criaturas quedan más cerca de él. Pliegue: dos puntos que elija a 120 pies o menos quedan conectados hasta la siguiente ronda, y entrar en uno lleva al otro." },
      { nombre: "Cambio (Fase 2, Acción)", descripcion: "Dos criaturas que vea a 60 pies o menos hacen una salvación de Carisma CD 19. Si las dos fallan, intercambian su Fuerza, su Destreza o su Constitución, la que él elija. Todo lo que sale de esa característica cambia con ella. Dura hasta que él use Cambio otra vez o muera." },
      { nombre: "Colapso (Fase 2, Acción, Recarga 6)", descripcion: "Esfera de 25 pies centrada en un punto a 90 pies o menos. Cada criatura dentro hace una salvación de Fuerza CD 19. Daño: 6d10 fuerza, la mitad si la supera. Las que fallan son arrastradas al centro y quedan Derribadas." },
      { nombre: "Grieta doble (Fase 3, cuenta 20 de iniciativa)", descripcion: "Hace dos alteraciones de Grieta por ronda en vez de una, y suma Fractura: el escenario se parte en secciones que cambian de sitio, con las criaturas que estén encima de cada una." },
      { nombre: "Trueque (Fase 3, Acción, Recarga 5-6)", descripcion: "Dos criaturas que vea a 60 pies o menos hacen una salvación de Carisma CD 19. Si las dos fallan, intercambian todas sus características, su CA, su velocidad y su iniciativa. Dura hasta que él muera." },
      { nombre: "Eclipse (Fase 3, Acción, Recarga 5-6)", descripcion: "Cada criatura a 60 pies o menos de él hace una salvación de Constitución CD 19. Daño: 8d10 necrótico, la mitad si la supera. Las que fallan quedan Cegadas hasta el final de su siguiente turno." },
      { nombre: "Gravedad (Fase 3, acción legendaria, cuesta 3)", descripcion: "Todas las criaturas a 60 pies o menos son empujadas 20 pies en la dirección que elija. Una salvación de Fuerza CD 19 las deja en su sitio, con ventaja si están sujetas a algo." }
    ],
    estrategia: "En la fase 1 tantea al grupo. Reparte los golpes, usa Sombras contra los que van juntos y Paso para no quedar rodeado. Guarda Aislar para cuando el grupo se cure entre sí. En la fase 2 rompe las formaciones con Intercambio, Empuje y Grieta, y usa Cambio contra quien depende de una sola característica. En la fase 3 lo usa todo. Lanza Eclipse cuando tenga a tres o más a 60 pies. No remata a un caído si hay otro objetivo en pie, salvo para alimentar Hambre. Va primero a por quien intenta activar un ancla. Con los cinco protagonistas de nivel 6 más Dexter, Darian, Gruvok y Torvrena empieza con estos PV. Si el grupo es menor, quítale 50 PV por cada miembro que falte."
  },
  {
    id: "lito",
    imagen: "assets/enemigos/lito.png",
    nombre: "Lito",
    rol: "Capataz · Líder",
    tipo: "Humanoide",
    raza: "Hombre bestia (loro)",
    nivel: 4,
    pv: 70,
    ca: 15,
    velocidad: "30 pies, vuelo corto 20 pies",
    stats: { fue: 20, des: 14, con: 14, int: 12, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Machete (Acción)", descripcion: "+7 al impacto, alcance 5 pies. Daño: 2d6+5 cortante." },
      { nombre: "Orden (Acción adicional)", descripcion: "Un aliado a 30 pies hace un ataque como reacción." },
      { nombre: "Eco (Reacción)", descripcion: "Repite una frase suya o ajena. Quien la oye tiene ventaja en Engaño contra quien la dijo hasta el final de su siguiente turno." },
      { nombre: "Cobrar (Pasiva)", descripcion: "Cuando baja de la mitad de sus PV ofrece dinero al grupo para que paren. Si aceptan, deja de combatir." },
      { nombre: "Vuelo corto (Pasiva)", descripcion: "Puede volar 20 pies por turno, pero no puede subir más de 10 pies del suelo." }
    ],
    estrategia: "Da órdenes y deja pelear a los demás. Capataz del Puesto desde que Hargo se negó a seguir. Le vendió a Verdam el nombre de Ulf y lo cuenta a cambio de algo. Repite las órdenes dos veces y casi nunca grita."
  },
  {
    id: "fenn",
    imagen: "assets/enemigos/fenn.png",
    nombre: "Fenn",
    rol: "Contable · Controlador",
    tipo: "Humanoide",
    raza: "Elfo",
    nivel: 3,
    pv: 36,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 10, des: 14, con: 12, int: 16, sab: 12, car: 12 },
    notas: [
      "Elfo con prótesis de metal en la nariz y un cigarro siempre encendido."
    ],
    habilidades: [
      { nombre: "Daga (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d4+3 perforante." },
      { nombre: "Frasco (Acción)", descripcion: "Arroja Nigredo a un punto a 30 pies, radio 5 pies. Salvación de Destreza CD 13: 2d6 necrótico, la mitad si la supera. Las criaturas que fallan no recuperan PV hasta el inicio de su siguiente turno." },
      { nombre: "Humo (Acción adicional)", descripcion: "Crea ocultamiento ligero en 10 pies de radio hasta el inicio de su siguiente turno." },
      { nombre: "Cuentas (Pasiva)", descripcion: "Su libreta anota cada entrega de la Cofradía. Una va al norte, para unos científicos que pagan sin preguntar (guiño al Instituto Vesalio). Otra va al Géiser: una pequeña con cuernos, pagada por adelantado." }
    ],
    estrategia: "Prefiere huir con la libreta antes que pelear. Lanza el Frasco a quien intenta curar y usa el Humo para retirarse."
  },
  {
    id: "pico",
    imagen: "assets/enemigos/pico.png",
    nombre: "Pico",
    rol: "Armero · Vendedor",
    tipo: "Humanoide",
    raza: "Goblin",
    nivel: 2,
    pv: 30,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 8, des: 16, con: 12, int: 12, sab: 10, car: 14 },
    habilidades: [
      { nombre: "Pistola (Acción)", descripcion: "+5 al impacto, alcance 30 pies. Daño: 1d10+2 perforante. Un solo disparo por combate; recargar cuesta una acción." },
      { nombre: "Trato (Pasiva)", descripcion: "Si lo atrapan, ofrece información o un arma a cambio de salir libre." },
      { nombre: "Escurridizo (Acción adicional)", descripcion: "Se Esconde o se Retira." }
    ],
    estrategia: "Vende armas a todos y no toma partido. Le vendió a Verdam flechas de punta ancha, trampas de acero y cuerda de arco nueve días antes del ataque a Brurland. Si lo dejan vivo, reaparece con un contrato."
  },
  {
    id: "rusk",
    imagen: "assets/enemigos/rusk.png",
    nombre: "Rusk",
    rol: "Pistolero · Francotirador",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 4,
    pv: 42,
    ca: 14,
    velocidad: "30 pies",
    stats: { fue: 10, des: 16, con: 12, int: 10, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Disparo (Acción)", descripcion: "+6 al impacto, alcance 60 pies. Daño: 2d8+3 perforante." },
      { nombre: "Punto (Acción adicional)", descripcion: "Apunta. Su siguiente ataque tiene ventaja." },
      { nombre: "Rápido (Pasiva)", descripcion: "Ventaja en las tiradas de iniciativa." },
      { nombre: "Desenfundar (Reacción)", descripcion: "Cuando una criatura entra en un radio de 30 pies, dispara contra ella." }
    ],
    estrategia: "Se coloca lejos y dispara al que parece más débil. Apunta antes de cada tiro importante."
  },
  {
    id: "pell",
    imagen: "assets/enemigos/pell.png",
    nombre: "Pell",
    rol: "Defensor",
    tipo: "Humanoide",
    raza: "Gnomo",
    nivel: 3,
    pv: 33,
    ca: 17,
    velocidad: "25 pies",
    stats: { fue: 12, des: 12, con: 14, int: 10, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Puñal (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d6+3 perforante." },
      { nombre: "Escudo (Reacción)", descripcion: "Concede +2 a la CA a él y a un aliado adyacente contra un ataque." },
      { nombre: "Terco (Pasiva)", descripcion: "No puede ser empujado ni derribado." }
    ],
    estrategia: "Se pone delante de quien manda y no se mueve. Si Lito cae, se rinde."
  },
  {
    id: "marga",
    imagen: "assets/enemigos/marga.png",
    nombre: "Marga",
    rol: "Carcelera · Control",
    tipo: "Humanoide",
    raza: "Hombre bestia (cerdo)",
    nivel: 4,
    pv: 48,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 16, des: 10, con: 14, int: 8, sab: 10, car: 10 },
    habilidades: [
      { nombre: "Cadena (Acción)", descripcion: "+5 al impacto, alcance 10 pies. Daño: 1d8+3 contundente. El objetivo queda Agarrado (escapa con una prueba de Fuerza o Acrobacias CD 13)." },
      { nombre: "Llaves (Pasiva)", descripcion: "Abre todas las celdas y jaulas del Puesto." },
      { nombre: "Silbato (Acción adicional)", descripcion: "Llegan 1d4 guardias del Puesto dos turnos después." }
    ],
    estrategia: "Agarra al más ágil y silba cuando se complica la pelea."
  },
  {
    id: "tano",
    imagen: "assets/enemigos/tano.png",
    nombre: "Tano",
    rol: "Músculo · Tanque",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 4,
    pv: 45,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 16, des: 10, con: 16, int: 8, sab: 10, car: 8 },
    habilidades: [
      { nombre: "Puño (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d10+3 contundente." },
      { nombre: "Empujón (Acción)", descripcion: "El golpe empuja al objetivo 10 pies si este falla una salvación de Fuerza CD 13." },
      { nombre: "Callado (Pasiva)", descripcion: "Es inmune a Asustado y a las pruebas de Intimidación." },
      { nombre: "Pose (Reacción)", descripcion: "Tiene resistencia al primer daño que recibe cada ronda." }
    ],
    estrategia: "No habla. Aguanta en la puerta y empuja a quien intenta pasar."
  },
  {
    id: "migas",
    imagen: "assets/enemigos/migas.png",
    nombre: "Tango",
    rol: "Rastreador",
    tipo: "Bestia",
    raza: "Perro",
    nivel: 1,
    pv: 11,
    ca: 12,
    velocidad: "40 pies",
    stats: { fue: 8, des: 14, con: 12, int: 3, sab: 12, car: 6 },
    habilidades: [
      { nombre: "Mordida (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d6+1 perforante." },
      { nombre: "Olfato (Pasiva)", descripcion: "Detecta Nigredo y felinos a 60 pies." },
      { nombre: "Ladrido (Acción adicional)", descripcion: "Avisa a todo el Puesto." }
    ],
    estrategia: "Ladra primero y muerde después. Sigue a quien huele a gato."
  },
  {
    id: "orla",
    imagen: "assets/enemigos/orla.png",
    nombre: "Orla",
    rol: "Arquera · Rastreadora",
    tipo: "Humanoide",
    raza: "Humana",
    nivel: 4,
    pv: 40,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 10, des: 18, con: 12, int: 10, sab: 14, car: 10 },
    habilidades: [
      { nombre: "Flecha (Acción)", descripcion: "+6 al impacto, alcance 80/320 pies. Daño: 1d8+4 perforante." },
      { nombre: "Rastro (Pasiva)", descripcion: "Ventaja en las pruebas para seguir huellas." },
      { nombre: "Retirada (Acción adicional)", descripcion: "Se desengancha sin provocar ataques de oportunidad." },
      { nombre: "Oído (Pasiva)", descripcion: "No se la puede sorprender." }
    ],
    estrategia: "Contratada por la Cofradía. Perdió a Verdam hace dos días y puede vender lo que sabe. Si ve que Verdam caza al culto y no a ellos, puede cambiar de bando."
  },
  {
    id: "hargo",
    imagen: "assets/enemigos/hargo.png",
    nombre: "Hargo",
    rol: "Bruto · Líder",
    tipo: "Humanoide",
    raza: "Orco",
    nivel: 4,
    pv: 78,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 20, des: 12, con: 18, int: 10, sab: 10, car: 12 },
    equipo: ["Armadura de pecho (la guarda Fenn)"],
    habilidades: [
      { nombre: "Hacha (Acción)", descripcion: "+7 al impacto, alcance 5 pies. Daño: 2d8+5 cortante." },
      { nombre: "Orden (Acción adicional)", descripcion: "Un aliado a 30 pies hace un ataque como reacción." },
      { nombre: "Aguante (Pasiva)", descripcion: "Una vez por combate, al caer a 0 PV queda con 1 PV." },
      { nombre: "Deuda (Pasiva)", descripcion: "Mientras proteja a quien lo liberó, tiene ventaja en las salvaciones contra miedo." }
    ],
    estrategia: "Aliado de primera línea. Estaba preso por negarse a cargar gente para la Cofradía. Fenn guarda su armadura de pecho: con ella tiene CA 16."
  },
  {
    id: "ilda",
    imagen: "assets/enemigos/ilda.png",
    nombre: "Ilda",
    rol: "Arquera · Aliada",
    tipo: "Humanoide",
    raza: "Elfa",
    nivel: 4,
    pv: 52,
    ca: 14,
    velocidad: "30 pies",
    stats: { fue: 10, des: 18, con: 14, int: 12, sab: 14, car: 10 },
    habilidades: [
      { nombre: "Arco (Acción)", descripcion: "+6 al impacto, alcance 80/320 pies. Daño: 1d8+4 perforante." },
      { nombre: "Brasa (Pasiva)", descripcion: "Una vez por turno, una flecha que impacta inflige 1d6 de daño de fuego adicional." },
      { nombre: "Cicatriz (Pasiva)", descripcion: "Tiene resistencia al daño de fuego." },
      { nombre: "Rastro (Pasiva)", descripcion: "Ventaja en las pruebas para seguir huellas de humanoides." },
      { nombre: "Rencor (Pasiva)", descripcion: "Con Verdam a la vista, tiene ventaja en su primer ataque." }
    ],
    estrategia: "Estuvo en la aldea de Hornet la noche en que la quemaron. Vio a Verdam prender fuego a las casas y cree que fue él quien mató a todos. No sabe de qué murieron. Quiere matarlo y le pide a Hornet que no lo deje con vida."
  },
  {
    id: "nisa",
    imagen: "assets/enemigos/nisa.png",
    nombre: "Nisa",
    rol: "Guía · Aliada",
    tipo: "Humanoide",
    raza: "Goblin",
    nivel: 1,
    pv: 14,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 8, des: 14, con: 10, int: 10, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Cuchillo (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d4+2 cortante." },
      { nombre: "Ruta (Pasiva)", descripcion: "Conoce el camino al Campamento y al Géiser. El grupo no se pierde en la niebla mientras la sigue." },
      { nombre: "Escurridizo (Acción adicional)", descripcion: "Se esconde." },
      { nombre: "Chispa (Acción, 1/día)", descripcion: "+4 al impacto, alcance 30 pies. Daño: 1d8 necrótico. Aprendió algo de lo que vio." }
    ],
    estrategia: "Presa joven que pide ayuda a gritos en las celdas. No pelea si puede evitarlo."
  },
  {
    id: "mina",
    imagen: "assets/enemigos/mina.png",
    nombre: "Mina",
    rol: "Niña misteriosa",
    tipo: "Humanoide",
    raza: "Misterio",
    nivel: 1,
    pv: 22,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 10, des: 12, con: 12, int: 8, sab: 10, car: 10 },
    notas: [
      "Niña de cuernos de carnero, ojos amarillos rasgados y pezuñas. Lleva un bozal de alambre porque muerde y bala."
    ],
    habilidades: [
      { nombre: "Cabezazo (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d6+2 contundente. Si el objetivo es Mediano o menor, cae Derribado." },
      { nombre: "Mordisco (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d6+2 perforante. No puede usarlo con el bozal puesto." },
      { nombre: "Bozal (Pasiva)", descripcion: "Un aliado adyacente se lo quita con una acción." },
      { nombre: "Llamada (Pasiva)", descripcion: "Cerca del Géiser sus cuernos brillan y el culto la siente a una milla." },
      { nombre: "Cariño (Pasiva)", descripcion: "Tiene ventaja en las salvaciones mientras está adyacente a Mattei." }
    ],
    estrategia: "No habla. Se pega a Mattei. Es el vaso de Orrum, pero no se sabe de dónde viene ni qué es. La Cofradía la compró como animal raro. No lo expliques en esta ruta."
  },
  {
    id: "osito",
    imagen: "assets/enemigos/osito.png",
    nombre: "Bruno",
    rol: "Bruto · Contrabando",
    tipo: "Monstruosidad",
    raza: "Oso hueco",
    nivel: 4,
    pv: 60,
    ca: 14,
    velocidad: "30 pies",
    stats: { fue: 18, des: 10, con: 16, int: 3, sab: 10, car: 6 },
    habilidades: [
      { nombre: "Garra (Acción)", descripcion: "+6 al impacto, alcance 5 pies. Daño: 2d6+4 cortante." },
      { nombre: "Abrazo (Acción adicional)", descripcion: "Si impactó con Garra, el objetivo queda Agarrado y recibe 2d8 de daño contundente al inicio de cada uno de sus turnos mientras siga Agarrado." },
      { nombre: "Rugido (Acción, Recarga 5-6)", descripcion: "Las criaturas a 15 pies hacen una salvación de Sabiduría CD 13 o quedan Asustadas hasta el final de su siguiente turno." },
      { nombre: "Hueco (Pasiva)", descripcion: "Al morir derrama Nigredo en un radio de 10 pies. Las criaturas ahí reciben 1d6 de daño necrótico." }
    ],
    estrategia: "Mercancía enjaulada. Si abren la jaula, ataca a quien tenga más cerca."
  },
  {
    id: "sonrisa",
    imagen: "assets/enemigos/sonrisa.png",
    nombre: "Vito",
    rol: "Contrabando",
    tipo: "Monstruosidad",
    raza: "Anfibio",
    nivel: 2,
    pv: 22,
    ca: 12,
    velocidad: "30 pies, nadar 30 pies",
    stats: { fue: 12, des: 14, con: 12, int: 4, sab: 10, car: 8 },
    habilidades: [
      { nombre: "Mordida (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d6+2 perforante." },
      { nombre: "Risa (Acción, Recarga 5-6)", descripcion: "Una criatura a 30 pies hace una salvación de Sabiduría CD 12 o queda Incapacitada hasta el final de su siguiente turno." },
      { nombre: "Salto (Pasiva)", descripcion: "Salta 30 pies sin carrerilla." },
      { nombre: "Viscoso (Pasiva)", descripcion: "Tiene ventaja contra ser Agarrado." }
    ],
    estrategia: "Mercancía enjaulada, anfibio de dientes humanos. Salta sobre quien tenga más cerca."
  },
  {
    id: "bigotes",
    imagen: "assets/enemigos/bigotes.png",
    nombre: "Nilo",
    rol: "Cebo",
    tipo: "Bestia",
    raza: "Felino",
    nivel: 0,
    pv: 6,
    ca: 13,
    velocidad: "40 pies",
    stats: { fue: 6, des: 16, con: 10, int: 3, sab: 12, car: 6 },
    habilidades: [
      { nombre: "Arañazo (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d4+2 cortante." },
      { nombre: "Cebo (Pasiva)", descripcion: "Guillotina lo huele a media milla." }
    ],
    estrategia: "Gato montés enjaulado en el Puesto. Es la razón de que Guillotina irrumpa en el claro."
  },
  {
    id: "bartolo",
    imagen: "assets/enemigos/bartolo.png",
    nombre: "Bartolo",
    rol: "Cocinero · Bruto",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 4,
    pv: 62,
    ca: 11,
    velocidad: "30 pies",
    stats: { fue: 16, des: 8, con: 16, int: 10, sab: 10, car: 12 },
    habilidades: [
      { nombre: "Cucharón (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 2d6+3 contundente." },
      { nombre: "Anfitrión (Pasiva)", descripcion: "Tiene ventaja en las pruebas de Persuasión para que entren en su casa. Quien lo oye puede sospechar con una salvación de Sabiduría CD 12." },
      { nombre: "Hambre (Acción adicional)", descripcion: "Si hay un cadáver reciente a 5 pies, se cura 2d6 PV." },
      { nombre: "Menú (Pasiva)", descripcion: "Su despensa guarda los objetos de otros viajeros, entre ellos una flecha rota de Verdam." }
    ],
    estrategia: "Muy amable hasta que no lo es. El menú de la semana es el de la semana pasada."
  },
  {
    id: "fermin",
    imagen: "assets/enemigos/fermin.png",
    nombre: "Fermín",
    rol: "Hechicero de segunda",
    tipo: "Humanoide",
    raza: "Humano (cabeza de caballo cosida)",
    nivel: 3,
    pv: 34,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 10, des: 12, con: 12, int: 12, sab: 10, car: 14 },
    habilidades: [
      { nombre: "Botella (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d6+2 contundente." },
      { nombre: "Ebrio (Pasiva)", descripcion: "Tiene desventaja en las tiradas de ataque y ventaja en las salvaciones contra miedo." },
      { nombre: "Aliento (Acción, 1/combate)", descripcion: "Cono de 15 pies. Salvación de Destreza CD 13: 2d6 de fuego, la mitad si la supera." },
      { nombre: "Hipo (Reacción)", descripcion: "Cuando recibe daño, se teletransporta 10 pies en una dirección al azar." }
    ],
    estrategia: "Siempre con la botella. Ataca sin dirección y se teletransporta por accidente."
  },
  {
    id: "nacho",
    imagen: "assets/enemigos/nacho.png",
    nombre: "Nacho",
    rol: "Acechador",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 2,
    pv: 18,
    ca: 14,
    velocidad: "30 pies",
    stats: { fue: 8, des: 16, con: 10, int: 10, sab: 12, car: 8 },
    habilidades: [
      { nombre: "Cuchilla (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d4+3 cortante." },
      { nombre: "Rendija (Pasiva)", descripcion: "Aparece desde una pared o el suelo. Si no lo vieron, su primer ataque tiene ventaja y los afectados están sorprendidos." },
      { nombre: "Murmullo (Acción)", descripcion: "Narra en voz baja lo que hacen. Una criatura que lo oiga hace una salvación de Sabiduría CD 12 o tiene desventaja en las pruebas de Sigilo hasta el final de su siguiente turno." },
      { nombre: "Escurridizo (Acción adicional)", descripcion: "Se esconde." }
    ],
    estrategia: "Vive en los huecos de la pared y se pasa el día mirando a quien se queda."
  },
  {
    id: "garza",
    imagen: "assets/enemigos/garza.png",
    nombre: "Garza",
    rol: "Médico · Tratos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 4,
    pv: 44,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 10, des: 14, con: 12, int: 14, sab: 16, car: 12 },
    habilidades: [
      { nombre: "Pico (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d8+3 perforante." },
      { nombre: "Receta (Acción, 1/día)", descripcion: "Toca a una criatura y le quita una enfermedad o una mutación leve de Nigredo. El máximo de PV del paciente baja 5 hasta un descanso largo." },
      { nombre: "Humo (Acción, Recarga 5-6)", descripcion: "Cono de 15 pies. Salvación de Constitución CD 13 o las criaturas quedan Envenenadas hasta el final de su siguiente turno." },
      { nombre: "Cuenta (Pasiva)", descripcion: "Anota a los que no pagaron. Si le pagan, cuenta por qué Verdam quema los cuerpos." }
    ],
    estrategia: "Médico con máscara de pájaro. Frena la plaga gris y los daños leves del Nigredo, pero cobra salud."
  },
  {
    id: "hedda",
    imagen: "assets/enemigos/hedda.png",
    nombre: "Hedda",
    rol: "Bruja oportunista",
    tipo: "Humanoide",
    raza: "Humana",
    nivel: 5,
    pv: 49,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 8, des: 12, con: 12, int: 14, sab: 14, car: 16 },
    notas: [
      "Pelo blanco, sombrero con ojos rojos y lengua dorada."
    ],
    habilidades: [
      { nombre: "Daga (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d4+3 perforante." },
      { nombre: "Maleficio (Acción)", descripcion: "Un objetivo a 30 pies hace una salvación de Sabiduría CD 14. Si falla, recibe 2d6 psíquico y queda Hechizado hasta el final de su siguiente turno. Si la supera, la mitad del daño y no queda Hechizado." },
      { nombre: "Cuenta (Pasiva)", descripcion: "Lleva cuenta exacta de lo que cada uno debe." },
      { nombre: "Ojos (Pasiva)", descripcion: "Ve invisibilidad y mentiras a 30 pies." },
      { nombre: "Pacto (Acción, 1/día)", descripcion: "Ofrece a una criatura un favor de verdad a cambio de un precio que se paga más tarde." }
    ],
    estrategia: "Entró al culto por el poder y no por la fe. Sabe que Mina es el vaso y que Ulf se va a equivocar con Mattei, y no se lo dice a nadie. Vende al grupo el camino más corto. Si el ritual se tuerce, cambia de bando."
  },
  {
    id: "dientes",
    imagen: "assets/enemigos/dientes.png",
    nombre: "Rufo",
    rol: "Mordedor de claro",
    tipo: "Monstruosidad",
    raza: "Bestia nativa",
    nivel: 4,
    pv: 52,
    ca: 13,
    velocidad: "40 pies",
    stats: { fue: 19, des: 12, con: 16, int: 3, sab: 12, car: 6 },
    habilidades: [
      { nombre: "Mordida (Acción)", descripcion: "+6 al impacto, alcance 5 pies. Daño: 2d8+4 perforante." },
      { nombre: "Embestida (Pasiva)", descripcion: "Si se mueve al menos 20 pies en línea recta, su siguiente golpe inflige 2d8 de daño adicional y el objetivo hace una salvación de Fuerza CD 14 o cae Derribado." },
      { nombre: "Furia (Pasiva)", descripcion: "Bajo la mitad de sus PV, ataca dos veces por acción de Atacar." },
      { nombre: "Rastro (Pasiva)", descripcion: "Sigue la sangre a un cuarto de milla." }
    ],
    estrategia: "Carga contra el que sangra y no suelta."
  },
  {
    id: "lengua",
    imagen: "assets/enemigos/lengua.png",
    nombre: "Lengua",
    rol: "Acechador",
    tipo: "Monstruosidad",
    raza: "Pálido",
    nivel: 3,
    pv: 38,
    ca: 14,
    velocidad: "30 pies, trepar 30 pies",
    stats: { fue: 14, des: 16, con: 14, int: 6, sab: 12, car: 8 },
    habilidades: [
      { nombre: "Lengua (Acción)", descripcion: "+6 al impacto, alcance 15 pies. Daño: 1d6+3 contundente. El objetivo queda Agarrado y es arrastrado 10 pies hacia ella." },
      { nombre: "Trepar (Pasiva)", descripcion: "Su velocidad de trepar es igual a la de caminar." },
      { nombre: "Eco (Acción)", descripcion: "Imita una voz que haya oído. Una criatura que la oiga hace una salvación de Sabiduría CD 13 o se acerca a la voz con su movimiento." }
    ],
    estrategia: "Imita a un compañero para separar al grupo y arrastra al que se acerca."
  },
  {
    id: "bulto",
    imagen: "assets/enemigos/bulto.png",
    nombre: "Bulto",
    rol: "Aberración lenta",
    tipo: "Monstruosidad",
    raza: "Cabeza de masa",
    nivel: 4,
    pv: 45,
    ca: 11,
    velocidad: "30 pies",
    stats: { fue: 16, des: 8, con: 16, int: 3, sab: 8, car: 5 },
    habilidades: [
      { nombre: "Golpe (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 2d6+2 contundente." },
      { nombre: "Tambaleo (Pasiva)", descripcion: "Si se ha movido en su turno, los ataques contra él tienen ventaja hasta su siguiente turno." },
      { nombre: "Estallido (Pasiva)", descripcion: "Al morir revienta. Salvación de Constitución CD 13 en un radio de 10 pies: 2d6 necrótico, la mitad si la supera." },
      { nombre: "Lento (Pasiva)", descripcion: "Siempre actúa último en la iniciativa." }
    ],
    estrategia: "Avanza sin sentido. Conviene matarlo desde lejos."
  },
  {
    id: "lazaro",
    imagen: "assets/enemigos/lazaro.png",
    nombre: "Lázaro",
    rol: "Testigo",
    tipo: "No-muerto",
    raza: "Humano",
    nivel: 3,
    pv: 40,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 14, des: 10, con: 16, int: 10, sab: 12, car: 8 },
    habilidades: [
      { nombre: "Puño (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d6+3 contundente." },
      { nombre: "Testigo (Pasiva)", descripcion: "Cuenta lo de Verdam a quien lo trate con respeto. Verdam le disparó seis veces en el pecho y solo preguntó \"¿dónde se alimenta?\"." },
      { nombre: "Persistir (Pasiva)", descripcion: "Una vez por combate, al caer a 0 PV queda con 1 PV." },
      { nombre: "Resentido (Pasiva)", descripcion: "Es hostil hacia los cazadores de no-muertos y hacia quien se lo exige sin pedirlo bien." }
    ],
    estrategia: "Rubio, con abrigo y cigarro. Verdam lo dejó vivo para que avisara a los suyos. Puede aliarse contra Verdam o contra el culto."
  },
  {
    id: "mirta",
    imagen: "assets/enemigos/mirta.png",
    nombre: "Mirta",
    rol: "Acólita desquiciada",
    tipo: "Humanoide",
    raza: "Humana",
    nivel: 4,
    pv: 40,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 10, des: 14, con: 12, int: 8, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Garras (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d6+3 cortante." },
      { nombre: "Risa (Pasiva)", descripcion: "Aura de 10 pies. Las criaturas que empiezan su turno ahí hacen una salvación de Sabiduría CD 13 o tienen desventaja en las tiradas de ataque hasta el final de su turno." },
      { nombre: "Chillido (Acción)", descripcion: "Radio de 10 pies. Salvación de Constitución CD 13: 2d6 de trueno y Sordo un turno; la mitad y sin Sordo si la supera." },
      { nombre: "Hambre (Pasiva)", descripcion: "Si mata a una criatura, se cura 1d8 PV." }
    ],
    estrategia: "Hospitalaria hasta que se enoja. Dice que el Padre tiene hambre y que la pequeña con cuernos está por llegar."
  },
  {
    id: "acolito",
    imagen: "assets/enemigos/acolito.png",
    nombre: "Acólito",
    rol: "Culto",
    tipo: "Humanoide",
    raza: "Cultista",
    nivel: 1,
    pv: 18,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 10, des: 12, con: 12, int: 10, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Puñal (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d4+2 perforante." },
      { nombre: "Cántico (Pasiva)", descripcion: "Si tres o más acólitos cantan a la vez, el ritual avanza una ronda." },
      { nombre: "Fervor (Pasiva)", descripcion: "No huye ni se rinde." }
    ],
    estrategia: "Canta y se interpone. Mientras haya tres, el ritual no se detiene."
  },
  {
    id: "ulf",
    imagen: "assets/enemigos/ulf.png",
    nombre: "Ulf",
    rol: "Vidente · Líder del culto",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 5,
    pv: 58,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 8, des: 10, con: 12, int: 12, sab: 16, car: 14 },
    habilidades: [
      { nombre: "Bastón (Acción)", descripcion: "+4 al impacto, alcance 5 pies. Daño: 1d6+2 contundente." },
      { nombre: "Ojo (Pasiva)", descripcion: "Ve a través de la niebla y de la invisibilidad." },
      { nombre: "Profecía (Reacción)", descripcion: "Impone desventaja o concede ventaja a un ataque a 30 pies." },
      { nombre: "Visión (Acción, 1/combate)", descripcion: "Un objetivo a 30 pies hace una salvación de Sabiduría CD 14. Si falla, ve una escena de su pasado y pierde su siguiente turno." },
      { nombre: "Cántico (Pasiva)", descripcion: "Dirige el ritual. Si muere antes de la quinta ronda, el ritual se detiene." }
    ],
    estrategia: "Vidente con un ojo enorme en la frente. Elige mal a la ofrenda: confunde a Mattei con la pequeña."
  },
  {
    id: "jorund",
    imagen: "assets/enemigos/jorund.png",
    nombre: "Jorund",
    rol: "Verdugo",
    tipo: "Humanoide",
    raza: "Troll",
    nivel: 6,
    pv: 90,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 20, des: 10, con: 18, int: 8, sab: 10, car: 10 },
    habilidades: [
      { nombre: "Garfio (Acción)", descripcion: "+7 al impacto, alcance 10 pies. Daño: 2d10+4 perforante. El objetivo queda Enganchado." },
      { nombre: "Cadena (Acción adicional)", descripcion: "Arrastra 15 pies a una criatura Enganchada." },
      { nombre: "Aguante (Pasiva)", descripcion: "Una vez por combate, al caer a 0 PV queda con 1 PV." }
    ],
    estrategia: "Engancha a uno y lo arrastra al círculo. Es quien agarra a Mattei por orden de Ulf."
  },
  {
    id: "caminante",
    imagen: "assets/enemigos/caminante.png",
    nombre: "Caminante",
    rol: "Guardián",
    tipo: "Constructo",
    raza: "Engranajes y hollín",
    nivel: 6,
    pv: 110,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 20, des: 8, con: 18, int: 3, sab: 10, car: 5 },
    habilidades: [
      { nombre: "Pisotón (Acción)", descripcion: "+7 al impacto, alcance 10 pies. Daño: 2d8+4 contundente." },
      { nombre: "Marcha (Acción, Recarga 5-6)", descripcion: "Línea de 15 pies. Salvación de Destreza CD 14: 2d8 contundente, la mitad si la supera." },
      { nombre: "Hollín (Acción adicional)", descripcion: "Nube de 15 pies de radio con visibilidad nula. Quien entra o empieza su turno ahí recibe 1d6 de daño necrótico." },
      { nombre: "Núcleo (Pasiva)", descripcion: "Su espalda es un punto débil: tiene CA 12 desde detrás y los golpes críticos contra él infligen un dado adicional de daño." }
    ],
    estrategia: "Guardián del Eterno, al estilo de los caminantes de un patrón. Avanza en línea recta y pisotea."
  },
  {
    id: "vigia",
    imagen: "assets/enemigos/vigia.png",
    nombre: "Vigía",
    rol: "Centinela",
    tipo: "Aberración",
    raza: "Cuerpo de ojos",
    nivel: 4,
    pv: 48,
    ca: 13,
    velocidad: "30 pies",
    stats: { fue: 10, des: 10, con: 14, int: 8, sab: 16, car: 6 },
    habilidades: [
      { nombre: "Rayo (Acción)", descripcion: "+6 al impacto, alcance 30 pies. Daño: 3d6 necrótico." },
      { nombre: "Ojos (Pasiva)", descripcion: "No se la puede sorprender." },
      { nombre: "Alarma (Acción adicional)", descripcion: "Llegan 1d4 acólitos dos turnos después." },
      { nombre: "Mirada (Acción, 1/combate)", descripcion: "Una criatura a 30 pies hace una salvación de Sabiduría CD 13 o queda Asustada hasta el final de su siguiente turno." }
    ],
    estrategia: "Avisa antes de pelear. Dispara a distancia mientras llegan los demás."
  },
  {
    id: "boca",
    imagen: "assets/enemigos/boca.png",
    nombre: "Boca",
    rol: "Guardián hambriento",
    tipo: "Aberración",
    raza: "Encapuchada",
    nivel: 4,
    pv: 55,
    ca: 12,
    velocidad: "30 pies",
    stats: { fue: 18, des: 10, con: 16, int: 6, sab: 12, car: 6 },
    habilidades: [
      { nombre: "Mordida (Acción)", descripcion: "+6 al impacto, alcance 5 pies. Daño: 2d8+4 perforante. Si el objetivo es Mediano o menor, queda Agarrado." },
      { nombre: "Murmullo (Pasiva)", descripcion: "Aura de 10 pies. Las criaturas ahí tienen desventaja en las pruebas de Concentración." },
      { nombre: "Tragar (Acción)", descripcion: "Traga a una criatura Agarrada por ella. La criatura queda Cegada y Restringida y recibe 2d6 de daño de ácido al inicio de cada uno de sus turnos." },
      { nombre: "Hambre (Pasiva)", descripcion: "Se cura la mitad del daño que inflige con Mordida." }
    ],
    estrategia: "Agarra y traga al primero que se descuida."
  },
  {
    id: "cresta",
    imagen: "assets/enemigos/cresta.png",
    nombre: "Moro",
    rol: "Depredador corrompido",
    tipo: "Bestia",
    raza: "Felino corrompido por Nigredo",
    nivel: 5,
    pv: 70,
    ca: 15,
    velocidad: "50 pies",
    stats: { fue: 18, des: 18, con: 16, int: 4, sab: 14, car: 6 },
    habilidades: [
      { nombre: "Colmillos (Acción)", descripcion: "+7 al impacto, alcance 5 pies. Daño: 3d8+4 perforante. El objetivo sangra: recibe 1d6 por turno hasta que se cure." },
      { nombre: "Niebla (Pasiva)", descripcion: "Tiene ventaja en las pruebas de Sigilo en niebla o penumbra." },
      { nombre: "Erizar (Acción adicional)", descripcion: "Las criaturas a 10 pies hacen una salvación de Sabiduría CD 14 o quedan Asustadas hasta el final de su siguiente turno." }
    ],
    estrategia: "Acecha en la niebla. Guillotina viene por él y lo mata ante todos."
  },
  {
    id: "aldo",
    imagen: "assets/enemigos/alma-errante.png",
    nombre: "Aldo",
    rol: "Espectro lúcido",
    tipo: "No-muerto",
    raza: "Soldado de Brurland",
    nivel: 2,
    pv: 14,
    ca: 15,
    velocidad: "Vuelo 30 pies",
    stats: { fue: 6, des: 14, con: 10, int: 10, sab: 12, car: 12 },
    habilidades: [
      { nombre: "Toque Espectral (Acción)", descripcion: "+5 al impacto, alcance 5 pies. Daño: 1d8 necrótico. Solo ataca si lo atacan." },
      { nombre: "Atravesar (Pasiva)", descripcion: "Ignora el terreno difícil y puede atravesar criaturas." },
      { nombre: "Lucidez (Pasiva)", descripcion: "Habla y razona. Es el único espectro que recuerda su nombre y a su capitán." },
      { nombre: "Guía (Acción adicional)", descripcion: "Señala el rumbo hacia Ledros. El grupo tiene ventaja en el rastreo hacia él durante una hora." }
    ],
    estrategia: "\"Fuimos suyos. No nos suelta. Mátenlo y nos suelta.\" Pide que lo maten a él también. No explica qué es la armadura ni cómo llegó a serlo."
  },
  {
    id: "orrum",
    imagen: "assets/enemigos/orrum.png",
    nombre: "Orrum",
    rol: "Eterno · No se pelea",
    tipo: "Aberración",
    raza: "Cabra gigante antropomorfa",
    nivel: 20,
    stats: { fue: 30, des: 14, con: 30, int: 24, sab: 24, car: 22 },
    notas: [
      "Un Eterno. En vida fue un alquimista que hizo la Obra Mayor, trascendió y creó a los cambiantes. Fuerzas mayores destruyeron su cuerpo hacia la guerra de los demonios. Lo que queda busca un vaso.",
      "No tiene PV efectivos: cualquier ataque lo atraviesa. Se retira solo después de la bendición.",
      "Intenta forjar el rebis con Mina. Para sobreponerse a su cariño, hace pagar a Mattei lo que ella siente.",
      "Frase al otorgar la marca: \"Y todo el mundo será tu enemigo, príncipe de los mil enemigos. Y cuando te atrapen, te matarán. Pero deben atraparte primero.\""
    ],
    habilidades: [
      { nombre: "Empujón (Acción)", descripcion: "Aparta a todas las criaturas que lo ataquen a 40 pies y las derriba. No inflige daño." },
      { nombre: "Aliento (Acción)", descripcion: "Cono de Nigredo de 30 pies. Quien no se aparta pierde su siguiente turno." },
      { nombre: "Cuerno (Acción adicional)", descripcion: "Mueve a una criatura hasta 30 pies sin tirada." },
      { nombre: "Peso (Pasiva)", descripcion: "Su presencia hace que la Marea del Géiser pulse una ronda más." },
      { nombre: "Mil Enemigos (Maldición, Mattei)", descripcion: "Toda criatura indiferente hacia Mattei empieza hostil. Tiene desventaja en Persuasión con desconocidos. Los aliados del grupo no cambian." },
      { nombre: "Atrapado (Maldición, Mattei)", descripcion: "Mientras esté Agarrado, Apresado, Paralizado o Incapacitado, todo ataque que lo golpee es crítico." },
      { nombre: "Primero (Bendición, Mattei)", descripcion: "La primera vez por combate que una criatura intenta agarrarlo, apresarlo o dejarlo incapacitado, falla sin tirada." },
      { nombre: "Fuga (Bendición, Mattei)", descripcion: "Su movimiento no provoca ataques de oportunidad. +10 pies de velocidad. Ventaja en las salvaciones de Destreza." },
      { nombre: "Cebo (Bendición, Mattei)", descripcion: "Una vez por turno añade 1d6 de daño furtivo, sin necesitar ventaja ni aliado adyacente, contra una criatura que lo haya atacado o intentado agarrar desde su último turno." }
    ],
    estrategia: "No se pelea. Si lo atacan, usa Empujón y los ignora. Mira solo a Mattei y le pone la marca. Conserva algo de Mina y se detiene cuando lo ve."
  },
  {
    id: "ledros",
    personajeId: "ledros",
    nombre: "Ledros",
    rol: "Jefe · La Armadura Errante",
    tipo: "No-muerto",
    raza: "Armadura de almas",
    nivel: 10,
    pv: 520,
    ca: 19,
    velocidad: "40 pies",
    stats: { fue: 24, des: 12, con: 22, int: 12, sab: 16, car: 18 },
    notas: [
      "Ficha para 5 jugadores de nivel 10. Con 4, quítale 100 PV. Con 6, súmale 100.",
      "Salvaciones: Con +10, Sab +7. Competencia +4. Percepción pasiva 13.",
      "Fases: la fase 1 va de 520 a 351 PV (Capitán), la fase 2 de 350 a 171 (Marea) y la fase 3 de 170 a 0 (Peso). Cambia de fase en cuanto cruza el umbral, aunque sea en mitad de un turno. Tiene tres acciones legendarias por ronda, que usa al final del turno de otra criatura.",
      "Fase 1, Capitán. Pelea con el Mandoble y suelta almas. Habla sin sentido y casi nunca mira a quien ataca.",
      "Fase 2, Marea. La coraza se agrieta. Gana la Marea de Almas y el Zarpazo de Almas, y suelta más almas por turno.",
      "Fase 3, Peso. Se mueve 10 pies más rápido y su voz se aclara. Pide que lo terminen. Si lo matan, las almas se liberan.",
      "Al llegar a 0 PV no muere de la forma habitual. La armadura se desploma y las almas atrapadas se sueltan en un resplandor. Es el objetivo del grupo: matarlo y liberar su alma.",
      "Los espectros de la Espesura (Almas Errantes y Restos espectrales) vienen de él. Aldo es el único que habla."
    ],
    habilidades: [
      { nombre: "Legión (Pasiva)", descripcion: "Su armadura es una masa de almas. Es inmune al daño necrótico y de veneno y a las condiciones Hechizado, Asustado, Agotamiento y Envenenado. Tiene resistencia al daño contundente, cortante y perforante de armas no mágicas. Es vulnerable al daño radiante." },
      { nombre: "Música (Pasiva)", descripcion: "Una vez por ronda, una criatura a su vista que cante o toque música hace una prueba de Interpretación CD 16. Si la supera, Ledros hace una salvación de Sabiduría CD 17 o llora y pierde su acción adicional y su reacción hasta el inicio de su siguiente turno." },
      { nombre: "Cuerpo prestado (Pasiva)", descripcion: "Al inicio de cada ronda, si hay barro, madera, piedra o raíces a 60 pies, un Alma Errante levanta unos Restos espectrales de ese material. Actúan en su iniciativa." },
      { nombre: "Multiataque (Acción)", descripcion: "Hace tres ataques de Mandoble. Puede cambiar uno por Zarpazo de Almas (fase 2 y 3)." },
      { nombre: "Mandoble (Acción)", descripcion: "+11 al impacto, alcance 10 pies, un objetivo. Daño: 2d12+7 cortante. Además inflige 1d8 de daño necrótico adicional." },
      { nombre: "Zarpazo de Almas (Fase 2, Acción)", descripcion: "Un objetivo a 20 pies hace una salvación de Fuerza CD 17. Si falla, recibe 4d8 de daño necrótico y queda Agarrado por manos espectrales (escapa con una prueba de Fuerza o Acrobacias CD 17)." },
      { nombre: "Marea de Almas (Fase 2, Acción, Recarga 5-6)", descripcion: "Todas las criaturas a 30 pies hacen una salvación de Sabiduría CD 17. Daño: 6d8 psíquico, la mitad si la superan. Las que fallan quedan Asustadas hasta el final de su siguiente turno." },
      { nombre: "Liberar (Acción adicional)", descripcion: "Se desprenden 1d4 Almas Errantes (14 PV, CA 15) en espacios libres a 30 pies. En la fase 2 y 3, 1d4+1. No puede haber más de 8 en el campo a la vez." },
      { nombre: "Orden de Capitán (Acción adicional)", descripcion: "Hasta dos espectros aliados a 60 pies hacen un ataque como reacción. Si son Restos, también se mueven hasta su velocidad." },
      { nombre: "Parada de Capitán (Reacción)", descripcion: "Obtiene +4 a la CA contra un ataque cuerpo a cuerpo. Si el ataque falla, hace un Mandoble contra el atacante." },
      { nombre: "Acciones legendarias (3 por ronda)", descripcion: "Paso (cuesta 1): se mueve hasta 30 pies sin provocar ataques de oportunidad. Alma (cuesta 1): un Alma Errante a 60 pies ataca con Toque Espectral. Llanto (cuesta 2): las criaturas a 20 pies hacen una salvación de Sabiduría CD 17 o pierden su reacción y tienen desventaja en su siguiente ataque." },
      { nombre: "Descanso (Pasiva)", descripcion: "Al llegar a 0 PV, la armadura se desploma y las almas se sueltan en un resplandor. No vuelve a levantarse. Si alguna criatura le canta o le habla con respeto mientras cae, su voz se aclara por última vez." }
    ],
    estrategia: "No quiere pelear. Avanza hacia quien lo ve y las almas pelean por él. En la fase 1 usa el Mandoble contra quien tenga más cerca y suelta almas cada turno para rodear al grupo. En la fase 2 usa la Marea de Almas cuando haya tres o más a 30 pies y el Zarpazo contra quien intenta curar. En la fase 3 ya casi no se defiende y pide que lo terminen. Una canción lo detiene un momento: es lo que le costó al bardo que lo hizo llorar. Con 5 jugadores de nivel 10 empieza con estos PV. Si matarlo no es lo que buscas, el grupo puede dejarlo sin vida y que las almas se suelten solas."
  },
  {
    id: "circo-tiburcio",
    imagen: "assets/enemigos/circo-tiburcio.png",
    nombre: "Tiburcio",
    rol: "Circo Estrellado · Payasos (líder)",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 130,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 20, des: 14, con: 18, int: 11, sab: 13, car: 18 },
    habilidades: [
      { nombre: "Bofetada de escena (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +8 al impacto. Daño: 2d8+4 contundente." },
      { nombre: "Remate (Recarga 5-6)", descripcion: "Cono de 15 pies. Salvación de Sabiduría CD 16. Quien falla recibe 4d6 psíquico y pierde la reacción." },
      { nombre: "Otra vez en pie (1/combate)", descripcion: "Al caer a 0 PV se levanta con 30." },
      { nombre: "Regla de la zona (Pasiva)", descripcion: "Al empezar cada ronda se tira 1d6. Con un 1, cada personaje hace una salvación de Sabiduría CD 15 o pierde su acción adicional por la risa." }
    ],
    notas: ["Salvaciones: FUE +8, CON +7, CAR +7."]
  },
  {
    id: "circo-casilda",
    imagen: "assets/enemigos/circo-casilda.png",
    nombre: "Casilda",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 65,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 16, des: 14, con: 16, int: 10, sab: 14, car: 16 },
    habilidades: [
      { nombre: "Mazo de feria (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d10+3 contundente." },
      { nombre: "Golosina (Acción adicional)", descripcion: "Un artista a 30 pies recupera 2d8+3 PV." }
    ]
  },
  {
    id: "circo-evaristo",
    imagen: "assets/enemigos/circo-evaristo.png",
    nombre: "Evaristo",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Hombre raptor",
    nivel: 7,
    pv: 70,
    ca: 16,
    velocidad: "40 pies",
    stats: { fue: 16, des: 18, con: 14, int: 8, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Mordisco (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d8+4 perforante." },
      { nombre: "Cascabeles (Reacción)", descripcion: "Da desventaja a un ataque contra un aliado." }
    ]
  },
  {
    id: "circo-baldo",
    imagen: "assets/enemigos/circo-baldo.png",
    nombre: "Baldo",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 90,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 18, des: 10, con: 18, int: 8, sab: 10, car: 12 },
    habilidades: [
      { nombre: "Puñetazo (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d10+4 contundente." },
      { nombre: "Lanzamiento (Acción adicional)", descripcion: "Tras acertar un puñetazo. Salvación de Fuerza CD 16. Quien falla sale lanzado 10 pies y queda derribado." }
    ]
  },
  {
    id: "circo-colette",
    imagen: "assets/enemigos/circo-colette.png",
    nombre: "Colette",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 55,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 10, des: 18, con: 12, int: 12, sab: 12, car: 16 },
    habilidades: [
      { nombre: "Cuchillos de utilería (Acción, 2 ataques)", descripcion: "Alcance 60 pies. +7 al impacto. Daño: 1d8+4 perforante." },
      { nombre: "Confeti (Recarga 5-6)", descripcion: "Cono de 15 pies. Salvación de Constitución CD 15. Quien falla queda cegado hasta el final de su turno." }
    ]
  },
  {
    id: "circo-cornelio",
    imagen: "assets/enemigos/circo-cornelio.png",
    nombre: "Cornelio",
    rol: "Circo Estrellado · Músicos (líder)",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 140,
    ca: 18,
    velocidad: "25 pies",
    stats: { fue: 20, des: 10, con: 18, int: 11, sab: 14, car: 18 },
    habilidades: [
      { nombre: "Campanada (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +8 al impacto. Daño: 2d8+4 contundente." },
      { nombre: "Gran final (Recarga 5-6)", descripcion: "20 pies de radio. Salvación de Constitución CD 16. Quien falla recibe 5d8 trueno. Quien la pasa, la mitad." },
      { nombre: "Compás (Pasiva)", descripcion: "Mientras suena, los demás músicos tienen +2 al atacar." },
      { nombre: "Regla de la zona (Pasiva)", descripcion: "En la iniciativa 20, quien esté a 10 pies de un músico hace una salvación de Constitución CD 14 o recibe 1d8 de trueno. Silencio lo apaga." }
    ],
    notas: ["Salvaciones: FUE +8, CON +7, CAR +7."]
  },
  {
    id: "circo-olegario",
    imagen: "assets/enemigos/circo-olegario.png",
    nombre: "Olegario",
    rol: "Circo Estrellado · Músicos",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 65,
    ca: 18,
    velocidad: "25 pies",
    stats: { fue: 16, des: 10, con: 16, int: 10, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Golpe de bronce (Acción)", descripcion: "Alcance 5 pies. +6 al impacto. Daño: 1d10+3 contundente." },
      { nombre: "Nota grave (Recarga 4-6)", descripcion: "Cono de 15 pies. Salvación de Constitución CD 15. Quien falla recibe 3d8 trueno." }
    ]
  },
  {
    id: "circo-anacleto",
    imagen: "assets/enemigos/circo-anacleto.png",
    nombre: "Anacleto",
    rol: "Circo Estrellado · Músicos",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 80,
    ca: 18,
    velocidad: "25 pies",
    stats: { fue: 18, des: 10, con: 18, int: 10, sab: 10, car: 12 },
    habilidades: [
      { nombre: "Tubazo (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+3 contundente." },
      { nombre: "Soplido (Acción adicional)", descripcion: "Una criatura a 10 pies. Salvación de Fuerza CD 15. Quien falla sale empujado 15 pies." }
    ]
  },
  {
    id: "circo-ludovico",
    imagen: "assets/enemigos/circo-ludovico.png",
    nombre: "Ludovico",
    rol: "Circo Estrellado · Músicos",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 60,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 16, des: 14, con: 14, int: 10, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Platillazo (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +6 al impacto. Daño: 1d8+3 contundente." },
      { nombre: "Gong (Recarga 5-6)", descripcion: "20 pies de radio. Salvación de Sabiduría CD 15. Quien falla pierde la reacción y la mitad de su velocidad." }
    ]
  },
  {
    id: "circo-hugo",
    imagen: "assets/enemigos/circo-hugo.png",
    nombre: "Hugo",
    rol: "Circo Estrellado · Animales (líder)",
    tipo: "Bestia",
    raza: "Bestia rayada",
    nivel: 7,
    pv: 170,
    ca: 16,
    velocidad: "40 pies",
    stats: { fue: 20, des: 14, con: 18, int: 4, sab: 12, car: 8 },
    habilidades: [
      { nombre: "Mordisco (Acción)", descripcion: "Alcance 5 pies. +8 al impacto. Daño: 2d10+5 perforante." },
      { nombre: "Embestida (Acción)", descripcion: "Alcance 5 pies. +8 al impacto. Daño: 2d8+5 contundente. Salvación de Fuerza CD 16 o queda derribado." },
      { nombre: "Rugido (Recarga 5-6)", descripcion: "30 pies de radio. Salvación de Sabiduría CD 16. Quien falla queda asustado hasta el final de su turno." },
      { nombre: "Regla de la zona (Pasiva)", descripcion: "Se abre una jaula por ronda. Con Trato con Animales CD 17, usando la acción, una bestia deja de pelear." }
    ],
    notas: ["Salvaciones: FUE +8, CON +7."]
  },
  {
    id: "circo-toribio",
    imagen: "assets/enemigos/circo-toribio.png",
    nombre: "Toribio",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Sapo cornudo",
    nivel: 7,
    pv: 85,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 18, des: 10, con: 16, int: 3, sab: 10, car: 6 },
    habilidades: [
      { nombre: "Lengua (Acción)", descripcion: "Alcance 15 pies. +7 al impacto. Daño: 1d10+4 contundente. Arrastra al objetivo 10 pies." },
      { nombre: "Salto aplastante (Recarga 5-6)", descripcion: "Cae sobre un área de 10 pies. Salvación de Destreza CD 15. Quien falla recibe 4d6 contundente." }
    ]
  },
  {
    id: "circo-otto",
    imagen: "assets/enemigos/circo-otto.png",
    nombre: "Otto",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Ave búho",
    nivel: 7,
    pv: 95,
    ca: 15,
    velocidad: "30 pies, vuela 40",
    stats: { fue: 18, des: 16, con: 16, int: 4, sab: 14, car: 6 },
    habilidades: [
      { nombre: "Garras (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d6+4 cortante." },
      { nombre: "Aletazo (Acción adicional)", descripcion: "Criaturas a 5 pies. Salvación de Fuerza CD 15. Quien falla queda derribado." }
    ]
  },
  {
    id: "circo-jovita",
    imagen: "assets/enemigos/circo-jovita.png",
    nombre: "Jovita",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Perra",
    nivel: 7,
    pv: 35,
    ca: 15,
    velocidad: "40 pies",
    stats: { fue: 12, des: 16, con: 12, int: 4, sab: 14, car: 12 },
    habilidades: [
      { nombre: "Mordisco (Acción)", descripcion: "Alcance 5 pies. +6 al impacto. Daño: 1d8+3 perforante." },
      { nombre: "Ladrido (Acción adicional)", descripcion: "Un aliado suma 1d4 a su próxima salvación." },
      { nombre: "Perra amaestrada (Pasiva)", descripcion: "Solo pelea si la atacan." }
    ]
  },
  {
    id: "circo-barbuda",
    imagen: "assets/enemigos/circo-barbuda.png",
    nombre: "Madame Barbuda",
    rol: "Circo Estrellado · Fenómenos (líder)",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 145,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 20, des: 12, con: 18, int: 12, sab: 14, car: 18 },
    habilidades: [
      { nombre: "Golpe de barba (Acción, 2 ataques)", descripcion: "Alcance 10 pies. +8 al impacto. Daño: 2d8+4 contundente. El objetivo queda apresado (CD 16)." },
      { nombre: "Apretón (Acción adicional)", descripcion: "Cada criatura apresada recibe 2d6 contundente." },
      { nombre: "Grito de feria (Recarga 5-6)", descripcion: "20 pies de radio. Salvación de Sabiduría CD 16. Quien falla recibe 4d8 psíquico." },
      { nombre: "Regla de la zona (Pasiva)", descripcion: "Carpa a oscuras con tres focos que cambian de sitio cada ronda. Fuera de un foco los artistas pueden esconderse como acción adicional." }
    ],
    notas: ["Salvaciones: FUE +8, CON +7, CAR +7."]
  },
  {
    id: "circo-ojos",
    imagen: "assets/enemigos/circo-ojos.png",
    nombre: "Madame Ojos",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 70,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 8, des: 14, con: 14, int: 14, sab: 18, car: 16 },
    habilidades: [
      { nombre: "Rayo de ojo (Acción)", descripcion: "Alcance 60 pies. +7 al impacto. Daño: 2d8+4 psíquico." },
      { nombre: "Mirada (Recarga 5-6)", descripcion: "Una criatura a 30 pies. Salvación de Sabiduría CD 16. Quien falla queda paralizado hasta el final de su turno." },
      { nombre: "Demasiados ojos (Pasiva)", descripcion: "No se le puede sorprender." }
    ]
  },
  {
    id: "circo-nudo",
    imagen: "assets/enemigos/circo-nudo.png",
    nombre: "El Nudo",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 80,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 16, des: 18, con: 14, int: 10, sab: 12, car: 12 },
    habilidades: [
      { nombre: "Presa (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d6+4 contundente. El objetivo queda apresado (CD 16)." },
      { nombre: "Doblarse (Reacción)", descripcion: "Da desventaja a un ataque en su contra." },
      { nombre: "Contorsionista (Pasiva)", descripcion: "Cabe en cualquier hueco." }
    ]
  },
  {
    id: "circo-teodoro",
    imagen: "assets/enemigos/circo-teodoro.png",
    nombre: "Teodoro",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 85,
    ca: 16,
    velocidad: "30 pies, trepa 30",
    stats: { fue: 18, des: 16, con: 16, int: 10, sab: 10, car: 8 },
    habilidades: [
      { nombre: "Golpe de muchos brazos (Acción, 3 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d8+3 contundente." }
    ]
  },
  {
    id: "circo-pendulo",
    imagen: "assets/enemigos/circo-pendulo.png",
    nombre: "Los Péndulo",
    rol: "Circo Estrellado · Acróbatas (líderes)",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 150,
    ca: 17,
    velocidad: "40 pies, trepan 40",
    stats: { fue: 18, des: 20, con: 16, int: 11, sab: 12, car: 16 },
    habilidades: [
      { nombre: "Patada en picado (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +8 al impacto. Daño: 2d8+5 contundente." },
      { nombre: "Relevo (Reacción)", descripcion: "Suman +3 a la CA contra un ataque." },
      { nombre: "Separarse (Pasiva)", descripcion: "A 75 PV se separan en dos cuerpos de 37 que actúan cada uno." },
      { nombre: "Regla de la zona (Pasiva)", descripcion: "Trapecios y plataformas a 20 pies. Subir pide Acrobacias o Atletismo CD 15. Caer son 2d6 y quedar derribado." }
    ],
    notas: ["Salvaciones: FUE +7, DES +8, CON +6."]
  },
  {
    id: "circo-eladio",
    imagen: "assets/enemigos/circo-eladio.png",
    nombre: "Eladio",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 85,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 18, des: 14, con: 16, int: 10, sab: 12, car: 12 },
    habilidades: [
      { nombre: "Cadenazo (Acción, 2 ataques)", descripcion: "Alcance 15 pies. +7 al impacto. Daño: 1d10+4 contundente. El objetivo queda apresado (CD 16)." }
    ]
  },
  {
    id: "circo-dorian",
    imagen: "assets/enemigos/circo-dorian.png",
    nombre: "Dorian",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 70,
    ca: 18,
    velocidad: "40 pies",
    stats: { fue: 10, des: 20, con: 12, int: 12, sab: 12, car: 16 },
    habilidades: [
      { nombre: "Corte (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +8 al impacto. Daño: 1d8+5 cortante." },
      { nombre: "Paso de baile (Pasiva)", descripcion: "No provoca ataques de oportunidad." }
    ]
  },
  {
    id: "circo-zafra",
    imagen: "assets/enemigos/circo-zafra.png",
    nombre: "Madame Zafra",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 65,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 10, des: 14, con: 14, int: 14, sab: 12, car: 18 },
    habilidades: [
      { nombre: "Chillido (Recarga 5-6)", descripcion: "Cono de 30 pies. Salvación de Sabiduría CD 15. Quien falla recibe 2d8 psíquico y queda asustado." },
      { nombre: "Anuncio (Acción adicional)", descripcion: "Un aliado ataca usando su reacción." }
    ]
  },
  {
    id: "circo-director",
    imagen: "assets/enemigos/circo-director.png",
    nombre: "El Director",
    rol: "Circo Estrellado · Director de pista",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 260,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 14, des: 20, con: 18, int: 16, sab: 18, car: 22 },
    habilidades: [
      { nombre: "Aguja larga (Acción, 3 ataques)", descripcion: "Alcance 10 pies. +9 al impacto. Daño: 1d10+5 perforante. Además inflige 1d8 psíquico." },
      { nombre: "Telón (Recarga 5-6)", descripcion: "Área de 20 pies. Salvación de Destreza CD 17. Quien falla recibe 4d8 contundente y queda apresado." },
      { nombre: "Indicación de escena (Acción legendaria, 1)", descripcion: "Una criatura a 60 pies. Salvación de Sabiduría CD 17. Quien falla se mueve 15 pies." },
      { nombre: "Cambio de escena (Acción legendaria, 1)", descripcion: "Teletransporta a un artista o a sí mismo." },
      { nombre: "Ovación (Acción legendaria, 2)", descripcion: "Una criatura que pueda ver. Salvación de Sabiduría CD 16. Quien falla pierde la reacción." },
      { nombre: "Resistencia legendaria (Pasiva)", descripcion: "Dos veces al día convierte una salvación fallada en éxito." },
      { nombre: "Entreacto (Pasiva)", descripcion: "Bajo 180 PV el escenario se llena de telones." }
    ],
    notas: ["Salvaciones: DES +9, SAB +8, CAR +10.", "Tres acciones legendarias por ronda."]
  },
  {
    id: "circo-lucatiel",
    imagen: "assets/enemigos/circo-lucatiel.png",
    nombre: "Lucatiel",
    rol: "Circo Estrellado · Visitante",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 75,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 14, des: 20, con: 14, int: 12, sab: 14, car: 12 },
    habilidades: [
      { nombre: "Estocada (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +8 al impacto. Daño: 1d8+5 perforante." },
      { nombre: "Visitante (Pasiva)", descripcion: "No actúa en ningún número." }
    ]
  },
  {
    id: "circo-jacinto",
    imagen: "assets/enemigos/circo-jacinto.png",
    nombre: "Jacinto",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 55,
    ca: 17,
    velocidad: "40 pies",
    stats: { fue: 12, des: 19, con: 12, int: 13, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Bumerán de pista (Acción, 2 ataques)", descripcion: "Alcance 60 pies. +7 al impacto. Daño: 1d6+4 cortante." },
      { nombre: "Voltereta (Acción adicional)", descripcion: "Se mueve 15 pies sin provocar ataques de oportunidad." }
    ]
  },
  {
    id: "circo-lisandro",
    imagen: "assets/enemigos/circo-lisandro.png",
    nombre: "Lisandro",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 60,
    ca: 15,
    velocidad: "35 pies",
    stats: { fue: 14, des: 17, con: 14, int: 8, sab: 12, car: 12 },
    habilidades: [
      { nombre: "Brazo de goma (Acción)", descripcion: "Alcance 15 pies. +7 al impacto. Daño: 2d6+3 contundente." },
      { nombre: "Elástico (Pasiva)", descripcion: "Puede atacar desde otra plataforma sin moverse." }
    ]
  },
  {
    id: "circo-fulgencio",
    imagen: "assets/enemigos/circo-fulgencio.png",
    nombre: "Fulgencio",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 65,
    ca: 16,
    velocidad: "45 pies",
    stats: { fue: 14, des: 18, con: 14, int: 10, sab: 10, car: 12 },
    habilidades: [
      { nombre: "Palo de equilibrio (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d8+4 contundente." },
      { nombre: "Carrera (Acción adicional)", descripcion: "Hace la acción de correr." }
    ]
  },
  {
    id: "circo-gumersindo",
    imagen: "assets/enemigos/circo-gumersindo.png",
    nombre: "Gumersindo",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 75,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 16, des: 14, con: 16, int: 8, sab: 10, car: 12 },
    habilidades: [
      { nombre: "Latigazo de cuerpo (Acción)", descripcion: "Alcance 10 pies. +7 al impacto. Daño: 2d8+3 contundente." },
      { nombre: "Caída en plancha (Recarga 5-6)", descripcion: "Área de 10 pies. Salvación de Destreza CD 15. Quien falla recibe 3d8 contundente y queda derribado." }
    ]
  },
  {
    id: "circo-melisenda",
    imagen: "assets/enemigos/circo-melisenda.png",
    nombre: "Melisenda",
    rol: "Circo Estrellado · Acróbatas",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 70,
    ca: 17,
    velocidad: "30 pies, trepa 30",
    stats: { fue: 12, des: 18, con: 14, int: 12, sab: 14, car: 16 },
    habilidades: [
      { nombre: "Cinta de raso (Acción)", descripcion: "Alcance 15 pies. +7 al impacto. Daño: 2d6+4 cortante. El objetivo queda apresado (CD 15)." },
      { nombre: "Tirón (Reacción)", descripcion: "Acerca 10 pies a quien ella tenga apresado." }
    ]
  },
  {
    id: "circo-prudencio",
    imagen: "assets/enemigos/circo-prudencio.png",
    nombre: "Prudencio",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Bestia del circo",
    nivel: 7,
    pv: 70,
    ca: 15,
    velocidad: "25 pies",
    stats: { fue: 16, des: 10, con: 18, int: 3, sab: 10, car: 8 },
    habilidades: [
      { nombre: "Lengüetazo (Acción)", descripcion: "Alcance 15 pies. +6 al impacto. Daño: 1d8+3 contundente." },
      { nombre: "Inflarse (Recarga 5-6)", descripcion: "Criaturas a 5 pies. Salvación de Fuerza CD 15. Quien falla sale empujado 15 pies y recibe 2d6 contundente." }
    ]
  },
  {
    id: "circo-sinforoso",
    imagen: "assets/enemigos/circo-sinforoso.png",
    nombre: "Sinforoso",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Bestia del circo",
    nivel: 7,
    pv: 85,
    ca: 15,
    velocidad: "30 pies, vuela 40",
    stats: { fue: 18, des: 16, con: 16, int: 4, sab: 12, car: 8 },
    habilidades: [
      { nombre: "Colmillos (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+4 perforante." },
      { nombre: "Constricción (Acción adicional)", descripcion: "Una criatura a 5 pies. Salvación de Fuerza CD 15. Quien falla queda apresado." }
    ]
  },
  {
    id: "circo-obdulio",
    imagen: "assets/enemigos/circo-obdulio.png",
    nombre: "Obdulio",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Bestia del circo",
    nivel: 7,
    pv: 95,
    ca: 16,
    velocidad: "25 pies",
    stats: { fue: 20, des: 8, con: 18, int: 3, sab: 10, car: 6 },
    habilidades: [
      { nombre: "Trompazo (Acción)", descripcion: "Alcance 10 pies. +7 al impacto. Daño: 2d10+5 contundente." },
      { nombre: "Coraza (Pasiva)", descripcion: "Tiene ventaja contra ser empujado o derribado." }
    ]
  },
  {
    id: "circo-arsenio",
    imagen: "assets/enemigos/circo-arsenio.png",
    nombre: "Arsenio",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Bestia del circo",
    nivel: 7,
    pv: 55,
    ca: 16,
    velocidad: "10 pies, vuela 60",
    stats: { fue: 12, des: 18, con: 12, int: 4, sab: 15, car: 8 },
    habilidades: [
      { nombre: "Picado (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d6+4 perforante." },
      { nombre: "Vuelo de paso (Pasiva)", descripcion: "No provoca ataques de oportunidad al volar." }
    ]
  },
  {
    id: "circo-clodoveo",
    imagen: "assets/enemigos/circo-clodoveo.png",
    nombre: "Clodoveo",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Bestia del circo",
    nivel: 7,
    pv: 80,
    ca: 16,
    velocidad: "40 pies",
    stats: { fue: 18, des: 15, con: 16, int: 4, sab: 12, car: 8 },
    habilidades: [
      { nombre: "Mordisco (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+4 perforante." },
      { nombre: "Zarpazo (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d8+4 cortante." }
    ]
  },
  {
    id: "circo-nemesio",
    imagen: "assets/enemigos/circo-nemesio.png",
    nombre: "Nemesio",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Bestia del circo",
    nivel: 7,
    pv: 90,
    ca: 15,
    velocidad: "20 pies",
    stats: { fue: 19, des: 8, con: 18, int: 4, sab: 14, car: 6 },
    habilidades: [
      { nombre: "Cornada (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+4 perforante." },
      { nombre: "Escupitajo (Recarga 5-6)", descripcion: "Línea de 30 pies. Salvación de Destreza CD 15. Quien falla recibe 4d6 ácido." },
      { nombre: "Muchos ojos (Pasiva)", descripcion: "No se le puede sorprender." }
    ]
  },
  {
    id: "circo-wenceslao",
    imagen: "assets/enemigos/circo-wenceslao.png",
    nombre: "Wenceslao",
    rol: "Circo Estrellado · Animales",
    tipo: "Bestia",
    raza: "Bestia del circo",
    nivel: 7,
    pv: 85,
    ca: 17,
    velocidad: "30 pies, vuela 50",
    stats: { fue: 17, des: 15, con: 16, int: 6, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Mordisco (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d10+4 perforante." },
      { nombre: "Aliento de humo (Recarga 6)", descripcion: "Cono de 15 pies. Salvación de Constitución CD 15. Quien falla recibe 4d6 fuego." }
    ]
  },
  {
    id: "circo-primitivo",
    imagen: "assets/enemigos/circo-primitivo.png",
    nombre: "Primitivo",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 75,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 16, des: 12, con: 16, int: 8, sab: 10, car: 14 },
    habilidades: [
      { nombre: "Abrazo (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d6+3 contundente. El objetivo queda apresado (CD 15)." },
      { nombre: "Sonrisa fija (Pasiva)", descripcion: "Los ataques de oportunidad no lo asustan ni lo distraen." }
    ]
  },
  {
    id: "circo-eusebio",
    imagen: "assets/enemigos/circo-eusebio.png",
    nombre: "Eusebio",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 90,
    ca: 15,
    velocidad: "25 pies",
    stats: { fue: 18, des: 10, con: 18, int: 6, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Zarpa (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d10+4 contundente." },
      { nombre: "Sacudida (Reacción)", descripcion: "Cuando recibe daño, reduce el daño en 1d10+4." }
    ]
  },
  {
    id: "circo-inocencio",
    imagen: "assets/enemigos/circo-inocencio.png",
    nombre: "Inocencio",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 70,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 12, des: 14, con: 14, int: 14, sab: 16, car: 14 },
    habilidades: [
      { nombre: "Puntero (Acción)", descripcion: "Alcance 60 pies. +7 al impacto. Daño: 2d8+3 psíquico." },
      { nombre: "Cara en blanco (Recarga 5-6)", descripcion: "Una criatura a 30 pies. Salvación de Sabiduría CD 15. Quien falla pierde su reacción y su acción adicional." }
    ]
  },
  {
    id: "circo-telesforo",
    imagen: "assets/enemigos/circo-telesforo.png",
    nombre: "Telésforo",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 65,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 14, des: 14, con: 14, int: 10, sab: 12, car: 16 },
    habilidades: [
      { nombre: "Cabezazo (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +6 al impacto. Daño: 1d10+3 contundente." },
      { nombre: "Mueca (Recarga 5-6)", descripcion: "Cono de 15 pies. Salvación de Sabiduría CD 15. Quien falla queda asustado hasta el final de su turno." }
    ]
  },
  {
    id: "circo-leopoldo",
    imagen: "assets/enemigos/circo-leopoldo.png",
    nombre: "Leopoldo",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 75,
    ca: 15,
    velocidad: "35 pies",
    stats: { fue: 16, des: 15, con: 16, int: 8, sab: 10, car: 17 },
    habilidades: [
      { nombre: "Agarrón (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d6+3 contundente." },
      { nombre: "Carcajada (Recarga 5-6)", descripcion: "20 pies de radio. Salvación de Sabiduría CD 15. Quien falla recibe 2d8 psíquico." }
    ]
  },
  {
    id: "circo-fabiola",
    imagen: "assets/enemigos/circo-fabiola.png",
    nombre: "Fabiola",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 55,
    ca: 17,
    velocidad: "40 pies, trepa 30",
    stats: { fue: 10, des: 19, con: 12, int: 10, sab: 14, car: 15 },
    habilidades: [
      { nombre: "Arañazo (Acción, 3 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d6+4 cortante." },
      { nombre: "Escabullirse (Acción adicional)", descripcion: "Se esconde o se destraba." }
    ]
  },
  {
    id: "circo-robustiano",
    imagen: "assets/enemigos/circo-robustiano.png",
    nombre: "Robustiano",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 95,
    ca: 15,
    velocidad: "20 pies",
    stats: { fue: 19, des: 6, con: 19, int: 6, sab: 10, car: 8 },
    habilidades: [
      { nombre: "Mazazo (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d10+4 contundente." },
      { nombre: "Piezas sueltas (Pasiva)", descripcion: "Los críticos contra él cuentan como golpes normales." }
    ]
  },
  {
    id: "circo-ulpiano",
    imagen: "assets/enemigos/circo-ulpiano.png",
    nombre: "Ulpiano",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 70,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 16, des: 14, con: 15, int: 8, sab: 10, car: 12 },
    habilidades: [
      { nombre: "Mordida (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+3 perforante." },
      { nombre: "Embestir (Acción adicional)", descripcion: "Se mueve hasta su velocidad en línea recta hacia un enemigo." }
    ]
  },
  {
    id: "circo-odilon",
    imagen: "assets/enemigos/circo-odilon.png",
    nombre: "Odilón",
    rol: "Circo Estrellado · Fenómenos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 80,
    ca: 18,
    velocidad: "30 pies",
    stats: { fue: 16, des: 16, con: 14, int: 10, sab: 12, car: 10 },
    habilidades: [
      { nombre: "Arista (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d6+3 cortante." },
      { nombre: "Mosaico (Pasiva)", descripcion: "Quien le acierte cuerpo a cuerpo recibe 1d4 cortante." }
    ]
  },
  {
    id: "circo-leocadio",
    imagen: "assets/enemigos/circo-leocadio.png",
    nombre: "Leocadio",
    rol: "Circo Estrellado · Músicos",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 75,
    ca: 18,
    velocidad: "25 pies",
    stats: { fue: 18, des: 10, con: 16, int: 10, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Golpe de campana (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+4 contundente." },
      { nombre: "Parachoques (Reacción)", descripcion: "Suma +2 a la CA de un aliado a 5 pies." }
    ]
  },
  {
    id: "circo-saturnino",
    imagen: "assets/enemigos/circo-saturnino.png",
    nombre: "Saturnino",
    rol: "Circo Estrellado · Músicos",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 65,
    ca: 17,
    velocidad: "25 pies",
    stats: { fue: 14, des: 12, con: 16, int: 10, sab: 12, car: 15 },
    habilidades: [
      { nombre: "Pabellón (Acción)", descripcion: "Alcance 5 pies. +6 al impacto. Daño: 1d10+3 contundente." },
      { nombre: "Nota sostenida (Recarga 5-6)", descripcion: "Línea de 30 pies. Salvación de Constitución CD 15. Quien falla recibe 4d6 trueno." }
    ]
  },
  {
    id: "circo-heliodoro",
    imagen: "assets/enemigos/circo-heliodoro.png",
    nombre: "Heliodoro",
    rol: "Circo Estrellado · Músicos",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 80,
    ca: 18,
    velocidad: "25 pies",
    stats: { fue: 17, des: 12, con: 16, int: 10, sab: 10, car: 14 },
    habilidades: [
      { nombre: "Sable de desfile (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d8+4 cortante." },
      { nombre: "Toque de ataque (Recarga 5-6)", descripcion: "20 pies de radio. Salvación de Constitución CD 15. Quien falla recibe 2d8 trueno." }
    ]
  },
  {
    id: "circo-hipolito",
    imagen: "assets/enemigos/circo-hipolito.png",
    nombre: "Hipólito",
    rol: "Circo Estrellado · Músicos",
    tipo: "Humanoide",
    raza: "Músico de bronces",
    nivel: 7,
    pv: 70,
    ca: 15,
    velocidad: "35 pies",
    stats: { fue: 18, des: 13, con: 16, int: 8, sab: 10, car: 13 },
    habilidades: [
      { nombre: "Manotazo (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d8+4 contundente." },
      { nombre: "Alarido (Recarga 4-6)", descripcion: "Cono de 15 pies. Salvación de Sabiduría CD 15. Quien falla recibe 2d6 psíquico." }
    ]
  },
  {
    id: "circo-pancracio",
    imagen: "assets/enemigos/circo-pancracio.png",
    nombre: "Pancracio",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 85,
    ca: 15,
    velocidad: "25 pies",
    stats: { fue: 18, des: 10, con: 17, int: 8, sab: 10, car: 12 },
    habilidades: [
      { nombre: "Panzazo (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+4 contundente." },
      { nombre: "Aplastar (Acción adicional)", descripcion: "Una criatura derribada a 5 pies. Salvación de Fuerza CD 15. Quien falla queda apresado." }
    ]
  },
  {
    id: "circo-dalila",
    imagen: "assets/enemigos/circo-dalila.png",
    nombre: "Dalila",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 60,
    ca: 16,
    velocidad: "35 pies",
    stats: { fue: 10, des: 18, con: 12, int: 12, sab: 12, car: 17 },
    habilidades: [
      { nombre: "Globo afilado (Acción)", descripcion: "Alcance 60 pies. +7 al impacto. Daño: 2d6+4 perforante." },
      { nombre: "Color (Acción adicional)", descripcion: "Un aliado a 30 pies gana ventaja en su próximo ataque." }
    ]
  },
  {
    id: "circo-nicanor",
    imagen: "assets/enemigos/circo-nicanor.png",
    nombre: "Nicanor",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 70,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 16, des: 13, con: 15, int: 12, sab: 12, car: 14 },
    habilidades: [
      { nombre: "Guantazo (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d10+3 contundente." },
      { nombre: "Cara de pocos amigos (Acción adicional)", descripcion: "Una criatura a 30 pies. Salvación de Sabiduría CD 15. Quien falla tiene desventaja en su próximo ataque." }
    ]
  },
  {
    id: "circo-crispin",
    imagen: "assets/enemigos/circo-crispin.png",
    nombre: "Crispín",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 80,
    ca: 16,
    velocidad: "40 pies",
    stats: { fue: 14, des: 17, con: 15, int: 13, sab: 13, car: 18 },
    habilidades: [
      { nombre: "Dentellada (Acción)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 2d8+4 perforante." },
      { nombre: "Risa de desagüe (Recarga 5-6)", descripcion: "Cono de 30 pies. Salvación de Sabiduría CD 15. Quien falla recibe 3d8 psíquico y queda asustado." }
    ]
  },
  {
    id: "circo-melquiades",
    imagen: "assets/enemigos/circo-melquiades.png",
    nombre: "Melquíades",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 65,
    ca: 15,
    velocidad: "30 pies",
    stats: { fue: 14, des: 15, con: 14, int: 14, sab: 12, car: 15 },
    habilidades: [
      { nombre: "Bastón (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +6 al impacto. Daño: 1d8+3 contundente." },
      { nombre: "Pregón (Acción adicional)", descripcion: "Un aliado a 30 pies se mueve 10 pies con su reacción." }
    ]
  },
  {
    id: "circo-benicio",
    imagen: "assets/enemigos/circo-benicio.png",
    nombre: "Benicio",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 40,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 8, des: 17, con: 12, int: 10, sab: 10, car: 15 },
    habilidades: [
      { nombre: "Matraca (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +6 al impacto. Daño: 1d6+3 contundente." },
      { nombre: "Pequeñín (Pasiva)", descripcion: "Tiene ventaja si un aliado está junto al objetivo." }
    ]
  },
  {
    id: "circo-aniceto",
    imagen: "assets/enemigos/circo-aniceto.png",
    nombre: "Aniceto",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 75,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 13, des: 15, con: 16, int: 15, sab: 15, car: 16 },
    habilidades: [
      { nombre: "Chispa de colores (Acción)", descripcion: "Alcance 60 pies. +7 al impacto. Daño: 2d8+3 fuego." },
      { nombre: "Bombín (Recarga 5-6)", descripcion: "10 pies de radio. Salvación de Destreza CD 15. Quien falla recibe 4d6 fuego." }
    ]
  },
  {
    id: "circo-delfina",
    imagen: "assets/enemigos/circo-delfina.png",
    nombre: "Delfina",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 55,
    ca: 16,
    velocidad: "30 pies",
    stats: { fue: 10, des: 16, con: 13, int: 13, sab: 14, car: 17 },
    habilidades: [
      { nombre: "Abanico (Acción, 2 ataques)", descripcion: "Alcance 5 pies. +7 al impacto. Daño: 1d8+3 cortante." },
      { nombre: "Venda de seda (Acción adicional)", descripcion: "Un artista a 30 pies recupera 2d6+3 PV." }
    ]
  },
  {
    id: "circo-otilia",
    imagen: "assets/enemigos/circo-otilia.png",
    nombre: "Otilia",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 50,
    ca: 15,
    velocidad: "20 pies",
    stats: { fue: 8, des: 11, con: 12, int: 16, sab: 15, car: 15 },
    habilidades: [
      { nombre: "Collar de cuentas (Acción)", descripcion: "Alcance 15 pies. +6 al impacto. Daño: 2d6+3 contundente." },
      { nombre: "Reproche (Recarga 5-6)", descripcion: "Una criatura a 30 pies. Salvación de Sabiduría CD 15. Quien falla pierde la reacción y recibe 2d8 psíquico." }
    ]
  },
  {
    id: "circo-pascasio",
    imagen: "assets/enemigos/circo-pascasio.png",
    nombre: "Pascasio",
    rol: "Circo Estrellado · Payasos",
    tipo: "Humanoide",
    raza: "Humano",
    nivel: 7,
    pv: 60,
    ca: 17,
    velocidad: "30 pies",
    stats: { fue: 12, des: 19, con: 13, int: 10, sab: 10, car: 14 },
    habilidades: [
      { nombre: "Malabares (Acción, 3 ataques)", descripcion: "Alcance 60 pies. +7 al impacto. Daño: 1d6+4 contundente." },
      { nombre: "Atrapar (Reacción)", descripcion: "Reduce el daño de un proyectil en 1d10+4." }
    ]
  }
];
