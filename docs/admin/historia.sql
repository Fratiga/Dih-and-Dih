-- Historia del mundo (historia.html): la cronología global que crece con la campaña.
-- Corre esto en el SQL Editor de Supabase DESPUÉS de docs/admin/admin_historial.sql (fichas_es_admin y el historial de Admin).
-- Se puede correr más de una vez. No toca los datos que ya hay.
--
-- Cómo se protegen los secretos:
--   * Las cuatro tablas solo las lee y escribe el Admin (RLS con fichas_es_admin). Un jugador o un visitante no puede leerlas directamente.
--   * Los jugadores reciben la historia por historia_publica(), que devuelve SOLO lo publicado para su Side:
--       - épocas, territorios y acontecimientos en estado 'parcial' o 'publico' (lo 'privado' no sale);
--       - de cada acontecimiento, solo las revelaciones en estado 'publico';
--       - las referencias a cosas privadas (acontecimientos relacionados, épocas, territorios) se quitan antes de enviar,
--         para que no quede ni un id suelto que delate que hay algo escondido.
--   * El Side se lee del perfil de la cuenta (perfiles.side), no del navegador. Un visitante sin cuenta solo ve lo publicado para los dos Sides.
--   * Quien está en side_excepciones (si esa tabla existe) ve lo publicado para cualquiera de los dos Sides, como en el resto del sitio.
--
-- 'parcial' y 'publico' se ven igual para los jugadores: 'parcial' es un recordatorio para el director de que el acontecimiento
-- tiene revelaciones que aún no se han contado. Nada en lo que recibe el jugador dice que falta algo.

-- ---------------------------------------------------------------------------
-- Comprobaciones reutilizables
-- ---------------------------------------------------------------------------
create or replace function public.historia_lados_ok(p text[])
returns boolean language sql immutable as $$
  select p is not null and cardinality(p) between 1 and 2 and p <@ array['A', 'B']::text[]
$$;

create or replace function public.historia_ids_ok(p text[], p_max int)
returns boolean language sql immutable as $$
  select p is not null and cardinality(p) <= p_max
    and not exists (select 1 from unnest(p) x where x is null or char_length(x) not between 1 and 120)
$$;

-- Lo que una revelación cambia o añade al acontecimiento cuando se publica.
--   nombre, resumen, imagen, categoria, importancia, epoca: reemplazan el valor anterior.
--   fecha: { precision, inicio, fin, margen, en_curso, texto } reemplaza la fecha entera.
--   territorios, personajes, relacionados: se SUMAN a los que ya tenía.
create or replace function public.historia_cambios_ok(c jsonb)
returns boolean language sql immutable as $$
  select jsonb_typeof(c) = 'object'
    and not exists (select 1 from jsonb_object_keys(c) k
                    where k not in ('nombre', 'resumen', 'imagen', 'categoria', 'importancia', 'epoca', 'fecha', 'territorios', 'personajes', 'relacionados'))
    and (not c ? 'territorios'  or jsonb_typeof(c -> 'territorios')  = 'array')
    and (not c ? 'personajes'   or jsonb_typeof(c -> 'personajes')   = 'array')
    and (not c ? 'relacionados' or jsonb_typeof(c -> 'relacionados') = 'array')
    and (not c ? 'fecha'        or jsonb_typeof(c -> 'fecha')        = 'object')
    and (not c ? 'importancia'  or (jsonb_typeof(c -> 'importancia') = 'number' and (c ->> 'importancia')::numeric between 1 and 5))
    and pg_column_size(c) < 20000
$$;

-- ---------------------------------------------------------------------------
-- Épocas: eras (sin padre) y períodos (con una era como padre)
-- ---------------------------------------------------------------------------
create table if not exists public.historia_epocas (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  padre text references public.historia_epocas(id) on delete restrict,
  nombre text not null check (char_length(btrim(nombre)) between 1 and 120),
  resumen text not null default '' check (char_length(resumen) <= 4000),
  inicio numeric,                    -- año; null = no se sabe
  fin numeric,                       -- año; null = sigue hasta el presente (o no se sabe)
  inicio_aprox boolean not null default false,
  fin_aprox boolean not null default false,
  color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  orden integer not null default 0,
  estado text not null default 'privado' check (estado in ('privado', 'parcial', 'publico')),
  lados text[] not null default array['A', 'B']::text[] check (public.historia_lados_ok(lados)),
  actualizado timestamptz not null default now(),
  check (fin is null or inicio is null or fin >= inicio),
  check (padre is null or padre <> id)
);

