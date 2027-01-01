# La Fractura: Conquista (modo aparte)

Diseño del 28-dic-2026, con las decisiones del usuario. Nada programado todavía.

## Decisiones tomadas

- **Mapa común** sobre el mapa real del compendio. Jugadores y máquina atacan y toman lugares de verdad.
- **Ataques de la máquina con aviso**: se anuncian antes, con el nivel y el tamaño de la fuerza.
- **Escudo tras una defensa** que aguanta el asalto de un jugador, para que nadie encadene ataques y dé tiempo a reponer las defensas.
- **Asaltos asíncronos**: el defensor deja preparada la defensa y la máquina la juega por él. Se pueden ver las repeticiones, con límite.
- **El ejército del Cuartel**. Los soldados de guarnición **sí pueden ir a otras guerras**.
- **Manías y especializaciones nuevas** que salen de pelear en este modo.
- **Temporada de 1 mes** para probar.
- **Servidor aparte en Cloudflare**, sin cargar la base de datos de Supabase.
- **Asaltos al día**: los mide Claude una vez creado el mundo, según su tamaño.

## 1. El mundo

- **Lugares**: los 362 puntos de `data/mapa.js` (los del compendio, con sus fichas). Cada uno tiene un tipo según sus etiquetas: capital, ciudad, fortaleza, aldea o ruinas. Ese tipo da sus defensas de partida, cuánto rinde y cuánta guarnición cabe.
- **Vecinos**: dos lugares son vecinos si los une un camino de `data/mapa-mundo.json` o si están cerca. Por mar se llega por las rutas marítimas. Solo se ataca un lugar vecino de uno tuyo.
- **Reparto al empezar**: cada reino del mapa pertenece a la máquina de su facción. Cada jugador empieza con una fortaleza propia en una zona libre del reino de su facción.
- **Quién gana**: puntúa cada facción por los lugares que tienen sus jugadores y su máquina, pesando más capitales y fortalezas. Al cerrar la temporada gana la facción con más puntos. También hay clasificación de jugadores.
- **Rinde y mantiene**: cada lugar rinde oro y materiales al día y pide guarnición. Quien se extiende demasiado queda con lugares mal defendidos. Eso frena el crecimiento sin topes artificiales.
- **Protección**: un jugador nuevo, o uno que lleva días sin entrar, tiene su fortaleza inicial protegida un tiempo.

## 2. La máquina

- Cada pocas horas, la máquina de cada facción elige lugares vecinos débiles para atacar, de jugadores o de otra máquina.
- **Aviso**: el ataque se anuncia horas antes, con «Fuerza de Okran, nivel 3, unas 9 tropas, llega en 6 h». El defensor puede reforzar la guarnición o las defensas mientras tanto.
- El combate se resuelve solo en el servidor, máquina contra máquina, con la defensa que dejó el dueño. Queda su repetición.
- Si el dueño está conectado cuando llega el ataque, puede ver la repetición al terminar. No hace falta estar.

## 3. Los asaltos entre jugadores

- **Atacar**: eliges un lugar vecino, tu contingente y juegas la batalla en el tablero de La Fractura contra la defensa, que lleva la máquina.
- **Mapa del asalto**: es pequeño y sale del propio lugar, con su terreno, sus murallas, puerta, torres, foso y trampas. No es un mapa entero de guerra.
- **Resultado**: si ganas, el lugar es tuyo con los daños que le hiciste. Si pierdes, el defensor gana un escudo de unas horas.
- **Sin trampas**: el navegador manda la semilla y la lista de órdenes. El Worker vuelve a jugar la batalla con el mismo motor y solo da por bueno lo que de verdad pasa.
- **Límites**: el escudo tras defender y un tope de asaltos al día que se medirá con el mundo creado.

## 4. La defensa que deja el dueño

