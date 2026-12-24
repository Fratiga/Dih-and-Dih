-- Simulación de expediciones de La Hueste de los Dados para equilibrar (no es una prueba de aprobado o suspenso).
-- Uso: docker exec -i cartas-pruebas psql -U postgres -d hueste -q < docs/pruebas/t_hueste_sim.sql
-- Juega N expediciones con una política sencilla (hoguera si falta un estandarte, si no el combate normal; en el botín, una reliquia o
-- una talla en la cara más floja) y cuenta victorias y hasta dónde se llega.
create or replace function t_hs_expedicion(p_zona text, p_grado int, p_dados text[])
returns jsonb
language plpgsql
as $$
declare
  x hueste_expediciones;
  op jsonb;
  k int;
  i int;
  elegido int;
  res jsonb;
  o jsonb;
  d hueste_dados;
  t jsonb;
  hogueras int := 0;
begin
  x.zona := p_zona; x.grado := p_grado; x.dados := p_dados; x.tallas := '{}'; x.reliquias := '{}';
  x.banderas := case when p_grado >= 4 then 2 else 3 end; x.max_banderas := x.banderas; x.nodo := 0;
  x.ruta := hueste_i_ruta(p_zona, p_grado);
  while x.nodo < 10 loop
    op := x.ruta -> x.nodo;
    elegido := 0;
    for k in 0 .. jsonb_array_length(op) - 1 loop
      if op -> k ->> 'tipo' = 'hoguera' and x.banderas < x.max_banderas then elegido := k; exit; end if;
      if op -> k ->> 'tipo' = 'combate' and op -> elegido ->> 'tipo' <> 'combate' then elegido := k; end if;
    end loop;
    x.actual := op -> elegido;
    if x.actual ->> 'tipo' = 'hoguera' then
      hogueras := hogueras + 1;
      x.banderas := least(x.max_banderas, x.banderas + 1);
      x.nodo := x.nodo + 1;
      continue;
    end if;
    x.tirada := null;
    x.tirada := hueste_i_lanzar(x);
    res := hueste_i_combate(hueste_i_ejercito(x.dados, x.tirada -> 'caras', x.tallas), x.actual -> 'enemigos', hueste_i_mods(x.reliquias), hueste_i_mods_enemigo(x.grado));
    if (res ->> 'gana')::boolean then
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
      else
        i := hueste_i_azar(array_length(x.dados, 1));
        select * into d from hueste_dados where id = x.dados[i + 1];
        k := hueste_i_azar(d.caras);
        t := coalesce(x.tallas -> d.id -> k::text, '{}'::jsonb);
        if o ->> 'tipo' = 'filo' then t := t || jsonb_build_object('atq', coalesce((t ->> 'atq')::int, 0) + 1);
        elsif o ->> 'tipo' = 'escudo' then t := t || jsonb_build_object('vida', coalesce((t ->> 'vida')::int, 0) + 2);
        else t := jsonb_build_object('copia', d.caras - 1); end if;
        x.tallas := jsonb_set(case when x.tallas ? d.id then x.tallas else x.tallas || jsonb_build_object(d.id, '{}'::jsonb) end, array[d.id, k::text], t);
      end if;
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

create or replace function t_hs_lote(p_zona text, p_grado int, p_dados text[], p_n int)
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
    r := t_hs_expedicion(p_zona, p_grado, p_dados);
    if (r ->> 'gana')::boolean then g := g + 1; end if;
    if (r ->> 'nodo')::int >= 10 then jefe := jefe + 1; end if;
    suma := suma + (r ->> 'nodo')::int;
    band := band + coalesce((r ->> 'banderas')::int, 0);
  end loop;
  return format('%-8s g%s %-38s gana %3s%%  llega al jefe %3s%%  paso medio %s  estandartes al final %s', p_zona, p_grado, array_to_string(p_dados, ','), round(100.0 * g / p_n), round(100.0 * jefe / p_n), round(suma::numeric / p_n, 1), round(band::numeric / p_n, 1));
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