-- ---------------------------------------------------------------------------
-- Territorios propios de la cronología. Los continentes, regiones y reinos del compendio (data/lugares.js) ya existen
-- y se usan por su id; aquí solo van los que no tienen entrada: civilizaciones antiguas, territorios desaparecidos...
-- padre puede ser el id de un lugar del compendio o de otro territorio de esta tabla.
-- ---------------------------------------------------------------------------
create table if not exists public.historia_territorios (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 120),
  tipo text not null default 'territorio' check (tipo in ('continente', 'region', 'reino', 'civilizacion', 'territorio')),
  padre text check (padre is null or char_length(padre) between 1 and 120),
  lugar text check (lugar is null or char_length(lugar) between 1 and 120),   -- entrada del compendio que lo describe, si la hay
  orden integer not null default 0,
  estado text not null default 'privado' check (estado in ('privado', 'parcial', 'publico')),
  lados text[] not null default array['A', 'B']::text[] check (public.historia_lados_ok(lados)),
  actualizado timestamptz not null default now(),
  check (padre is null or padre <> id)
);

-- ---------------------------------------------------------------------------
-- Acontecimientos: lo primero que supieron los jugadores. Lo que descubren después va en historia_revelaciones.
-- ---------------------------------------------------------------------------
create table if not exists public.historia_eventos (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 160),
  resumen text not null default '' check (char_length(resumen) <= 400),
  descripcion text not null default '' check (char_length(descripcion) <= 20000),
  -- Fecha. No se inventa: si no se sabe, precision = 'desconocida' y se puede indicar solo la época.
  precision text not null default 'desconocida' check (precision in ('exacta', 'aproximada', 'intervalo', 'desconocida')),
  inicio numeric,
  fin numeric,
  margen numeric not null default 0 check (margen >= 0),   -- ± años, para las fechas aproximadas
  en_curso boolean not null default false,                 -- un intervalo que sigue abierto hoy
  fecha_texto text not null default '' check (char_length(fecha_texto) <= 120),   -- cómo se cuenta la fecha en el mundo, si se prefiere a los números
  epoca text references public.historia_epocas(id) on delete set null,
  categoria text not null default 'politica' check (categoria in ('politica', 'guerra', 'civilizaciones', 'religion', 'descubrimiento', 'catastrofe', 'personajes', 'sobrenatural')),
  importancia smallint not null default 2 check (importancia between 1 and 5),
  territorios text[] not null default '{}' check (public.historia_ids_ok(territorios, 40)),   -- 'mundo' o ids de lugares/territorios
  personajes text[] not null default '{}' check (public.historia_ids_ok(personajes, 60)),     -- ids del compendio o nombres sueltos
  relacionados text[] not null default '{}' check (public.historia_ids_ok(relacionados, 60)), -- ids de otros acontecimientos
  imagen text not null default '' check (char_length(imagen) <= 500 and (imagen = '' or imagen ~ '^(https://|assets/)')),
  estado text not null default 'privado' check (estado in ('privado', 'parcial', 'publico')),
  lados text[] not null default array['A', 'B']::text[] check (public.historia_lados_ok(lados)),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  check (precision <> 'exacta' or inicio is not null),
  check (precision <> 'aproximada' or inicio is not null),
  check (precision <> 'intervalo' or (inicio is not null and (fin is not null or en_curso))),
  check (precision <> 'desconocida' or (inicio is null and fin is null)),
  check (fin is null or inicio is null or fin >= inicio)
);
create index if not exists historia_eventos_inicio on public.historia_eventos (inicio);

-- ---------------------------------------------------------------------------
-- Revelaciones: capas de lo que se va sabiendo de un acontecimiento. Cada una se publica por separado.
-- ---------------------------------------------------------------------------
create table if not exists public.historia_revelaciones (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  evento text not null references public.historia_eventos(id) on delete cascade,
  orden integer not null default 0,
  titulo text not null default '' check (char_length(titulo) <= 160),
  texto text not null default '' check (char_length(texto) <= 20000),
  cambios jsonb not null default '{}'::jsonb check (public.historia_cambios_ok(cambios)),
  estado text not null default 'privado' check (estado in ('privado', 'publico')),
  lados text[] not null default array['A', 'B']::text[] check (public.historia_lados_ok(lados)),
  actualizado timestamptz not null default now()
);
create index if not exists historia_revelaciones_evento on public.historia_revelaciones (evento, orden);

-- Un período cuelga de una era, no de otro período
create or replace function public.historia_epocas_validar()
returns trigger language plpgsql as $$
begin
  if new.padre is not null and exists (select 1 from public.historia_epocas where id = new.padre and padre is not null) then
    raise exception 'Un período tiene que colgar de una era, no de otro período' using errcode = '22023';
  end if;
  if new.padre is not null and exists (select 1 from public.historia_epocas where padre = new.id) then
    raise exception 'Esta era tiene períodos: no puede pasar a ser un período' using errcode = '22023';
  end if;
  new.actualizado := now();
  return new;