- **Guarnición**: soldados del Cuartel asignados a ese lugar, con tope según el tipo. Pueden seguir yendo a otras guerras. Cuando llega un ataque se usa el soldado tal como está ese día: si murió o está convaleciente, falta.
- **Estructuras**, que se pagan con lo que rinden tus lugares:
  - Muralla y puerta: hay que romperlas o rodearlas.
  - Torre: dispara a los que se acercan.
  - Foso: frena a quien lo cruza.
  - Trampas: escondidas.
  - Cuartel de levas: si no hay guarnición suficiente, salen reclutas sin historia.
- **Los daños se quedan**: una muralla rota sigue rota hasta que la reparas, con tiempo y materiales.
- **Conducta de la máquina** (una por lugar):
  - Aguantar en la muralla: no sale nunca.
  - Salir a por ellos: ataca en cuanto los ve.
  - Emboscada: espera escondida y golpea de flanco.
  - Proteger al capitán: todo gira alrededor del mejor soldado.

## 5. El ejército del Cuartel en este modo

- Es el mismo: soldados, líder, consejeros, familias, reliquias.
- La experiencia y las muertes cuentan en la campaña.
- **Manías nuevas**, que se cuentan solas como las de ahora:

  | Manía | Se gana | Da |
  |---|---|---|
  | Escalador | subir muchas murallas | cruza la muralla sin parar |
  | Guardián de muralla | defender muchas veces | +1 de defensa sobre la muralla |
  | Zapador | romper muchas puertas y murallas | más daño a estructuras |
  | Vigía | ver muchos ataques venir | +1 de visión defendiendo |
  | Veterano de asedios | muchos asaltos con vida | +1 de vida en asaltos |

- **Especializaciones nuevas** (al ascender, como las de ahora):
  - Ingeniero de asedio: daño doble a estructuras.
  - Defensor de muralla: golpea primero desde la muralla.
  - Rastreador: ve y desarma trampas.
  - Abanderado: los de su compañía no huyen cuando cae la puerta.

## 6. Repeticiones

- Una repetición es la semilla y la lista de órdenes: unos pocos KB. El navegador la vuelve a jugar con el motor.
- Por jugador se guardan las últimas 10, más 3 fijadas que no se borran. Las demás se borran a los 30 días.
- Se guardan en R2, el almacén de archivos de Cloudflare, y no en la base de datos.

## 7. La temporada

- Dura 1 mes.
- Al cerrar se guardan el marcador, los ganadores y las mejores repeticiones. El mapa vuelve al reparto inicial.
- Los soldados conservan lo que ganaron, y los muertos siguen muertos.
- Premios: por decidir.

## 8. El servidor (Cloudflare)

- **Worker**: recibe las acciones, vuelve a jugar los asaltos y cada pocas horas genera los ataques de la máquina con un cron.
- **D1** (base de datos): temporadas, lugares, dueños, defensas, guarniciones, avisos y asaltos.
- **R2**: las repeticiones.
- **Cuentas**: los jugadores entran con su cuenta de siempre. El Worker comprueba el pase de Supabase con su clave pública y no toca su base de datos.
- **Plan gratuito**: comprobarlo antes de empezar. De memoria son unas 100.000 peticiones al día, 5 GB en D1, 10 GB en R2 y sin coste por tráfico de salida.
- **Tráfico**: el mapa se pide una vez y luego solo los cambios desde la última vez, nunca el mapa entero cada vez.
- **Qué tiene que hacer el usuario**: crear la cuenta de Cloudflare e iniciar sesión con `wrangler login`. Claude no crea cuentas.

## 9. Orden de trabajo

1. Mapa del mundo como grafo (lugares, tipos, vecinos) y mapa de asalto de un lugar. En local, sin servidor.
2. Estructuras y conductas de defensa en el motor, con pruebas en Node.
3. Simulación de una temporada entera con bots para medir cuántos asaltos al día aguanta el mundo, y ajustar escudos, rendimiento y mantenimiento.
4. Worker, D1 y R2 en local con `wrangler dev`.
5. Pantallas: el mapa de la temporada, preparar la defensa, avisos, asaltar y repeticiones.
6. Manías y especializaciones nuevas.
7. Subir a Cloudflare y abrir una temporada de prueba.

## Por decidir más adelante

