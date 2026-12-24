-- Simulación de expediciones de La Hueste de los Dados para equilibrar (no es una prueba de aprobado o suspenso).
-- Uso: docker exec -i cartas-pruebas psql -U postgres -d hueste -q < docs/pruebas/t_hueste_sim.sql
--      y luego, por ejemplo: select t_hs_lote('mravec', 1, array['juramento','caceria','carne'], 200, 'jugador');
-- Juega N expediciones completas con las mismas reglas que el servidor: ruta, condiciones (tormenta, emboscada, suelo sagrado),
-- caminos «Misterio», botín, hoguera y jefe. Tres formas de jugar el encuentro:
--   sencillo  sin relanzar y sin tocar la formación (como la primera simulación)
--   jugador   fija los dados cuya cara vale más que la media de ese dado y relanza los demás; en la formación pone delante a los
--             más duros (el más duro en la columna 0, la que más golpes recibe), detrás a los que más pegan y en la reserva a los más flojos
--   techo     sabe si va a ganar (el combate es determinista): prueba la formación por defecto y la suya en cada tirada y relanza
--             hasta que una gana. Es el máximo teórico, no un jugador real.
-- Ruta (igual para las tres): hoguera si falta un estandarte; si no, escaramuza, misterio, élite y hoguera por ese orden.
-- Botín: una reliquia si la hay; si no, la primera opción (estandarte o talla al azar).

-- Lo que vale un soldado: ataque + vida, con las tallas
create or replace function t_hs_valor(p_ej jsonb)
returns numeric
language sql
stable
as $$
  select coalesce(sum(u.atq + coalesce((e ->> 'atq')::int, 0) + u.vida + coalesce((e ->> 'vida')::int, 0)), 0)
  from jsonb_array_elements(coalesce(p_ej, '[]'::jsonb)) e join hueste_unidades u on u.id = e ->> 'u';
$$;

-- Lo que vale la cara p_cara del dado p_i (0..), y la media de todas sus caras
create or replace function t_hs_cara(x hueste_expediciones, p_i int, p_cara int)
returns numeric
language sql
stable
as $$ select t_hs_valor(hueste_i_ejercito(array[x.dados[p_i + 1]], jsonb_build_array(p_cara), x.tallas)); $$;

create or replace function t_hs_media(x hueste_expediciones, p_i int)
returns numeric
language sql
stable
as $$ select avg(t_hs_cara(x, p_i, c)) from hueste_dados d, generate_series(0, d.caras - 1) c where d.id = x.dados[p_i + 1]; $$;

