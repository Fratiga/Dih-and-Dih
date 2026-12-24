# La Hueste de los Dados

Roguelite de expediciones. Cada dado es una pequeña hueste con su tabla de resultados: al lanzarlo, salen unidades de su familia. Se fabrican dados con cartas de Triunfos, se equipan hasta cuatro y se parte de expedición: diez pasos, un jefe y combates automáticos.

**Estado (dic-2026): OCULTO, solo admin.** Página `app/dist-hueste/hueste.html` (código en `app/src/hueste/`), con tarjeta en Minijuegos > En pruebas. El SQL (`docs/hueste.sql`) está probado en Docker y **sin correr en producción**. Mientras el ajuste `hueste_publico` sea `false`, el servidor solo responde al admin. Las recompensas de cartas (`cartas_juegos 'hueste'`) nacen apagadas.

## Archivos

| Archivo | Qué es |
|---|---|
| `docs/hueste.sql` | Catálogo (unidades, dados, reliquias, zonas), tablas del jugador, motor de combate, expediciones y funciones públicas. Idempotente. |
| `docs/pruebas/t_hueste.sh` | 72 comprobaciones: permisos, oculto, fabricación atómica y sus trampas, expedición paso a paso, combate determinista y recompensas. |
| `docs/pruebas/t_hueste_sim.sql` | Simulación de expediciones para equilibrar (no aprueba ni suspende). |
| `tools/hueste/` | Generador de las figuras en pixel art con la herramienta de La Fractura (`tools/fractura-retratos/tropas_px.py`). `python tools/hueste/generar.py` hace las hojas de revisión y `--exportar` el atlas. |
| `assets/hueste/figuras.png`, `.json` | El atlas de las 72 figuras (50 KB, una sola petición). |
| `tools/hueste-local.mjs` | Puente local: sirve el repositorio y ejecuta las llamadas en la base de Docker, para probar el juego entero sin tocar producción. |
| `app/src/hueste/` | El juego: Phaser para el mundo (campamento y campo de batalla, a 480 × 270 sin suavizado) y HTML encima para los paneles. |

## Cómo probar

```bash
BD=hueste sh docs/pruebas/cargar_local.sh todo
docker exec -i cartas-pruebas psql -U postgres -d hueste -q < docs/hueste.sql
BD=hueste sh docs/pruebas/t_hueste.sh
cd app && npx vite build --config vite.hueste.config.ts && cd ..
node tools/hueste-local.mjs
```

Y abrir `http://localhost:8870/app/dist-hueste/hueste.html?local`. El puente juega como el admin de prueba. Para darle cartas que fundir: `select cartas_i_emitir('00000000-0000-0000-0000-0000000000a1', 'comun-2', 'prueba', '', null, true);` (las cartas de prueba son de Carne; cambia su afinidad en `cartas_definiciones` para probar otros dados).

## Reglas

### Dados y fabricación

- **De serie:** Juramento (d6), Cacería (d6) y Carne (d8).
- **Se forjan con cartas de su afinidad:** Sombra (d8, 10 puntos), Eternidad (d6, 10) y Arcano (d10, 12).
- **De jefe:** Dunas (d8), Marea (d10) y Osario (d6), 14 puntos de dos afinidades. Solo se pueden forjar tras vencer al jefe de su zona; antes salen en la mesa como siluetas.
- **Puntos por rareza:** común 1, infrecuente 2, rara 4. Las legendarias y limitadas no se funden.
- **Exacto:** si con una carta menos ya se llega, se rechaza («Sobran cartas»), para no gastar de más.
- Las copias fundidas vuelven a la **reserva** del mercado (no se destruyen). Tope de 3 dados forjados al día.
- `hueste_fabricar` es atómica: comprueba copias propias y libres (ni bloqueadas ni repetidas), afinidad y rareza, y solo entonces las retira y añade el dado.

### Expedición

