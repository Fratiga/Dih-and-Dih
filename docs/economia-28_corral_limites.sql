-- Economía 28: los corrales en 2.5D saben cuántas copias de cada criatura puede tener un jugador.
-- cartas_corral_ver() devuelve además 'limite_jugador' por especie (el mismo cálculo que cartas_limite_jugador). Con eso la sección
-- de excepcionales de cada corral tiene exactamente tantos huecos como copias puede tener cada jugador.
-- Mientras no se corra, la página usa el límite de la rareza (común 8, poco común 4, rara 3, legendaria 1), que hoy coincide con el
-- de todas las criaturas excepcionales; solo la rata (15) sale con 8 en su texto. Se puede correr las veces que haga falta.

create or replace function cartas_corral_ver()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Hay que iniciar sesión'; end if;
  return jsonb_build_object(
    'ahora', now(),
    'corrales', coalesce((
      select jsonb_agg(jsonb_build_object(
        'habitat', co.habitat, 'nombre', co.nombre, 'descripcion', co.descripcion, 'fases', co.fases,
        'cria', (select to_jsonb(x) from (select c.id, c.carta_id, c.ejemplar_a, c.ejemplar_b, c.fases, c.inicio, c.fin,
                        (select numero from cartas_ejemplares where id = c.ejemplar_a) as numero_a,
                        (select numero from cartas_ejemplares where id = c.ejemplar_b) as numero_b
                 from cartas_crias c where c.user_id = uid and c.habitat = co.habitat and c.estado = 'en_curso') x),
        'descanso_hasta', (select max(c.descanso_hasta) from cartas_crias c where c.user_id = uid and c.habitat = co.habitat and c.estado = 'nacida' and c.descanso_hasta > now())
      ) order by co.orden) from cartas_corrales co), '[]'::jsonb),
    'especies', coalesce((
      select jsonb_agg(jsonb_build_object(
        'carta', s.carta_id, 'habitat', s.habitat, 'horas', s.horas, 'descanso_horas', s.descanso_horas,
        'limite', c.limite,
        'limite_jugador', cartas_limite_jugador(s.carta_id),
        'libres', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'numero', e.numero) order by e.numero) from cartas_ejemplares e
                            where e.propietario = uid and e.carta_id = s.carta_id and e.estado = 'poseida'), '[]'::jsonb),
        'sobrepoblada', not cartas_i_hay_cupo(s.carta_id),
        'en_circulacion', c.en_circulacion
      ) order by s.habitat, c.rareza, s.carta_id)
      from cartas_cria_especies s join cartas_catalogo c on c.id = s.carta_id where s.activa), '[]'::jsonb));
end;
$$;

grant execute on function cartas_corral_ver() to authenticated;