-- La formación del jugador: el ejército en el orden en que lo recibe hueste_i_combate, con fila y columna
create or replace function t_hs_formar(p_ej jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  lista jsonb := '[]'::jsonb;
  r record;
  n int := 0;
  v int := 0;
  re int := 0;
  campo int := least(jsonb_array_length(p_ej), 8);
  delante int;
begin
  -- delante caben 4; si el campo tiene menos de 8, delante van la mitad redondeando hacia arriba (y al menos 1)
  delante := least(4, greatest(1, (campo + 1) / 2));
  for r in
    select e, u.vida + coalesce((e ->> 'vida')::int, 0) + case when u.rasgos ? 'provocar' then 6 when u.rasgos ? 'duro' then 3 else 0 end as dureza,
           u.atq + coalesce((e ->> 'atq')::int, 0) as golpe,
           u.atq + coalesce((e ->> 'atq')::int, 0) + u.vida + coalesce((e ->> 'vida')::int, 0) as valor,
           u.rasgos ? 'vuela' as vuela
    from jsonb_array_elements(p_ej) with ordinality t(e, o) join hueste_unidades u on u.id = e ->> 'u'
    order by u.atq + coalesce((e ->> 'atq')::int, 0) + u.vida + coalesce((e ->> 'vida')::int, 0) desc, o
  loop
    n := n + 1;
    if n > campo then
      lista := lista || jsonb_build_array(r.e);   -- reserva: los más flojos, en orden de valor
    else
      -- se reparte después; de momento se guarda con sus números
      lista := lista || jsonb_build_array(r.e || jsonb_build_object('_d', r.dureza, '_g', r.golpe, '_v', r.vuela));
    end if;
  end loop;
  -- delante: los más duros que no vuelan (los que vuelan atacan la retaguardia desde cualquier sitio); detrás: el resto, los que más pegan primero
  return (
    with c as (
      select e, o from jsonb_array_elements(lista) with ordinality t(e, o) where e ? '_d'
    ), d as (
      select e, row_number() over (order by (e ->> '_v')::boolean, (e ->> '_d')::int desc, o) - 1 as pos from c
    ), f as (
      select e, case when pos < delante then 'V' else 'R' end as fila,
             case when pos < delante then pos else row_number() over (partition by pos >= delante order by (e ->> '_g')::int desc) - 1 end as col
      from d
    )
    select coalesce(jsonb_agg((e - '_d' - '_g' - '_v') || jsonb_build_object('fila', fila, 'col', col)), '[]'::jsonb) from f
  ) || coalesce((select jsonb_agg(e) from jsonb_array_elements(lista) e where not e ? '_d'), '[]'::jsonb);
end;
$$;

-- Un encuentro entero con la política dada: tirada, relanzamientos, formación y combate. Devuelve la expedición con ultimo = {"gana": …}.
drop function if exists t_hs_encuentro(hueste_expediciones, text);
create or replace function t_hs_encuentro(x hueste_expediciones, p_politica text)
returns hueste_expediciones
language plpgsql
as $$
declare
  campo jsonb := case when x.actual ? 'condicion' then jsonb_build_object(x.actual ->> 'condicion', 1) else '{}'::jsonb end;
  mods jsonb := hueste_i_mods(x.reliquias);
  modsr jsonb := hueste_i_mods_enemigo(x.grado);
  ej jsonb;
  sueltos int[];
  i int;
  quedan int;
  peor int;
  peor_d numeric;
  gana boolean;
begin
  x.tirada := null;
  x.tirada := hueste_i_lanzar(x);
  quedan := (x.tirada ->> 'relanzar')::int;
  loop
    ej := hueste_i_ejercito(x.dados, x.tirada -> 'caras', x.tallas);
    if p_politica = 'sencillo' then
      gana := (hueste_i_combate(ej, x.actual -> 'enemigos', mods, modsr, campo) ->> 'gana')::boolean;
      x.ultimo := jsonb_build_object('gana', gana); return x;
    end if;
    if p_politica = 'techo' then
      if (hueste_i_combate(ej, x.actual -> 'enemigos', mods, modsr, campo) ->> 'gana')::boolean
         or (hueste_i_combate(t_hs_formar(ej), x.actual -> 'enemigos', mods, modsr, campo) ->> 'gana')::boolean then
        x.ultimo := '{"gana":true}'; return x;
      end if;
    end if;
    -- ¿qué dados se relanzan? los que están por debajo de su media
    sueltos := '{}';
    peor := null; peor_d := 1e9;
    for i in 0 .. array_length(x.dados, 1) - 1 loop
      if t_hs_cara(x, i, (x.tirada -> 'caras' ->> i)::int) - t_hs_media(x, i) < 0 then sueltos := sueltos || (i + 1); end if;
      if t_hs_cara(x, i, (x.tirada -> 'caras' ->> i)::int) - t_hs_media(x, i) < peor_d then
        peor_d := t_hs_cara(x, i, (x.tirada -> 'caras' ->> i)::int) - t_hs_media(x, i); peor := i + 1;
      end if;
    end loop;
    -- el techo, si pierde con todo por encima de la media, relanza el peor
    if p_politica = 'techo' and cardinality(sueltos) = 0 then sueltos := array[peor]; end if;
    exit when quedan <= 0 or cardinality(sueltos) = 0;
    x.tirada := hueste_i_lanzar(x, sueltos);
    quedan := quedan - 1;
  end loop;
  if p_politica = 'techo' then x.ultimo := '{"gana":false}'; return x; end if;
  gana := (hueste_i_combate(t_hs_formar(ej), x.actual -> 'enemigos', mods, modsr, campo) ->> 'gana')::boolean;
  x.ultimo := jsonb_build_object('gana', gana);
  return x;
end;
$$;

-- Una talla al azar (piedra, remaches o cincel), como la política de botín
create or replace function t_hs_tallar(x hueste_expediciones, p_tipo text)
returns jsonb
language plpgsql
as $$
declare
  i int := hueste_i_azar(array_length(x.dados, 1));
  d hueste_dados;
  k int;
  t jsonb;
begin
  select * into d from hueste_dados where id = x.dados[i + 1];
  k := hueste_i_azar(d.caras);
  t := coalesce(x.tallas -> d.id -> k::text, '{}'::jsonb);
  if p_tipo = 'filo' then t := t || jsonb_build_object('atq', coalesce((t ->> 'atq')::int, 0) + 1);
  elsif p_tipo = 'escudo' then t := t || jsonb_build_object('vida', coalesce((t ->> 'vida')::int, 0) + 2);
  else t := jsonb_build_object('copia', d.caras - 1); end if;
  return jsonb_set(case when x.tallas ? d.id then x.tallas else x.tallas || jsonb_build_object(d.id, '{}'::jsonb) end, array[d.id, k::text], t);
end;
$$;

drop function if exists t_hs_expedicion(text, int, text[]);
create or replace function t_hs_expedicion(p_zona text, p_grado int, p_dados text[], p_politica text default 'sencillo')
returns jsonb
language plpgsql
as $$
declare
  x hueste_expediciones;
  op jsonb;
  k int;
  elegido int;
  pref int;
  mejor int;
  o jsonb;
  rel text;
  gana boolean;
  cara int;
  t jsonb;
  d hueste_dados;
begin
  x.zona := p_zona; x.grado := p_grado; x.dados := p_dados; x.tallas := '{}'; x.reliquias := '{}';
  x.banderas := case when p_grado >= 4 then 2 else 3 end; x.max_banderas := x.banderas; x.nodo := 0;
  x.ruta := hueste_i_ruta(p_zona, p_grado);
  while x.nodo < 10 loop
    op := x.ruta -> x.nodo;
    elegido := 0; mejor := 99;
    for k in 0 .. jsonb_array_length(op) - 1 loop
      pref := case op -> k ->> 'tipo'
        when 'hoguera' then case when x.banderas < x.max_banderas then 0 else 5 end
        when 'jefe' then 0 when 'combate' then 1 when 'misterio' then 2 when 'elite' then 3 else 6 end;
      if pref < mejor then mejor := pref; elegido := k; end if;
    end loop;
    x.actual := op -> elegido;

    if x.actual ->> 'tipo' = 'hoguera' then
      x.banderas := least(x.max_banderas, x.banderas + 1);
      x.nodo := x.nodo + 1;
      continue;
    end if;

    if x.actual ->> 'tipo' = 'misterio' then
      if x.actual ->> 'suceso' = 'buhonero' and x.banderas = x.max_banderas and x.banderas > 1 then
        select id into rel from hueste_reliquias where not (id = any(x.reliquias)) order by hueste_i_azar(1000) limit 1;
        if rel is not null then x.banderas := x.banderas - 1; x.reliquias := x.reliquias || rel; end if;
      elsif x.actual ->> 'suceso' = 'tallador' then
        x.tallas := t_hs_tallar(x, 'copia');
      elsif x.actual ->> 'suceso' = 'santuario' and x.banderas = x.max_banderas and x.banderas > 1 then
        x.banderas := x.banderas - 1;
        select * into d from hueste_dados where id = x.dados[1];
        if not (x.tallas ? d.id) then x.tallas := x.tallas || jsonb_build_object(d.id, '{}'::jsonb); end if;
        for cara in 0 .. d.caras - 1 loop
          t := coalesce(x.tallas -> d.id -> cara::text, '{}'::jsonb);
          x.tallas := jsonb_set(x.tallas, array[d.id, cara::text], t || jsonb_build_object('vida', coalesce((t ->> 'vida')::int, 0) + 1));
        end loop;
      elsif x.actual ->> 'suceso' = 'restos' then
        if hueste_i_azar(2) = 0 then
          select id into rel from hueste_reliquias where not (id = any(x.reliquias)) order by hueste_i_azar(1000) limit 1;
          if rel is not null then x.reliquias := x.reliquias || rel; end if;
        else
          -- emboscada: élite y ellos actúan antes
          x.actual := jsonb_build_object('tipo', 'elite', 'condicion', 'emboscada', 'enemigos', hueste_i_encuentro(x.zona, x.nodo + 1, x.grado, 'elite'));
        end if;
      end if;
      if x.actual ->> 'tipo' = 'misterio' then x.nodo := x.nodo + 1; continue; end if;
    end if;

    x := t_hs_encuentro(x, p_politica);
    gana := (x.ultimo ->> 'gana')::boolean;
    if gana then
      x.nodo := x.nodo + 1;
      if x.actual ->> 'tipo' = 'jefe' then return jsonb_build_object('gana', true, 'nodo', 10, 'banderas', x.banderas); end if;
      x.opciones := hueste_i_opciones(x, x.actual ->> 'tipo', false);
      o := null;
      for k in 0 .. jsonb_array_length(x.opciones) - 1 loop
        if x.opciones -> k ->> 'tipo' = 'reliquia' then o := x.opciones -> k; exit; end if;
      end loop;
      if o is null then o := x.opciones -> 0; end if;
      if o ->> 'tipo' = 'reliquia' then x.reliquias := x.reliquias || (o ->> 'id');
      elsif o ->> 'tipo' = 'estandarte' then x.banderas := least(x.max_banderas, x.banderas + 1);
      else x.tallas := t_hs_tallar(x, o ->> 'tipo'); end if;
    else
      if x.actual ->> 'tipo' = 'jefe' then return jsonb_build_object('gana', false, 'nodo', 10, 'banderas', x.banderas); end if;
      x.banderas := x.banderas - 1;
      x.nodo := x.nodo + 1;
      if x.banderas <= 0 then return jsonb_build_object('gana', false, 'nodo', x.nodo, 'banderas', 0); end if;
    end if;
  end loop;
  return jsonb_build_object('gana', false, 'nodo', x.nodo);
end;
$$;

drop function if exists t_hs_lote(text, int, text[], int);
create or replace function t_hs_lote(p_zona text, p_grado int, p_dados text[], p_n int, p_politica text default 'sencillo')
returns text
language plpgsql
as $$
declare
  r jsonb;
  g int := 0;
  jefe int := 0;
  suma int := 0;
  band int := 0;
  i int;
begin
  for i in 1 .. p_n loop
    r := t_hs_expedicion(p_zona, p_grado, p_dados, p_politica);
    if (r ->> 'gana')::boolean then g := g + 1; end if;
    if (r ->> 'nodo')::int >= 10 then jefe := jefe + 1; end if;
    suma := suma + (r ->> 'nodo')::int;
    band := band + coalesce((r ->> 'banderas')::int, 0);
  end loop;
  return format('%-8s g%s %-30s %-8s gana %3s%%  llega al jefe %3s%%  paso medio %s  estandartes al final %s', p_zona, p_grado, array_to_string(p_dados, ','), p_politica,
    round(100.0 * g / p_n), round(100.0 * jefe / p_n), round(suma::numeric / p_n, 1), round(band::numeric / p_n, 1));
end;
$$;

-- Un combate suelto, para comparar dados entre sí: cada dado solo (una tirada al azar) contra un encuentro del paso indicado
create or replace function t_hs_dado(p_dado text, p_zona text, p_paso int, p_n int)
returns text
language plpgsql
as $$
declare
  x hueste_expediciones;
  g int := 0;
  i int;
begin
  x.dados := array[p_dado]; x.reliquias := '{}'; x.tallas := '{}';
  for i in 1 .. p_n loop
    x.tirada := null;
    x.tirada := hueste_i_lanzar(x);
    if (hueste_i_combate(hueste_i_ejercito(x.dados, x.tirada -> 'caras', '{}'), hueste_i_encuentro(p_zona, p_paso, 1, 'combate')) ->> 'gana')::boolean then g := g + 1; end if;
  end loop;
  return format('%-10s solo contra %s paso %s: gana %s%%', p_dado, p_zona, p_paso, round(100.0 * g / p_n));
end;
$$;