- Premios de la temporada.
- Si la máquina también puede perder su reino entero.
- Nombre definitivo del modo («Conquista» es provisional).

## Estado (28-dic-2026, en local, sin subir)

**Hecho**
- `js/fractura-conquista.js`: el mundo como grafo.
  - 338 lugares de `data/mapa.js` (sin continentes ni regiones): 22 capitales, 14 fortalezas, 71 ciudades, 119 aldeas, 1 ruinas y 111 parajes.
  - Vecinos por caminos, rutas de mar y cercanía, de 3 a 4 de media. Todo conectado.
  - Reino de cada lugar por los polígonos de `data/mapa-mundo.json`.
  - Reparto inicial: 13 máquinas con 9 a 30 lugares cada una y 160 lugares libres.
  - El Imperio de Balutia solo empieza con Kretor. La Compañía Dorada empieza en Har y los Hijos del Acero en Fel (provisional).
  - Dibujo de comprobación: `tools/fractura-retratos/hojas/conquista_mundo.png`.
- `FracturaMotor.crearAsalto`: el tablero de asalto.
  - 16 × 11 casillas. Recinto amurallado con puerta al oeste, torres en las esquinas, foso y trampas. El torreón es la ciudad del defensor.
  - Las piezas tienen vida según su nivel y lo roto en asaltos anteriores sigue roto.
  - El dueño pasa por sus murallas y se sube a ellas (+2 de defensa, +3 en torre y +1 de alcance desde la torre). Los voladores sobrevuelan murallas y puertas.
  - Romper piedra: las máquinas de asedio, la pólvora y los gigantes hacen el doble; las flechas, un tercio.
  - Las torres disparan al empezar el turno de su dueño.
  - Victoria: el atacante gana si acaba su turno en el torreón; el defensor, si aguanta 12 rondas. Sin economía ni niebla.
- `js/fractura-asalto.js`: la máquina del asalto.
  - El atacante va por el camino más barato al torreón contando la piedra.
  - El defensor sigue su conducta y tapa el torreón si hace falta.
- `C.cerrarAsalto`: experiencia, manías, heridas y muertes de un asalto en la campaña.
- El tablero 2D dibuja murallas almenadas, puerta con herrajes, torres con la bandera del dueño, grietas según la vida y el foso.
- Asalto de prueba en la página: `fractura-guerra.html?f=<facción>&asalto=1&tipo=fortaleza&conducta=muralla&tablero=2d`. No toca la campaña.
- El tablero 3D de otra sesión todavía no entiende los asaltos y se queda en negro.

**Medido** (`tools/probar-fractura-asalto.js`, `tools/simular-conquista.js`)
- Con fuerzas iguales el atacante casi nunca gana. Para tomar una aldea hace falta el doble de tropas, y las fortalezas y capitales aguantan incluso a dos contra uno. La conducta «salir a por ellos» es la más arriesgada para el defensor.
- Temporada de 30 días con 12 bots:

  | Asaltos al día | Asaltos | Gana el atacante | Lugares que cambian al día | Muertos por bot al mes |
  |---|---|---|---|---|
  | 2 | 789 | 80 % | 21 | 24,5 |
  | 4 | 1092 | 82 % | 30 | 26 |

  Con más de 4 no cambia nada: los bots se quedan sin soldados libres. Los bots eligen siempre lo más flojo, de ahí el 80 %.
- Propuesta de límite: 3 asaltos al día por jugador.

**Manías nuevas** (umbral: más o menos el 5 % de soldados más curtidos en cada cosa en esas temporadas; solo cuentan en los asaltos)

| Manía | Se gana | Da |
|---|---|---|
| Zapador | 25 golpes a piedra | +1 de daño a murallas, puertas y torres |
| Rompepuertas | 3 puertas rotas | daño doble a las puertas |
| Asalta torreones | 5 torreones tomados | +1 de movimiento al asaltar |
| Lobo de patio | 15 ataques dentro de la muralla enemiga | +1 de ataque ahí |
| Rata de foso | 5 fosos cruzados | el foso no le frena |
| Veterano de asedios | 20 asaltos | +2 de vida en los asaltos |
| Guardián de muralla | 4 defensas y 3 golpes desde la muralla | +1 de defensa sobre su muralla |
| Perro suelto | 3 ataques fuera de su muralla al defender | +1 de ataque ahí |