end;
$$;
drop trigger if exists historia_epocas_validar_trg on public.historia_epocas;
create trigger historia_epocas_validar_trg before insert or update on public.historia_epocas
  for each row execute function public.historia_epocas_validar();

create or replace function public.historia_tocar()
returns trigger language plpgsql as $$
begin
  new.actualizado := now();
  return new;
end;
$$;
drop trigger if exists historia_territorios_tocar on public.historia_territorios;
create trigger historia_territorios_tocar before update on public.historia_territorios for each row execute function public.historia_tocar();
drop trigger if exists historia_eventos_tocar on public.historia_eventos;
create trigger historia_eventos_tocar before update on public.historia_eventos for each row execute function public.historia_tocar();
drop trigger if exists historia_revelaciones_tocar on public.historia_revelaciones;
create trigger historia_revelaciones_tocar before update on public.historia_revelaciones for each row execute function public.historia_tocar();

-- Al borrar un acontecimiento, los demás dejan de apuntarle
create or replace function public.historia_eventos_al_borrar()
returns trigger language plpgsql as $$
begin
  update public.historia_eventos set relacionados = array_remove(relacionados, old.id) where old.id = any (relacionados);
  return old;
end;
$$;
drop trigger if exists historia_eventos_al_borrar_trg on public.historia_eventos;
create trigger historia_eventos_al_borrar_trg after delete on public.historia_eventos
  for each row execute function public.historia_eventos_al_borrar();

-- ---------------------------------------------------------------------------
-- Permisos: solo el Admin toca las tablas. Nadie más tiene ni siquiera lectura.
-- ---------------------------------------------------------------------------
alter table public.historia_epocas enable row level security;
alter table public.historia_territorios enable row level security;
alter table public.historia_eventos enable row level security;
alter table public.historia_revelaciones enable row level security;

drop policy if exists "historia_epocas_admin" on public.historia_epocas;
create policy "historia_epocas_admin" on public.historia_epocas for all to authenticated
  using (public.fichas_es_admin()) with check (public.fichas_es_admin());
drop policy if exists "historia_territorios_admin" on public.historia_territorios;
create policy "historia_territorios_admin" on public.historia_territorios for all to authenticated
  using (public.fichas_es_admin()) with check (public.fichas_es_admin());
drop policy if exists "historia_eventos_admin" on public.historia_eventos;
create policy "historia_eventos_admin" on public.historia_eventos for all to authenticated
  using (public.fichas_es_admin()) with check (public.fichas_es_admin());
drop policy if exists "historia_revelaciones_admin" on public.historia_revelaciones;
create policy "historia_revelaciones_admin" on public.historia_revelaciones for all to authenticated
  using (public.fichas_es_admin()) with check (public.fichas_es_admin());

revoke all on public.historia_epocas, public.historia_territorios, public.historia_eventos, public.historia_revelaciones from anon, public;
grant select, insert, update, delete on public.historia_epocas, public.historia_territorios, public.historia_eventos, public.historia_revelaciones to authenticated;

-- ---------------------------------------------------------------------------
-- Lo que ven los jugadores
-- ---------------------------------------------------------------------------
-- Quita de una lista de ids los que no se pueden enseñar
create or replace function public.historia_filtrar_ids(p text[], p_solo text[], p_quitar text[])
returns text[] language sql immutable as $$
  select coalesce(array_agg(x order by o), '{}')
  from unnest(coalesce(p, '{}')) with ordinality as t(x, o)
  where (p_solo is null or x = any (p_solo)) and (p_quitar is null or not (x = any (p_quitar)))
$$;

create or replace function public.historia_cambios_limpios(c jsonb, p_eventos text[], p_terr_ocultos text[], p_epocas text[])
returns jsonb language plpgsql immutable as $$
declare
  r jsonb := c - 'territorios' - 'relacionados' - 'epoca';
begin
  if c ? 'territorios' then
    r := r || jsonb_build_object('territorios', to_jsonb(public.historia_filtrar_ids(array(select jsonb_array_elements_text(c -> 'territorios')), null, p_terr_ocultos)));
  end if;
  if c ? 'relacionados' then
    r := r || jsonb_build_object('relacionados', to_jsonb(public.historia_filtrar_ids(array(select jsonb_array_elements_text(c -> 'relacionados')), p_eventos, null)));
  end if;
  if c ? 'epoca' and (c ->> 'epoca') = any (p_epocas) then
    r := r || jsonb_build_object('epoca', c -> 'epoca');
  end if;
  return r;
