#!/bin/sh
# La Hueste de los Dados (docs/hueste.sql): permisos, oculto/abierto, fabricación atómica y sus trampas, expedición paso a paso,
# peticiones repetidas, combate determinista y recompensas.
# Uso: BD=hueste sh docs/pruebas/cargar_local.sh todo && docker exec -i cartas-pruebas psql -U postgres -d hueste -q < docs/hueste.sql && BD=hueste sh docs/pruebas/t_hueste.sh
. "$(dirname "$0")/lib.sh"
FALLOS=0

sql "update cartas_economia_ajustes set valor = 'false' where clave = 'hueste_publico'; delete from hueste_expediciones; delete from hueste_coleccion; delete from hueste_fabricaciones; delete from hueste_progreso" >/dev/null
limpiar

echo "== Permisos y oculto"
for f in "hueste_estado()" "hueste_fabricar('sombra', '{}')" "hueste_empezar(gen_random_uuid(), 'mravec', 1, '{juramento}')" "hueste_ir(gen_random_uuid(), 0, 0)" \
         "hueste_relanzar(gen_random_uuid(), 0, 0)" "hueste_combatir(gen_random_uuid(), 0)" "hueste_elegir(gen_random_uuid(), 0, 0, null)" "hueste_abandonar(gen_random_uuid())" "hueste_cronica(5)"; do
  contiene "sin sesión no se puede llamar a $(printf '%s' "$f" | cut -d'(' -f1)" "$(anonimo "select $f;")" "permission denied"
done
for f in "hueste_i_combate('[]', '[]')" "hueste_i_ruta('mravec', 1)" "hueste_i_terminar(null::hueste_expediciones, true)" "hueste_i_cartas_libres('$U1')" "hueste_i_encuentro('mravec', 1, 1, 'combate')"; do
  contiene "un jugador no puede llamar a la función interna $(printf '%s' "$f" | cut -d'(' -f1)" "$(como $U1 "select $f;")" "permission denied"
done
contiene "mientras está oculto, un jugador no entra" "$(como $U1 "select hueste_estado();")" "todavía no está abierta"
contiene "el admin sí entra estando oculto" "$(como $ADMIN "select hueste_estado() -> 'publico';")" "false"
sql "update cartas_economia_ajustes set valor = 'true' where clave = 'hueste_publico'" >/dev/null
contiene "abierto, un jugador entra y tiene los tres dados de serie" "$(como $U1 "select jsonb_array_length(hueste_estado() -> 'coleccion');")" "3"
comprobar "nadie lee las tablas directamente" "permission denied" "$(como $U1 "select count(*) from hueste_expediciones;" | grep -o 'permission denied' | head -1)"
contiene "ni escribe en su colección" "$(como $U1 "insert into hueste_coleccion (user_id, dado) values ('$U1', 'arcano');")" "permission denied"

