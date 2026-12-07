#!/bin/sh
# Prueba local de docs/admin/historia.sql (contenedor cartas-pruebas, base "historia_pruebas"). No toca producción.
# Comprueba sobre todo que lo privado no llega a los jugadores por ningún camino.
D="$(cd "$(dirname "$0")/.." && pwd)"
ADMIN=00000000-0000-0000-0000-0000000000a1
JA=00000000-0000-0000-0000-000000000001
JB=00000000-0000-0000-0000-000000000002
FALLOS=0
P() { docker exec -i cartas-pruebas psql -U postgres -d historia_pruebas -tA -v ON_ERROR_STOP=0 -q "$@" 2>&1; }
como() { printf 'begin;\nset local role authenticated;\nselect set_config('"'"'request.jwt.claims'"'"', '"'"'{"sub":"%s","role":"authenticated"}'"'"', true);\n%s\ncommit;\n' "$1" "$2" | P | grep -v '^$' | grep -v '^set_config\|^{"sub"\|^SET$\|^BEGIN$\|^COMMIT$'; }
anon() { printf 'begin;\nset local role anon;\n%s\ncommit;\n' "$1" | P | grep -v '^$' | grep -v '^SET$\|^BEGIN$\|^COMMIT$'; }
chk() { if [ "$2" = "$3" ]; then echo "  OK   $1"; else echo "  FALLA $1 (esperado: $2, real: $3)"; FALLOS=$((FALLOS+1)); fi; }
docker exec cartas-pruebas psql -U postgres -q -c "drop database if exists historia_pruebas with (force)" -c "create database historia_pruebas" >/dev/null 2>&1
docker exec -i cartas-pruebas psql -U postgres -d historia_pruebas -q -v ON_ERROR_STOP=1 < "$D/pruebas/00_supabase_simulado.sql" >/dev/null 2>&1 || true
P <<SQL
create table fichas_admins (user_id uuid primary key);
insert into fichas_admins values ('$ADMIN');
create function fichas_es_admin() returns boolean language sql security definer stable as \$\$ select exists (select 1 from fichas_admins where user_id = auth.uid()) \$\$;
create table perfiles (user_id uuid primary key, side text, username text);
insert into auth.users (id, email) values ('$ADMIN', 'admin@prueba'), ('$JA', 'a@prueba'), ('$JB', 'b@prueba') on conflict do nothing;
insert into perfiles values ('$ADMIN', 'A', 'admin'), ('$JA', 'A', 'uno'), ('$JB', 'B', 'dos');
SQL
for f in admin/admin_historial.sql admin/historia.sql admin/historia.sql; do
  docker exec -i cartas-pruebas psql -U postgres -d historia_pruebas -q -v ON_ERROR_STOP=1 < "$D/$f" >/dev/null 2>&1 || { echo "No corrió $f"; docker exec -i cartas-pruebas psql -U postgres -d historia_pruebas -q -v ON_ERROR_STOP=1 < "$D/$f" 2>&1 | grep -i error | head -3; exit 1; }
done

echo "== El Admin escribe"
como $ADMIN "
insert into historia_epocas (id, nombre, inicio, fin, estado) values ('era-a1', 'Era conocida', 0, 500, 'publico'), ('era-x9', 'Era secreta', 500, 900, 'privado');
insert into historia_epocas (id, padre, nombre, inicio, fin, estado) values ('per-a1', 'era-a1', 'Período conocido', 100, 200, 'publico');
insert into historia_territorios (id, nombre, tipo, estado) values ('ter-pub', 'Ciudad conocida', 'civilizacion', 'publico'), ('ter-sec', 'Imperio oculto', 'civilizacion', 'privado');
insert into historia_eventos (id, nombre, precision, inicio, estado, epoca, territorios, relacionados, categoria, importancia)
  values ('ev-pub1', 'La ciudad desaparece', 'aproximada', 120, 'parcial', 'era-a1', array['brurland', 'ter-pub', 'ter-sec'], array['ev-sec1', 'ev-solo-b'], 'catastrofe', 4),
         ('ev-sec1', 'La conspiración', 'exacta', 119, 'privado', 'era-x9', array['ter-sec'], '{}', 'politica', 5),
         ('ev-solo-b', 'Lo que vio el Side B', 'desconocida', null, 'publico', null, array['mundo'], '{}', 'sobrenatural', 3);
update historia_eventos set lados = array['B'] where id = 'ev-solo-b';
insert into historia_revelaciones (id, evento, orden, texto, estado) values ('rev-1', 'ev-pub1', 1, 'Hubo una guerra.', 'publico');
insert into historia_revelaciones (id, evento, orden, texto, estado, cambios) values ('rev-2', 'ev-pub1', 2, 'LA CAUSA SECRETA', 'privado', '{\"nombre\": \"NOMBRE SECRETO\"}');
insert into historia_revelaciones (id, evento, orden, texto, estado, cambios) values ('rev-3', 'ev-pub1', 3, 'Algo que sabe el Side A', 'publico', '{\"relacionados\": [\"ev-sec1\"], \"territorios\": [\"ter-sec\", \"kalvia\"], \"epoca\": \"era-x9\"}');
update historia_revelaciones set lados = array['A'] where id = 'rev-3';
" >/dev/null
chk "el admin guardó todo" "3|3|2|3" "$(P -c "select (select count(*) from historia_epocas) || '|' || (select count(*) from historia_eventos) || '|' || (select count(*) from historia_territorios) || '|' || (select count(*) from historia_revelaciones)")"