end;
$$;

-- p_como solo lo usa el Admin para previsualizar: 'A', 'B' o 'visitante'. Para los demás se ignora.
create or replace function public.historia_publica(p_como text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_lados text[] := '{}';
  v_side text;
  v_ambos boolean := false;
  v_epocas text[];
  v_terr_ocultos text[];
  v_eventos text[];
begin
  if fichas_es_admin() then
    if p_como in ('A', 'B') then v_lados := array[p_como];
    elsif p_como = 'visitante' then v_lados := '{}';
    else v_lados := array['A', 'B']; end if;
  elsif auth.uid() is not null then
    select side into v_side from perfiles where user_id = auth.uid();
    if to_regprocedure('public.side_ve_ambos()') is not null then
      execute 'select public.side_ve_ambos()' into v_ambos;
    end if;
    if coalesce(v_ambos, false) then v_lados := array['A', 'B'];
    elsif v_side in ('A', 'B') then v_lados := array[v_side]; end if;
  end if;

  -- Lo publicado para los dos Sides lo ve cualquiera; lo de un solo Side, solo quien es de ese Side
  select coalesce(array_agg(id), '{}') into v_epocas from historia_epocas
    where estado <> 'privado' and (lados @> array['A', 'B'] or lados && v_lados);
  select coalesce(array_agg(id), '{}') into v_terr_ocultos from historia_territorios
    where not (estado <> 'privado' and (lados @> array['A', 'B'] or lados && v_lados));
  select coalesce(array_agg(id), '{}') into v_eventos from historia_eventos
    where estado <> 'privado' and (lados @> array['A', 'B'] or lados && v_lados);

  return jsonb_build_object(
    'epocas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'padre', case when e.padre = any (v_epocas) then e.padre end, 'nombre', e.nombre, 'resumen', e.resumen,
        'inicio', e.inicio, 'fin', e.fin, 'inicio_aprox', e.inicio_aprox, 'fin_aprox', e.fin_aprox, 'color', e.color, 'orden', e.orden)
        order by e.inicio nulls last, e.orden)
      from historia_epocas e where e.id = any (v_epocas)), '[]'::jsonb),
    'territorios', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'nombre', t.nombre, 'tipo', t.tipo,
        'padre', case when t.padre = any (v_terr_ocultos) then null else t.padre end, 'lugar', t.lugar, 'orden', t.orden)
        order by t.orden, t.nombre)
      from historia_territorios t where not (t.id = any (v_terr_ocultos))), '[]'::jsonb),
    'eventos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', v.id, 'nombre', v.nombre, 'resumen', v.resumen, 'descripcion', v.descripcion,
        'precision', v.precision, 'inicio', v.inicio, 'fin', v.fin, 'margen', v.margen, 'en_curso', v.en_curso, 'fecha_texto', v.fecha_texto,
        'epoca', case when v.epoca = any (v_epocas) then v.epoca end,
        'categoria', v.categoria, 'importancia', v.importancia,
        'territorios', to_jsonb(historia_filtrar_ids(v.territorios, null, v_terr_ocultos)),
        'personajes', to_jsonb(v.personajes),
        'relacionados', to_jsonb(historia_filtrar_ids(v.relacionados, v_eventos, null)),
        'imagen', v.imagen,
        'revelaciones', coalesce((
          select jsonb_agg(jsonb_build_object('id', r.id, 'titulo', r.titulo, 'texto', r.texto,
                   'cambios', historia_cambios_limpios(r.cambios, v_eventos, v_terr_ocultos, v_epocas)) order by r.orden, r.id)
          from historia_revelaciones r
          where r.evento = v.id and r.estado = 'publico' and (r.lados @> array['A', 'B'] or r.lados && v_lados)), '[]'::jsonb))
        order by v.inicio nulls last, v.id)
      from historia_eventos v where v.id = any (v_eventos)), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.historia_publica(text) from public;
grant execute on function public.historia_publica(text) to anon, authenticated;

-- Lo que se cambia aquí queda en el historial de Admin (y se puede deshacer desde el panel)
do $$
begin
  if to_regprocedure('public.admin_registrar_tabla(text, text[], text)') is not null then
    perform public.admin_registrar_tabla('historia_epocas', array['id'], 'Historia: épocas');
    perform public.admin_registrar_tabla('historia_territorios', array['id'], 'Historia: territorios');
    perform public.admin_registrar_tabla('historia_eventos', array['id'], 'Historia: acontecimientos');
    perform public.admin_registrar_tabla('historia_revelaciones', array['id'], 'Historia: revelaciones');
  end if;
end;
$$;