**Especializaciones nuevas**: Ingeniero de asedio (daño doble a la piedra), Defensor de muralla (+1 de defensa y golpe primero sobre su muralla), Asaltante (+1 de ataque y +1 de movimiento dentro de la muralla enemiga) y Rastreador (no cae en trampas).

**Falta**
- Pantallas del mapa de la temporada, preparar la defensa (guarnición, estructuras, conducta), avisos y repeticiones.
- El Worker de Cloudflare.
- Equilibrar la máquina (gana el 70-78 % de sus ataques) y las guarniciones de los bots.

## Mapa propio (28-dic-2026, decisión del usuario)

El mapa de Conquista ya no sigue la geografía del compendio. Son fragmentos que flotan en la Fractura, unidos por puentes, con nombres de lugares y regiones del compendio. Lo genera `FracturaConquista.generarMundo(LUGARES, { huecosJugador, semilla })`.
- **Anillo exterior**: una provincia de partida por facción y una por cada hueco de jugador, todas con la misma forma: capital, 2 ciudades, 2 aldeas y un paraje. Los huecos se reparten entre las facciones y quedan libres hasta que entra un jugador, que recibe la provincia entera con su capital como fortaleza.
- **Entre cada dos provincias de partida**: una tierra de nadie libre (fortaleza, ciudad, 2 aldeas, paraje).
- **Anillo interior**: una provincia más rica por cada tres de fuera, unida a ellas y a sus vecinas.
- **Centro**: el Corazón de la Fractura, lo que más vale.
- Las provincias libres no se llaman como el reino de ninguna facción y no se repite ningún nombre.
- Con 13 facciones y 11 huecos: 57 provincias y 310 lugares. Todas las facciones empiezan con lo mismo.
- Dibujo: `tools/fractura-retratos/hojas/conquista_mapa_propio.png`.
- Límite acordado: 3 asaltos al día por jugador.
- El mapa real (`construirMundo`) sigue disponible para pruebas (`MAPA=real` en la simulación).
- Temporada simulada en el mapa propio (30 días, 12 bots, 3 asaltos al día): 988 asaltos; el atacante gana el 71 %; cambian de manos unos 23 lugares al día. Los bots empiezan con 6 lugares y acaban con 9 a 15; ninguno queda eliminado. La máquina gana el 81 % de sus 398 ataques y cada bot pierde unos 30 soldados al mes. Los umbrales de las manías siguen valiendo (golpes a la piedra p95 = 35, torreones p95 = 6, ataques intramuros p95 = 14).

## La página (29-dic-2026, en local, sin subir)

`conquista.html` + `js/conquista.js` + `css/conquista.css`, enlazada desde la portada de La Fractura. Pestañas: Mapa, Mis tierras, Asedio, Avisos, Repeticiones, Marcador, Cómo se juega. Usa los ejércitos del Cuartel (`Red.listarEjercitos`) y la skin de la facción.