echo "== Fabricar"
# cartas de prueba: comun-2/3 de Sombra, poco-1 de Sombra, rara-1 de Sombra, la legendaria también de Sombra
sql "update cartas_definiciones set data = jsonb_set(data, '{afinidad}', '[\"sombra\"]') where id in ('comun-2', 'comun-3', 'poco-1', 'rara-1', 'legendaria-1')" >/dev/null
C1=$(dar $U1 comun-2); C2=$(dar $U1 comun-2); C3=$(dar $U1 comun-3); P1=$(dar $U1 poco-1); P2=$(dar $U1 poco-1); R1=$(dar $U1 rara-1); X1=$(dar $U1 comun-1)
LEG=$(dar $U1 legendaria-1 2>/dev/null)
contiene "faltan puntos: no se fabrica" "$(como $U1 "select hueste_fabricar('sombra', array['$C1','$C2']::uuid[]);")" "Faltan 8 puntos"
contiene "una carta de otra afinidad no sirve" "$(como $U1 "select hueste_fabricar('sombra', array['$R1','$P1','$P2','$X1']::uuid[]);")" "no sirven para este dado"
contiene "sobran cartas: con una menos ya llega" "$(como $U1 "select hueste_fabricar('sombra', array['$R1','$P1','$P2','$C1','$C2','$C3']::uuid[]);")" "Sobran cartas"
contiene "la misma copia dos veces no vale" "$(como $U1 "select hueste_fabricar('sombra', array['$R1','$R1','$P1','$P2']::uuid[]);")" "repetida"
OTRA=$(dar $U2 rara-1)
contiene "una copia ajena no vale" "$(como $U1 "select hueste_fabricar('sombra', array['$OTRA','$P1','$P2','$C1','$C2']::uuid[]);")" "no es tuya"
if [ -n "$LEG" ]; then contiene "una legendaria no se funde" "$(como $U1 "select hueste_fabricar('sombra', array['$LEG','$C1','$C2']::uuid[]);")" "no se funden"; fi
contiene "un dado de serie no se fabrica" "$(como $U1 "select hueste_fabricar('juramento', array['$C1']::uuid[]);")" "de serie"
contiene "un dado de jefe no se fabrica sin vencer a su jefe" "$(como $U1 "select hueste_fabricar('dunas', array['$C1']::uuid[]);")" "Antes hay que vencer"
comprobar "tras los intentos fallidos no se gastó ninguna copia" "7" "$(sql "select count(*) from cartas_ejemplares where propietario = '$U1' and estado = 'poseida' and carta_id <> 'legendaria-1'")"
# una copia bloqueada (apostada) no vale
sql "select cartas_i_bloquear(array['$C3']::uuid[], 'prueba', 't_hueste')" >/dev/null
contiene "una copia bloqueada no vale" "$(como $U1 "select hueste_fabricar('sombra', array['$R1','$P1','$P2','$C3']::uuid[]);")" "no está libre"
sql "select cartas_i_desbloquear('t_hueste')" >/dev/null
R=$(como $U1 "select hueste_fabricar('sombra', array['$R1','$P1','$P2','$C1','$C2']::uuid[]);")
contiene "con 10 puntos justos se fabrica el Dado de la Sombra" "$R" '"puntos": 10'
comprobar "las cinco copias salieron de su colección y volvieron a la reserva" "5|0" "$(sql "select count(*) filter (where estado = 'en_reserva'), count(*) filter (where propietario = '$U1') from cartas_ejemplares where id in ('$R1','$P1','$P2','$C1','$C2')")"
comprobar "el dado queda en su colección" "1" "$(sql "select count(*) from hueste_coleccion where user_id = '$U1' and dado = 'sombra'")"
contiene "fabricarlo otra vez no se puede" "$(como $U1 "select hueste_fabricar('sombra', array['$C3']::uuid[]);")" "Ya tienes ese dado"
comprobar "la auditoría de cartas sigue limpia" "0" "$(auditar)"

