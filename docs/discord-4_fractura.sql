-- Bot de Discord «The great mice»: avisos de turno en las mesas de La Fractura.
-- Corre esto en el SQL Editor de Supabase DESPUÉS de docs/discord.sql, docs/discord-avisos.sql, docs/discord-3_extras.sql
-- y docs/fractura-3_frentes_y_mesas.sql. Se puede repetir. Solo añade una columna y tres funciones: no toca las mesas.
--
-- Cómo funciona:
--   * Cada jugador elige en la web (fractura.html, pestaña Mesas) cada cuánto quiere que le avisen.
--   * Cada minuto la función «discord-avisos» mira las guerras en curso. Si le toca a alguien con la cuenta vinculada desde hace
--     2 minutos o más, le manda un mensaje privado. Si eligió repetir, se lo recuerda cada tantas horas hasta que juegue o venza el plazo.
--   * Los 2 minutos de margen evitan los mensajes cuando varios están jugando a la vez.

-- -1 = no avisar · 0 = una vez por turno · 1, 3, 6, 12 o 24 = además, repetir cada tantas horas
alter table public.discord_preferencias
  add column if not exists fractura_cada smallint not null default 0 check (fractura_cada in (-1, 0, 1, 3, 6, 12, 24));

-- === Para la web: cada quien ve y cambia solo lo suyo =============================================================
create or replace function public.discord_fractura_preferencia()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Inicia sesión'; end if;
  return jsonb_build_object(
    'vinculado', exists (select 1 from discord_vinculos v where v.user_id = uid),
    'cada', coalesce((select p.fractura_cada from discord_preferencias p where p.user_id = uid), 0));
end;
$$;

create or replace function public.discord_fractura_guardar(p_cada int)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Inicia sesión'; end if;
  if p_cada is null or p_cada not in (-1, 0, 1, 3, 6, 12, 24) then raise exception 'Esa frecuencia no existe'; end if;
  insert into discord_preferencias (user_id, fractura_cada) values (uid, p_cada)
  on conflict (user_id) do update set fractura_cada = excluded.fractura_cada, actualizado = now();
  return discord_fractura_preferencia();
end;
$$;

-- === Para la función de avisos: apuntar en la cola lo que toque ===================================================
-- El turno actual empezó en (limite - horas de la mesa). La clave lleva la mesa, cuántos turnos van, el jugador y cuántos
-- avisos se le han apuntado ya en ese turno, así que dos pasadas a la vez no repiten nada.
create or replace function public.discord_i_encolar_fractura(p_ahora timestamptz default now())
returns int
language plpgsql
security definer
set search_path = public
as $$
declare filas int;
begin
  insert into discord_cola (origen, clave, canal_id, contenido, creado, caduca)
  select 'dm',
         'fractura:' || m.id || ':' || jsonb_array_length(m.turnos) || ':' || v.user_id || ':' || previos.veces,
         'dm:' || v.discord_id,
         jsonb_build_object('tipo', 'dm_fractura', 'mesa', m.id, 'nombre', m.nombre,
                            'limite', floor(extract(epoch from m.limite))::bigint, 'repetido', previos.veces > 0),
         p_ahora,
         case when coalesce(p.fractura_cada, 0) > 0 then least(m.limite, p_ahora + make_interval(hours => p.fractura_cada::int)) else m.limite end
    from fractura_mesas m
    join discord_vinculos v on v.user_id::text = m.config -> 'humanos' ->> m.activo
    left join discord_preferencias p on p.user_id = v.user_id
   cross join lateral (
      select count(*)::int as veces, max(c.creado) as ultimo
        from discord_cola c
       where c.origen = 'dm' and c.clave like 'fractura:' || m.id || ':' || jsonb_array_length(m.turnos) || ':' || v.user_id || ':%') previos
   where m.estado = 'activa'
     and m.reportado is null                                  -- alguien ya vio el final: no queda turno que jugar
     and m.limite > p_ahora
     and coalesce(p.fractura_cada, 0) >= 0
     and m.limite - make_interval(hours => coalesce((m.config ->> 'horas')::int, 48)) <= p_ahora - interval '2 minutes'
     and (previos.veces = 0 or (p.fractura_cada > 0 and previos.ultimo <= p_ahora - make_interval(hours => p.fractura_cada::int)))
  on conflict (origen, clave) do nothing;
  get diagnostics filas = row_count;
  return filas;
end;
$$;

revoke all on function public.discord_fractura_preferencia(), public.discord_fractura_guardar(int), public.discord_i_encolar_fractura(timestamptz)
  from public, anon, authenticated;
grant execute on function public.discord_fractura_preferencia(), public.discord_fractura_guardar(int) to authenticated;
grant execute on function public.discord_i_encolar_fractura(timestamptz) to service_role;
