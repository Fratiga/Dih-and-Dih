-- =============================================================================
-- CRON SOLO CUANDO TOCA (ancho de banda y registros de Supabase, docs/ancho-de-banda.md)
--
-- Antes, pg_cron llamaba cada minuto por HTTP a dos Edge Functions (hipodromo-avanzar y discord-avisos), y cada una hacía
-- de vuelta entre 5 y 10 consultas a la base aunque no hubiera nada que hacer. Eran unas 19 000 peticiones al día (el 97 %
-- de todas) y casi todo el límite de registros (Log Ingestion) del plan gratuito.
--
-- Ahora el cron sigue corriendo cada minuto, pero primero pregunta dentro de la base, sin HTTP, si hay trabajo:
--   * hipodromo_toca(): hay órdenes pendientes (de jugadores o del Admin), o ya pasó la hora de aplicar la carrera
--     (t0 + n * 60 min + 90 s, la misma cuenta que avanzarHasta() en js/hipodromo-motor.js), o es el minuto 15 o 45
--     (red de seguridad). Si no, HipodromoMotor.paso() devolvería null de todos modos.
--   * discord_toca(): encola aquí dentro lo que antes encolaba la función (carreras, crónica, resumen, novedades del Admin,
--     avisos personales, turnos de La Fractura; todas usan «on conflict do nothing», así que la función puede volver a llamarlas sin duplicar).
--     Solo llama a la función si hay algo listo para enviar en discord_cola, o si hace más de una hora que no se mira
--     el índice del compendio y hay un canal de novedades encendido. Una vez al día limpia la cola.
--
-- Las órdenes del cron se reescriben añadiendo «where public.X_toca()» al final del select net.http_post(...) que ya
-- tenían, así las claves de las funciones no se copian en ningún archivo.
-- Para volver a como estaba:  select cron.alter_job(jobid, command := regexp_replace(command, '\s*where public\.\w+_toca\(\)\s*$', '')) from cron.job;
-- =============================================================================

create or replace function public.hipodromo_toca()
returns boolean language plpgsql security definer set search_path = public as $$
declare
  t0 numeric;
  n numeric;
begin
  if exists (select 1 from hipodromo_ordenes where estado = 'pendiente') then return true; end if;
  if to_regclass('public.hipodromo_npc_ordenes') is not null
     and exists (select 1 from hipodromo_npc_ordenes where estado = 'pendiente') then return true; end if;
  select (mundo ->> 't0')::numeric, (mundo ->> 'n')::numeric into t0, n from hipodromo_estado where id = 1;
  if t0 is null or n is null then return true; end if;                                  -- sin mundo todavía: que lo cree
  if extract(epoch from now()) * 1000 >= t0 + n * 3600000 + 90000 then return true; end if;   -- toca aplicar la carrera
  return extract(minute from now())::int in (15, 45);                                    -- red de seguridad
end;
$$;

create or replace function public.discord_toca()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  -- Cada cosa aparte: si una falla, las demás siguen (como en docs/discord-avisos/avisos.js)
  begin perform discord_i_encolar_carreras(); exception when others then raise warning 'discord_toca carreras: %', sqlerrm; end;
  begin perform discord_i_encolar_cronica(); exception when others then raise warning 'discord_toca cronica: %', sqlerrm; end;
  begin perform discord_i_encolar_resumen(); exception when others then raise warning 'discord_toca resumen: %', sqlerrm; end;
  begin perform discord_i_encolar_novedades_admin(); exception when others then raise warning 'discord_toca novedades: %', sqlerrm; end;
  begin perform discord_i_encolar_personales(); exception when others then raise warning 'discord_toca personales: %', sqlerrm; end;
  begin perform discord_i_encolar_fractura(); exception when others then raise warning 'discord_toca fractura: %', sqlerrm; end;   -- turnos de La Fractura (docs/discord-4_fractura.sql)

  -- La limpieza que la función hacía al azar (1 de cada 60 pasadas), ahora una vez al día
  if extract(hour from now())::int = 4 and extract(minute from now())::int = 7 then
    begin perform discord_i_limpiar_cola(); exception when others then null; end;
  end if;

  if exists (select 1 from discord_cola
             where estado = 'pendiente' and proximo_intento <= now()
               and (reservado_hasta is null or reservado_hasta < now())) then return true; end if;

  -- El índice del compendio (novedades y entradas nuevas) cambia solo cuando se sube el sitio: basta mirarlo cada hora
  return exists (select 1 from discord_canales where evento = 'novedades' and activo)
     and not exists (select 1 from discord_tareas where clave = 'indice' and ultima > now() - interval '60 minutes');
end;
$$;

revoke all on function public.hipodromo_toca() from public, anon, authenticated;
revoke all on function public.discord_toca() from public, anon, authenticated;

-- Las órdenes del cron: el mismo select net.http_post(...) de siempre, con la condición al final (solo si aún no la tienen)
select cron.alter_job(jobid, command := rtrim(command, E' \r\n\t') || E'\n  where public.hipodromo_toca()')
from cron.job where jobname = 'hipodromo-avanzar' and command !~ '_toca\(\)';

select cron.alter_job(jobid, command := rtrim(command, E' \r\n\t') || E'\n  where public.discord_toca()')
from cron.job where jobname = 'discord-avisos' and command !~ '_toca\(\)';