echo "== Nadie más lee ni escribe las tablas"
chk "un visitante no lee los acontecimientos" "1" "$(anon "select count(*) from historia_eventos;" | grep -c 'permission denied')"
chk "un jugador no ve filas (RLS)" "0" "$(como $JA "select count(*) from historia_eventos;" | tail -1)"
chk "un jugador no ve revelaciones" "0" "$(como $JA "select count(*) from historia_revelaciones;" | tail -1)"
chk "un jugador no escribe" "1" "$(como $JA "insert into historia_eventos (id, nombre) values ('ev-malo', 'x');" | grep -c 'row-level security')"
chk "un jugador no publica nada" "0" "$(como $JA "update historia_eventos set estado = 'publico' where id = 'ev-sec1' returning id;" | grep -c 'ev-sec1')"

echo "== Lo que recibe cada uno por historia_publica()"
A="$(como $JA "select historia_publica();" | tail -1)"
B="$(como $JB "select historia_publica();" | tail -1)"
V="$(anon "select historia_publica();" | tail -1)"
ADM_B="$(como $ADMIN "select historia_publica('B');" | tail -1)"
for quien in A B V; do
  eval "J=\$$quien"
  chk "$quien: nada privado en el texto (conspiración, era o imperio secretos)" "0" "$(printf '%s' "$J" | grep -c 'conspiraci\|Era secreta\|Imperio oculto\|ev-sec1\|ter-sec\|era-x9\|CAUSA SECRETA\|NOMBRE SECRETO\|rev-2')"
done
chk "A ve el acontecimiento parcial" "1" "$(printf '%s' "$A" | grep -c 'La ciudad desaparece')"
chk "A ve la revelación pública y la suya" "1|1" "$(printf '%s' "$A" | grep -c 'Hubo una guerra')|$(printf '%s' "$A" | grep -c 'Algo que sabe el Side A')"
chk "B no ve la revelación del Side A" "0" "$(printf '%s' "$B" | grep -c 'Algo que sabe el Side A')"
chk "B ve lo que es solo del Side B" "1" "$(printf '%s' "$B" | grep -c 'Lo que vio el Side B')"
chk "A no ve lo que es solo del Side B" "0" "$(printf '%s' "$A" | grep -c 'Lo que vio el Side B\|ev-solo-b')"
chk "un visitante no ve lo de un solo Side" "0" "$(printf '%s' "$V" | grep -c 'Lo que vio el Side B\|Algo que sabe el Side A')"
chk "los lugares del compendio se mantienen" "1" "$(printf '%s' "$A" | grep -c '"brurland"')"
chk "la revelación de A conserva lo que sí puede ver" "1" "$(printf '%s' "$A" | grep -c '"kalvia"')"
chk "el admin previsualiza el Side B igual que B" "$(printf '%s' "$B" | md5sum)" "$(printf '%s' "$ADM_B" | md5sum)"
chk "no sale el estado (parcial) ni los Sides" "0" "$(printf '%s' "$A" | grep -c '"estado"\|"lados"\|parcial')"
chk "el período conserva su era" "1" "$(printf '%s' "$A" | grep -c '"padre": "era-a1"')"
A_B="$(como $JA "select historia_publica('B');" | tail -1)"
chk "un jugador no puede usar p_como" "$(printf '%s' "$A" | md5sum)" "$(printf '%s' "$A_B" | md5sum)"

echo "== Validaciones"
chk "fecha exacta sin año" "1" "$(como $ADMIN "insert into historia_eventos (id, nombre, precision) values ('ev-mal1', 'x', 'exacta');" | grep -c 'check constraint')"
chk "fecha desconocida con año" "1" "$(como $ADMIN "insert into historia_eventos (id, nombre, precision, inicio) values ('ev-mal2', 'x', 'desconocida', 5);" | grep -c 'check constraint')"
chk "un fin anterior al inicio" "1" "$(como $ADMIN "insert into historia_eventos (id, nombre, precision, inicio, fin) values ('ev-mal3', 'x', 'intervalo', 10, 5);" | grep -c 'check constraint')"
chk "un Side que no existe" "1" "$(como $ADMIN "insert into historia_eventos (id, nombre, lados) values ('ev-mal4', 'x', array['C']);" | grep -c 'check constraint')"
chk "un cambio con un campo raro" "1" "$(como $ADMIN "insert into historia_revelaciones (id, evento, cambios) values ('rev-mal', 'ev-pub1', '{\"estado\": \"publico\"}');" | grep -c 'check constraint')"
chk "un período de un período" "1" "$(como $ADMIN "insert into historia_epocas (id, padre, nombre) values ('per-mal', 'per-a1', 'x');" | grep -c 'colgar de una era')"
chk "una imagen con javascript:" "1" "$(como $ADMIN "insert into historia_eventos (id, nombre, imagen) values ('ev-mal5', 'x', 'javascript:alert(1)');" | grep -c 'check constraint')"

echo "== Borrar"
como $ADMIN "delete from historia_eventos where id = 'ev-sec1';" >/dev/null
chk "los demás dejan de apuntar al borrado" "{ev-solo-b}" "$(P -c "select relacionados from historia_eventos where id = 'ev-pub1'")"
chk "queda en el historial de Admin" "t" "$(como $ADMIN "select count(*) > 0 from admin_cambios where tabla = 'historia_eventos';" | tail -1)"
chk "un jugador no lee el historial" "0" "$(como $JA "select count(*) from admin_cambios where tabla like 'historia%';" | tail -1)"

[ $FALLOS -eq 0 ] && echo "Todo bien." || { echo "$FALLOS fallo(s)."; exit 1; }