- Tres zonas en orden: Las dunas de Mravec (Madre del Desierto), La costa de Genevia (Kraken) y El osario de Osses (Dragón de la Podredumbre).
- Cinco grados por zona. Vencer al jefe abre el siguiente. Grado III: enemigos +1 de vida. IV: dos estandartes y jefe +30 % de vida. V: élites con Barrera.
- **Ruta:** 9 pasos con 2 o 3 caminos (escaramuza, élite, hoguera o misterio) y el jefe en el 10. Se ven los enemigos de cada camino antes de elegir.
- **Condiciones:** desde el paso 4, una de cada cuatro escaramuzas o élites trae una. Tormenta: lo que vuela recibe 1 de daño cada ronda. Emboscada: el enemigo gana +3 de velocidad. Suelo sagrado: todos se curan 1 al empezar cada ronda desde la segunda.
- **Misterio:** un suceso que se ve al llegar. Buhonero (comprar una reliquia por un estandarte o vender una por un estandarte), tallador (copiar una cara), santuario (dejar un estandarte y todas las caras de un dado dan +1 de vida) o restos de una batalla (rebuscar: mitad de las veces una reliquia, la otra mitad una emboscada de élite). Siempre se puede seguir sin hacer nada.
- **Estandartes:** tres. Perder un encuentro normal cuesta uno y se sigue adelante sin botín. Sin estandartes, o perdiendo contra el jefe, se acaba.
- **Tirada:** al elegir camino el servidor lanza los dados. Se fijan los que gustan y se relanzan los demás a la vez. Dos relanzamientos por encuentro (tres con la Brújula).
- **Formación:** antes de cargar se arrastra a cada unidad a la casilla que se quiera, y se cambia con las de la reserva soltándola encima. El servidor comprueba que la formación cubre a todos y no repite casillas; si no se toca, coloca él como siempre.
- **Botín:** tres opciones (cuatro con el Mapa del tesoro o si el Dragón Dorado sobrevive): estandarte, piedra de afilar (+1 de ataque a una cara), remaches (+2 de vida a una cara), cincel (copiar una cara sobre otra) o una reliquia. Las élites ofrecen reliquias. Las tallas duran la expedición.
- **Hoguera:** recuperar un estandarte o tallar.
- **Reliquias:** doce, cada una con el nombre de una carta de Triunfos (Cuerno de guerra, Estandarte de Brurland, Antídoto...).
- **Al vencer al jefe:** progreso de la zona, una muesca en cada dado que se llevaba y, si las recompensas están encendidas, una carta por el cierre oficial (bronce en grado I, plata en II y III, oro en IV y V; tope de 2 al día).
- Una expedición sin tocar en 14 días se da por abandonada.

### El combate

Lo resuelve el servidor y es determinista: con los mismos ejércitos sale siempre lo mismo. El navegador reproduce el registro de eventos.

- Cada bando tiene 4 casillas de vanguardia y 4 de retaguardia. Lo que no cabe espera en la reserva (hasta 12 en total) y entra cuando cae alguien.
- Cada ronda actúan todos, de más a menos velocidad.
- **Objetivo:** la línea enemiga de delante. Dentro de ella, primero quien tiene Provocar, luego la misma columna y luego la más cercana. Los voladores van a por la retaguardia, los asesinos a por el que menos vida tiene, y a los escurridizos nadie los elige en la primera ronda.
- **Rasgos:** Duro, Barrera, Regenera, Veneno, Renace, Arrollar, Doble golpe, Cura, Espinas, Vampiro, Mirada (petrifica), Absorbe, Devora, Manada, auras y efectos al entrar o al morir.
- **Jefes:** la Madre pare un gusano cada ronda; el Kraken golpea a dos y cada tres rondas la marea hace 2 de daño a todos; el Dragón de la Podredumbre envenena a todos cada tres rondas.
- **Agotamiento:** desde la ronda 13, cada unidad pierde (ronda − 12) de vida. En la ronda 30 gana quien defiende.

**Movimiento libre (presentación):** durante el combate las tropas se mueven por el campo. Las dos huestes cargan hacia el centro, el cuerpo a cuerpo corre hasta su objetivo y se traba con él, los de distancia se recolocan detrás y los voladores dan vueltas. Todos se separan para no pisarse y se giran hacia donde van. El movimiento no cambia nada: el resultado ya lo decidió el servidor.

## Equilibrio

Simulación del 24-dic-2026 (`docs/pruebas/t_hueste_sim.sql`, 300 expediciones por casilla), con las reglas completas: condiciones, caminos «Misterio», relanzamientos y formación. Tres formas de jugar el encuentro:

- **Sencillo:** no relanza ni toca la formación.
- **Jugador:** fija los dados cuya cara vale más que la media de ese dado y relanza el resto; delante los más duros, detrás los que más pegan, en la reserva los más flojos.
- **Techo:** sabe si va a ganar y relanza y prueba formaciones hasta que una gana. Es el máximo con la tirada, no con el botín.