- **Temporada local** hasta tener el servidor: `localStorage.fracturaConquista`. Al abrir la página, `FracturaConquista.avanzar` la pone al día hora a hora: gloria diaria (lo que valen tus lugares), reparación de 2 piezas rotas por lugar y día, avisos de la máquina cada 12 h (llegan en 6 h, 12 con atalaya; si tiene un jugador al lado, la mitad de las veces va a por él) y la resolución de los que llegan. Contra un jugador se juega el asalto de verdad con `FracturaAsalto.simular`, su guarnición y sus defensas, y se guarda la repetición. Entre máquinas y contra libres se resuelve por fuerzas.
- **Gloria**: 20 al entrar, el valor diario de los lugares, +5 y el valor del lugar al tomarlo, +3 al aguantar una defensa. Paga las mejoras (`MEJORAS` en `js/fractura-conquista.js`, con coste por nivel).
- **Asaltar**: un vecino de lo tuyo, sin escudo ni protección, 3 al día (se cuenta al salir). Se eligen hasta 12 soldados: entran 8 y el resto va a la reserva de refuerzos. Va por `sessionStorage.conquistaAsalto` a `fractura-guerra.html?conquista=1`. Al terminar, `cerrarAsalto` deja bajas y experiencia en el ejército y `localStorage.conquistaResultado` lleva el lugar, lo roto y la repetición de vuelta.
- **Escudos**: 12 h tras aguantar, 6 h tras tomar un lugar, 3 días al entrar.
- **Repeticiones**: `localStorage.conquistaRepeticiones`, las últimas 10 más 3 fijadas, 30 días. Se ven en `fractura-guerra.html?repeticion=<id>` paso a paso o por turnos, reaplicando `est.asalto.acciones` desde `est.asalto.cfg`. `cfg.disposicion` ("mapa"/"basica") fija qué tablero se usó para que salga idéntica.
- Para el 3D: `est.asalto.decor` (dibujo del diseñador) y `est.asalto.escalas = [{x, y, dx, dy}]`.
- Prueba: `node tools/probar-conquista-pagina.js` (repetición idéntica en los 4 tipos y temporada de 10 días).

Medición con el mapa grande de `fractura-asalto-mapa.js`, sin mejoras de asedio ni reserva (`tools/probar-fractura-asalto.js`): la aldea cae con 9 contra 6 (67-100 %), la ciudad con 12 contra 6 (67-100 %), la fortaleza casi nunca (0-50 % con 12 contra 6) y la capital nunca. Para fortalezas y capitales hacen falta refuerzos y mejoras de asedio. Con ellas la máquina de la sesión del 3D tomó aldea y ciudad en 5 rondas, la fortaleza en 7 y la capital en 9.

### Edificios del patio (29-dic-2026, aprobado por el usuario)

Zonas con `edificio: true` de `fractura-asalto-mapa.js`. `est.asalto.zonaDe[id]` = dueño; empiezan del defensor y pasan al bando que acaba su turno dentro sin enemigos (evento `zona`). Cifras en `FM.EDIFICIOS_ASALTO`.

| Edificio | Efecto |
|---|---|
| Cuartel | El defensor saca 1 recluta cada 4 rondas (con Milicia: cada 3, hasta 2). Tomado, se corta. |
| Almacén | Si lo tiene el atacante, no hay aceite hirviendo. |
| Herrería | +1 de ataque para el atacante si la arrebata. |
| Establos | +1 de movimiento para el atacante si los arrebata. |
| Capilla | Cura 3 a las tropas de su dueño en ella o pegadas. |
| Pozo, casas, mercado | Sin efecto. |

Herrería y establos no dan bono al defensor: dándoselo desde el principio, la ciudad con 12 contra 6 bajaba del 67-100 % al 0-33 %. Con el ajuste queda en 33-83 %. La máquina atacante, ya dentro, ocupa edificios en el orden cuartel, almacén, herrería, capilla, establos. Pruebas: `node tools/probar-fractura-edificios.js` y la parte final de `tools/probar-fractura-mejoras.js`.

### Cargas de asedio y refuerzo de la máquina (29-dic-2026, aprobado por el usuario)

Antes todo el asedio se compraba una vez para toda la temporada: la catapulta llegaba el día 2, el asedio entero hacia el día 10, y al final caía cualquier fortaleza. Además la máquina nunca mejoraba lo suyo.