echo "== Expedición"
contiene "no se puede llevar un dado que no se tiene" "$(como $U2 "select hueste_estado(); select hueste_empezar(gen_random_uuid(), 'mravec', 1, '{arcano}');")" "No tienes ese dado"
contiene "ni cinco dados" "$(como $U1 "select hueste_empezar(gen_random_uuid(), 'mravec', 1, '{juramento,caceria,carne,sombra,arcano}');")" "de 1 a 4"
contiene "ni un grado cerrado" "$(como $U1 "select hueste_empezar(gen_random_uuid(), 'mravec', 2, '{juramento}');")" "no está abierto"
contiene "ni una zona cerrada" "$(como $U1 "select hueste_empezar(gen_random_uuid(), 'genevia', 1, '{juramento}');")" "Antes hay que vencer"
CLI=11111111-2222-3333-4444-555555555555
E=$(como $U1 "select hueste_empezar('$CLI', 'mravec', 1, '{juramento,caceria,carne,sombra}') ->> 'id';" | tail -1)
E2=$(como $U1 "select hueste_empezar('$CLI', 'mravec', 1, '{juramento,caceria,carne,sombra}') ->> 'id';" | tail -1)
comprobar "repetir empezar con el mismo identificador devuelve la misma expedición" "$E" "$E2"
contiene "no se puede tener dos expediciones a la vez" "$(como $U1 "select hueste_empezar(gen_random_uuid(), 'mravec', 1, '{juramento}');")" "Ya tienes una expedición"
comprobar "la ruta tiene 10 pasos y el último es el jefe" "10|jefe" "$(sql "select jsonb_array_length(ruta), ruta -> 9 -> 0 ->> 'tipo' from hueste_expediciones where id = '$E'")"
contiene "otro jugador no puede tocar esa expedición" "$(como $U2 "select hueste_ir('$E', 0, 0);")" "no existe"
como $U1 "select hueste_ir('$E', 0, 0);" >/dev/null
contiene "repetir la misma acción con el paso viejo se rechaza sin aplicar nada" "$(como $U1 "select hueste_ir('$E', 0, 0);")" "ya avanzó"
comprobar "tras elegir camino hay tirada con un resultado por dado y su ejército" "despliegue|4|t" "$(sql "select estado, jsonb_array_length(tirada -> 'caras'), jsonb_array_length(tirada -> 'ejercito') between 1 and 12 from hueste_expediciones where id = '$E'")"
P=$(sql "select paso from hueste_expediciones where id = '$E'")
como $U1 "select hueste_relanzar('$E', $P, 0);" >/dev/null
P=$(sql "select paso from hueste_expediciones where id = '$E'")
contiene "solo hay un relanzamiento por encuentro" "$(como $U1 "select hueste_relanzar('$E', $P, 1);")" "Ya no te quedan"
contiene "no se puede elegir botín antes de combatir" "$(como $U1 "select hueste_elegir('$E', $P, 0, null);")" "Ahora no se puede"
como $U1 "select hueste_combatir('$E', $P);" >/dev/null
comprobar "tras combatir hay registro y el estado es botín o ruta (o derrota)" "t" "$(sql "select ultimo ? 'eventos' and estado in ('botin', 'ruta', 'derrota') from hueste_expediciones where id = '$E'")"
# Botín: una talla mal formada se rechaza
sql "update hueste_expediciones set estado = 'botin', opciones = '[{\"tipo\":\"filo\"},{\"tipo\":\"copia\"},{\"tipo\":\"reliquia\",\"id\":\"cuerno-de-guerra\"}]', banderas = 3 where id = '$E'" >/dev/null
P=$(sql "select paso from hueste_expediciones where id = '$E'")
contiene "una talla sin cara se rechaza" "$(como $U1 "select hueste_elegir('$E', $P, 0, '{\"dado\":0}');")" "Elige una cara"
contiene "una cara que no existe se rechaza" "$(como $U1 "select hueste_elegir('$E', $P, 0, '{\"dado\":0,\"cara\":9}');")" "Elige una cara"
contiene "copiar una cara sobre sí misma se rechaza" "$(como $U1 "select hueste_elegir('$E', $P, 1, '{\"dado\":0,\"cara\":2,\"de\":2}');")" "Elige qué cara copias"
como $U1 "select hueste_elegir('$E', $P, 1, '{\"dado\":0,\"cara\":0,\"de\":5}');" >/dev/null
comprobar "la copia queda guardada en la cara elegida" "5" "$(sql "select tallas -> 'juramento' -> '0' ->> 'copia' from hueste_expediciones where id = '$E'")"
comprobar "y el ejército de una tirada con esa cara sale de la cara copiada (Vigía + 2 Legionarios)" "vigia,legionario,legionario" "$(sql "select string_agg(e ->> 'u', ',') from jsonb_array_elements(hueste_i_ejercito('{juramento}', '[0]', (select tallas from hueste_expediciones where id = '$E'))) e")"

echo "== Combate"
A=$(sql "select hueste_i_combate('[{\"u\":\"legionario\"},{\"u\":\"lobo\"},{\"u\":\"hidra\"}]', '[{\"u\":\"carapek\"},{\"u\":\"melkora\"},{\"u\":\"segantula\"}]')::text")
B=$(sql "select hueste_i_combate('[{\"u\":\"legionario\"},{\"u\":\"lobo\"},{\"u\":\"hidra\"}]', '[{\"u\":\"carapek\"},{\"u\":\"melkora\"},{\"u\":\"segantula\"}]')::text")
comprobar "el combate es determinista: mismos ejércitos, mismo registro" "$(printf '%s' "$A" | md5sum)" "$(printf '%s' "$B" | md5sum)"
comprobar "un ejército vacío pierde" "false" "$(sql "select hueste_i_combate('[]', '[{\"u\":\"carapek\"}]') ->> 'gana'")"
comprobar "doce legionarios contra un carapek ganan y solo 8 empiezan en el campo" "true|8" "$(sql "select r ->> 'gana', (select count(*) from jsonb_array_elements(r -> 'unidades') u where u ->> 'lado' = '0' and u ->> 'estado' = 'campo') from (select hueste_i_combate((select jsonb_agg(jsonb_build_object('u', 'legionario')) from generate_series(1, 12)), '[{\"u\":\"carapek\"}]') r) x")"
comprobar "el Fénix renace una vez" "t" "$(sql "select exists (select 1 from jsonb_array_elements(hueste_i_combate('[{\"u\":\"fenix\"}]', '[{\"u\":\"quelarion\"},{\"u\":\"quelarion\"}]') -> 'eventos') e where e ->> 0 = 'N')")"
comprobar "el agotamiento acaba con los combates eternos (siempre termina)" "t" "$(sql "select (hueste_i_combate('[{\"u\":\"vigia\"},{\"u\":\"peregrino\"}]', '[{\"u\":\"hipocampo\"},{\"u\":\"tenazur\"}]') ->> 'rondas')::int <= 30")"
comprobar "la reliquia del Antídoto quita el veneno" "f" "$(sql "select exists (select 1 from jsonb_array_elements(hueste_i_combate('[{\"u\":\"legionario\"}]', '[{\"u\":\"segantula\"}]', '{\"sin_veneno\":1}') -> 'eventos') e where e ->> 0 = 'D' and e ->> 3 = 'veneno')")"