En las tres el botín es tosco (reliquia si la hay; si no, la primera opción, y las tallas caen en una cara al azar), así que un jugador que talla con cabeza irá algo por encima.

| Hueste | Zona y grado | Sencillo | Jugador | Techo | Llega al jefe (jugador) |
|---|---|---|---|---|---|
| Juramento, Cacería, Carne | Mravec I | 40 % | 55 % | 77 % | 95 % |
| Juramento, Cacería, Carne | Mravec III | 5 % | 6 % | 17 % | 70 % |
| + Sombra | Mravec I | 78 % | 97 % | 99 % | 100 % |
| + Sombra | Mravec III | 29 % | 56 % | 76 % | 89 % |
| + Sombra | Mravec V | 1 % | 4 % | 12 % | 26 % |
| Juramento, Cacería, Sombra, Dunas | Genevia I | 57 % | 77 % | 90 % | 100 % |
| Juramento, Cacería, Sombra, Dunas | Genevia III | 6 % | 17 % | 32 % | 88 % |
| Juramento, Sombra, Dunas, Marea | Osses I | 47 % | 76 % | 90 % | 99 % |
| Juramento, Sombra, Dunas, Marea | Osses III | 4 % | 9 % | 20 % | 72 % |
| Arcano, Sombra, Dunas, Marea | Osses V | 0 % | 0 % | 0 % | 14 % |

Lo que dice:

- Relanzar y colocar bien vale mucho: entre 15 y 30 puntos en los grados I y III con cuatro dados.
- El salto del grado I al III es muy brusco fuera de Mravec (Genevia de 77 % a 17 %, Osses de 76 % a 9 %). Casi siempre se llega al jefe y se pierde ahí: el muro es el jefe, no la ruta.
- El grado V es imposible tal como está: en Osses ni el techo gana nunca, y la mitad de las expediciones no pasa del paso 5.
- Con cuatro dados el grado I de Mravec es casi un paseo (97 %). Está bien para aprender, pero es poco reto.

El presupuesto de cada encuentro es `8 + 4,6·paso + 0,32·paso² + 5·(grado − 1)`.

## Arte

- Las figuras siguen el estilo de las figuras del tablero de La Fractura (40 × 40, contorno casi negro solo por fuera, 3 o 4 tonos por material, luz arriba a la izquierda). Los jefes, 96 × 80.
- **El campamento** (el menú principal) sale entero de `tools/hueste/campamento.py`: la composición, cada pieza dibujada a la resolución real (480 × 270, sin ampliar) y la luz horneada según la distancia a la hoguera, la fragua y los faroles. `python tools/hueste/campamento.py` da una vista previa en `tools/hueste/hojas/`; con `--exportar` escribe `assets/hueste/campamento.png` y `.json` (si se cambia, subir el `?v=` en `arte.ts`). La escena (`escenas/Campamento.ts`) lo monta por planos y le da vida: llamas, chispas y humo, el herrero en el yunque, la gente junto al fuego, banderas, faroles, luciérnagas, dados que caen en la mesa y paralaje con el ratón. Los cuatro sitios se señalan en el escenario (ratón, flechas e Intro, o 1 a 4).
- Composición: la hoguera en el centro con los caminos que salen hacia cada sitio; la tienda de mando detrás, recortada contra el cielo; la fragua a la izquierda (segunda luz) y la crónica a la derecha; la mesa de los dados delante; peñas y matas oscuras en las esquinas de abajo para encuadrar.
- Los dados, los iconos y los fondos de las zonas se dibujan en código, en píxel.
- Para revisar el arte sin ventana: con el puente local, `POST /captura?n=nombre` guarda un PNG del lienzo en `tools/hueste/hojas/`.
- La dirección artística está escrita en la cabecera de `app/src/hueste/hueste.css`.

## Pendiente

- Correr `docs/hueste.sql` en producción (lo hace el usuario) y, cuando quiera abrirlo, `update cartas_economia_ajustes set valor = 'true' where clave = 'hueste_publico';`, quitar la comprobación de admin de `app/src/hueste/main.ts` y pasar la tarjeta de Minijuegos a «Para jugar».
- Encender las recompensas: `update cartas_juegos set activo = true where juego = 'hueste';`
- Música (ahora solo hay efectos sintetizados y el crepitar de la hoguera).
- Al saltar el combate, las unidades invocadas que siguen vivas no aparecen en el campo.