- **Cargas**: catapulta (14), zapadores (12) e infiltrado (12) se gastan. Se puede tener hasta 3 de cada (`jt.asedio[k]` es un número; un `true` de una temporada vieja vale 1). En el cuadro de asalto se eligen; por defecto van contra fortalezas y capitales y no contra lo demás. `CQ.asedioParaAsalto(temp, jugador, llevar)` da las banderas para `cfg.atacante.asedio` y gasta una de cada carga elegida. El motor no cambia, así que las repeticiones viejas siguen valiendo.
- **Permanentes**: escalas, ariete, mantas, refuerzos rápidos y magos de asedio (115 en total).
- **La máquina se refuerza**: cada día, `CQ.reforzarMaquina` puede subir una defensa de sus capitales (35 %, tope 7), fortalezas (30 %, tope 6) y ciudades (15 %, tope 3). Elige al azar entre muralla, puerta, torres, trampas, arqueros, rastrillo, aceite, foso y puente, respetando máximos y requisitos. Usa un azar aparte (semilla de la temporada y hora), así que no altera los avisos. Lo añadido queda en `defensas.maquina` y `quitarRefuerzosMaquina` lo quita cuando el lugar cambia de manos. Una fortaleza llega al tope hacia el día 20.

Medición (`node tools/medir-conquista-asedio.js 40`): 8 soldados y 4 de refuerzo contra la guarnición de la máquina, 40 asaltos por casilla, % que gana el jugador.

| Lugar y día | Nada | Ariete + escalas + 1 catapulta (lo del día 2) | Permanentes | Permanentes + 1 catapulta | Permanentes + 3 cargas |
|---|---|---|---|---|---|
| Ciudad día 1 / 15 / 29 | 73 / 55 / 55 | 93 / 83 / 78 | 98 / 95 / 95 | 98 / 95 / 95 | 98 / 98 / 98 |
| Fortaleza día 1 / 15 / 29 | 3 / 3 / 3 | 30 / 15 / 20 | 45 / 33 / 35 | 50 / 45 / 45 | 58 / 60 / 50 |
| Capital día 1 / 15 / 29 | 0 / 0 / 0 | 10 / 10 / 10 | 33 / 28 / 28 | 18 / 25 / 33 | 38 / 33 / 35 |

Pruebas: `node tools/probar-conquista-cargas.js`.

## Servidor (31-dic-2026, publicado en Cloudflare)

`servidor-conquista/`: Worker `fractura-conquista` + base D1 `fractura-conquista`, en `https://fractura-conquista.servidor-conquista.workers.dev`. `conquista.html` lo usa con `window.CONQUISTA_SERVIDOR` cuando hay sesión; sin sesión la temporada sigue siendo local.

- **Quién eres**: el token de la sesión de Supabase (ES256), comprobado con las claves públicas del proyecto (`/auth/v1/.well-known/jwks.json`). No hay secretos.
- **Temporada**: una activa en `temporadas` (estado y mundo en JSON, con versión para no pisarse). Si acabó hace más de un día, la siguiente petición empieza otra. El cron de cada hora la pone al día; cada petición avanza como mucho 8 h.
- **Límite de CPU** (10 ms en el plan gratuito): el servidor no juega asaltos. El asalto de un jugador se juega en su navegador y llega con `/asalto/empezar` (comprueba, cuenta el asalto y gasta cargas) y `/asalto/fin`. Los ataques de la máquina contra jugadores quedan en `defensas` (`avanzar` con `diferirDefensas`) y los calcula el navegador de cualquier jugador (`/defensa`, `CQ.resolverDefensa`). Es determinista, pero un jugador con conocimientos podría falsear un resultado.
- **Guarniciones**: copias de los soldados en `guarniciones` (para la defensa y para que otro jugador te asalte). Las bajas de un ejército que no estaba jugando van a `pendientes`; su navegador rehace el asalto desde la repetición y aplica `cerrarAsalto`.
- **Repeticiones**: en `repeticiones`, 30 días salvo fijadas (`marcas`: fija u oculta, 3 fijas por jugador).
- **Publicar**: `cd servidor-conquista && npx wrangler deploy` (esquema: `npx wrangler d1 execute fractura-conquista --remote --file=schema.sql`).
- **Probar en local**: `npx wrangler dev --var DEV:1 --port 8787 --test-scheduled` y `node tools/probar-servidor-conquista.js` (tokens `dev:<id>` y la cabecera `X-Desfase-H` para adelantar la hora; solo con DEV). La página en `localhost` usa el servidor local con `localStorage.conquistaPrueba = {"servidor":"http://localhost:8787","id":"x"}`.