echo "== Final y recompensas"
sql "update hueste_expediciones set estado = 'despliegue', nodo = 9, actual = '{\"tipo\":\"jefe\",\"enemigos\":[{\"u\":\"gusano\"}]}', tirada = jsonb_build_object('caras', '[0,0,0,0]', 'relanzar', 0, 'ejercito', (select jsonb_agg(jsonb_build_object('u', 'dmagma')) from generate_series(1, 8))) where id = '$E'" >/dev/null
P=$(sql "select paso from hueste_expediciones where id = '$E'")
R=$(como $U1 "select hueste_combatir('$E', $P);")
contiene "vencer al jefe termina la expedición en victoria" "$R" '"estado": "victoria"'
comprobar "se abre el grado II, se cuenta la victoria y los dados ganan una muesca" "2|1|4" "$(sql "select (zonas -> 'mravec' ->> 'grado'), (zonas -> 'mravec' ->> 'victorias'), (select count(*) from hueste_coleccion where user_id = '$U1' and victorias = 1) from hueste_progreso where user_id = '$U1'")"
contiene "y el premio anuncia el Dado de las Dunas y la costa de Genevia" "$R" '"dado_desbloqueado": "dunas"'
comprobar "con las recompensas apagadas no se da ninguna carta" "0" "$(sql "select count(*) from cartas_recompensas_registro where user_id = '$U1' and juego = 'hueste'")"
# con las recompensas encendidas, otro jugador vence al jefe y recibe una carta por el cierre oficial
sql "update cartas_juegos set activo = true where juego = 'hueste'" >/dev/null
E4=$(como $U2 "select hueste_estado() is not null; select hueste_empezar(gen_random_uuid(), 'mravec', 1, '{juramento}') ->> 'id';" | tail -1)
sql "update hueste_expediciones set estado = 'despliegue', nodo = 9, actual = '{\"tipo\":\"jefe\",\"enemigos\":[{\"u\":\"gusano\"}]}', tirada = jsonb_build_object('caras', '[0]', 'relanzar', 0, 'ejercito', (select jsonb_agg(jsonb_build_object('u', 'dmagma')) from generate_series(1, 8))) where id = '$E4'" >/dev/null
P=$(sql "select paso from hueste_expediciones where id = '$E4'")
R=$(como $U2 "select hueste_combatir('$E4', $P);")
contiene "con las recompensas encendidas, vencer al jefe da una carta" "$R" '"resultado": "carta"'
comprobar "y queda en el registro de recompensas del juego" "1" "$(sql "select count(*) from cartas_recompensas_registro where user_id = '$U2' and juego = 'hueste' and resultado = 'carta'")"
sql "update cartas_juegos set activo = false where juego = 'hueste'" >/dev/null
comprobar "la auditoría de cartas sigue limpia tras la recompensa" "0" "$(auditar)"
comprobar "y se puede empezar otra expedición" "t" "$(como $U1 "select hueste_empezar(gen_random_uuid(), 'genevia', 1, '{juramento}') ? 'id';" | tail -1)"
E3=$(sql "select id from hueste_expediciones where user_id = '$U1' and estado = 'ruta'")
como $U1 "select hueste_abandonar('$E3');" >/dev/null
comprobar "abandonar la cierra" "abandonada" "$(sql "select estado from hueste_expediciones where id = '$E3'")"
contiene "la crónica cuenta las terminadas" "$(como $U1 "select jsonb_array_length(hueste_cronica(10));")" "2"

sql "update cartas_economia_ajustes set valor = 'false' where clave = 'hueste_publico'" >/dev/null
echo
if [ "$FALLOS" -eq 0 ]; then echo "Todo bien."; else echo "$FALLOS fallos."; exit 1; fi
