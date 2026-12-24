-- =====================================================================================================================
-- LA HUESTE DE LOS DADOS (docs/hueste.md)
-- Roguelite de expediciones: cada dado es una pequeña hueste con su tabla de resultados. Se fabrican con cartas de Triunfos
-- (las copias se consumen y vuelven a la reserva del mercado), se equipan hasta 4 y se lanzan antes de cada encuentro.
-- El combate es automático y determinista, y lo resuelve ESTE archivo: el navegador solo lo reproduce. Los dados se tiran aquí
-- con el aleatorio del servidor. Nada de lo que manda el cliente decide un resultado, una baja o una recompensa.
--
-- Se puede volver a correr entero (idempotente). Requiere el núcleo de la economía de cartas (economia-1, 3, 5 y 7).
-- INTERRUPTOR: mientras 'hueste_publico' sea false, cada función pública solo responde al admin (fichas_es_admin()).
-- Las recompensas de cartas usan el cierre oficial (cartas_juegos 'hueste') y nacen APAGADAS: activo = false.
-- =====================================================================================================================

insert into cartas_economia_ajustes (clave, valor) values
  ('hueste_publico', 'false')
on conflict (clave) do nothing;

/* ================================================================== 1) CATÁLOGO */
-- Unidades: las que salen de los dados y las enemigas. Los rasgos son un objeto { rasgo: valor } (ver hueste_i_r).
create table if not exists hueste_unidades (
  id text primary key,
  nombre text not null,
  afinidad text not null default '',
  atq int not null,
  vida int not null,
  fila text not null check (fila in ('V', 'R')),        -- V vanguardia (cuerpo a cuerpo), R retaguardia (a distancia)
  vel int not null,
  rasgos jsonb not null default '{}'::jsonb,
  zona text,                                            -- las enemigas: de qué expedición son
  rango text not null default 'normal' check (rango in ('normal', 'elite', 'jefe', 'invocada', 'hueste')),
  coste numeric not null default 0,                     -- para montar encuentros enemigos con un presupuesto
  texto text not null default ''
);

create table if not exists hueste_dados (
  id text primary key,
  nombre text not null,
  afinidad text not null,
  caras int not null check (caras in (4, 6, 8, 10, 12)),
  material text not null,
  identidad text not null,
  resultados jsonb not null,                            -- [[{"u":"legionario","n":1}], ...] una lista por cara
  receta jsonb not null,                                -- {"afinidades":[...], "puntos":n}  (puntos 0 = de serie)
  requiere text,                                        -- zona cuyo jefe hay que vencer para poder fabricarlo
  orden int not null default 0
);

create table if not exists hueste_reliquias (
  id text primary key,                                  -- el id de la carta de Triunfos que la inspira
  nombre text not null,
  texto text not null,
  efecto jsonb not null,
  orden int not null default 0
);

create table if not exists hueste_zonas (
  id text primary key,
  nombre text not null,
  lugar text not null,
  texto text not null,
  jefe text not null references hueste_unidades(id),
  requiere text,                                        -- zona que hay que haber vencido antes
  orden int not null default 0
);

/* ================================================================== 2) DATOS DEL JUGADOR */
create table if not exists hueste_coleccion (
  user_id uuid not null references auth.users(id) on delete cascade,
  dado text not null references hueste_dados(id),
  fabricado timestamptz not null default now(),
  victorias int not null default 0,                     -- jefes vencidos con este dado equipado (muescas)
  primary key (user_id, dado)
);

create table if not exists hueste_fabricaciones (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  dado text not null,
  puntos int not null,
  entrega jsonb not null,
  creado timestamptz not null default now()
);

create table if not exists hueste_progreso (
  user_id uuid primary key references auth.users(id) on delete cascade,
  zonas jsonb not null default '{}'::jsonb,             -- { zona: { "grado": máximo abierto, "vencido": mejor grado vencido, "victorias": n } }
  bestiario jsonb not null default '{}'::jsonb,         -- { unidad enemiga: veces vista }
  expediciones int not null default 0,
  victorias int not null default 0,
  mejor_paso int not null default 0,
  actualizado timestamptz not null default now()
);

create table if not exists hueste_expediciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cliente uuid not null,
  zona text not null references hueste_zonas(id),
  grado int not null default 1,
  estado text not null,
  paso int not null default 0,                          -- cuenta de acciones (las peticiones llevan el paso que veían: repetir es seguro)
  nodo int not null default 0,                          -- encuentros superados (0 a 10; el 10 es el jefe)
  banderas int not null default 3,
  max_banderas int not null default 3,
  dados text[] not null,
  tallas jsonb not null default '{}'::jsonb,            -- { dado: { "cara": { "copia": n, "atq": n, "vida": n } } }
  reliquias text[] not null default '{}',
  ruta jsonb not null,                                  -- [ [ {tipo, enemigos:[...], extra:[...]} , ...] por paso ]
  actual jsonb,                                         -- el nodo elegido ahora
  tirada jsonb,                                         -- { caras:[...], relanzar:n, ejercito:[...] }
  opciones jsonb,                                       -- lo que se puede elegir en el botín o la hoguera
  ultimo jsonb,                                         -- el último combate (registro para reproducirlo)
  historial jsonb not null default '[]'::jsonb,         -- un resumen por encuentro
  premio jsonb,                                         -- lo que se ganó al terminar
  creada timestamptz not null default now(),
  actualizada timestamptz not null default now(),
  terminada timestamptz,
  unique (user_id, cliente)
);
alter table hueste_expediciones drop constraint if exists hueste_expediciones_estado_check;
alter table hueste_expediciones add constraint hueste_expediciones_estado_check
  check (estado in ('ruta', 'despliegue', 'botin', 'hoguera', 'evento', 'victoria', 'derrota', 'abandonada'));
drop index if exists hueste_expediciones_activa;
create unique index if not exists hueste_expediciones_activa on hueste_expediciones (user_id) where estado in ('ruta', 'despliegue', 'botin', 'hoguera', 'evento');

revoke all on hueste_unidades, hueste_dados, hueste_reliquias, hueste_zonas, hueste_coleccion, hueste_fabricaciones, hueste_progreso, hueste_expediciones from anon, authenticated;
alter table hueste_coleccion enable row level security;
alter table hueste_fabricaciones enable row level security;
alter table hueste_progreso enable row level security;
alter table hueste_expediciones enable row level security;

/* ================================================================== 3) CONTENIDO */
-- Coste de una unidad para montar encuentros: lo que pesa en un combate, a ojo y ajustado con la simulación (docs/hueste.md).
create or replace function hueste_i_coste(p_atq int, p_vida int, p_r jsonb)
returns numeric
language sql
immutable
as $$
  select round((p_atq * 1.4 + p_vida * 0.55
    + case when p_r ? 'provocar' then 0.8 else 0 end + case when p_r ? 'vuela' then 0.8 else 0 end
    + case when p_r ? 'duro' then 1.2 else 0 end + case when p_r ? 'barrera' then 0.9 else 0 end
    + coalesce((p_r ->> 'regen')::numeric, 0) * 1.3 + coalesce((p_r ->> 'veneno')::numeric, 0) * 0.9
    + coalesce((p_r ->> 'renace')::numeric, 0) * 0.7 + case when p_r ? 'arrollar' then 0.7 else 0 end
    + case when p_r ? 'doble' then 2.2 else 0 end + coalesce((p_r ->> 'sanador')::numeric, 0) * 0.9
    + coalesce((p_r ->> 'espinas')::numeric, 0) * 0.8 + coalesce((p_r ->> 'vampiro')::numeric, 0) * 0.8
    + coalesce((p_r ->> 'al_entrar_todos')::numeric, 0) * 1.6 + coalesce((p_r ->> 'al_entrar_aturdir')::numeric, 0) * 1.0)::numeric, 1)
$$;

-- id, nombre, afinidad, atq, vida, fila, vel, rasgos, zona, rango, texto
with u (id, nombre, afinidad, atq, vida, fila, vel, rasgos, zona, rango, texto) as (values
  -- Juramento
  ('legionario', 'Legionario', 'juramento', 2, 4, 'V', 3, '{"provocar":1}', null, 'hueste', 'Escudo alto y paso firme. Los golpes van primero contra él.'),
  ('peregrino', 'Peregrino del Alba', 'juramento', 1, 3, 'R', 2, '{"sanador":2}', null, 'hueste', 'Cura 2 al aliado más herido. Si nadie lo necesita, ataca.'),
  ('vigia', 'Vigía de la Grieta', 'juramento', 1, 6, 'V', 1, '{"provocar":1,"barrera":1}', null, 'hueste', 'Goliat que escucha el hielo. El primer golpe que recibe no le hace nada.'),
  -- Cacería
  ('lobo', 'Lobo', 'caceria', 2, 2, 'V', 5, '{"cazador":1}', null, 'hueste', '+1 de daño contra unidades ya heridas.'),
  ('halcon', 'Halcón Linire', 'caceria', 2, 2, 'R', 6, '{"vuela":1}', null, 'hueste', 'Vuela: golpea primero a la retaguardia enemiga.'),
  ('colmillo', 'Colmillo Gris', 'caceria', 3, 3, 'V', 8, '{}', null, 'hueste', 'Bestia de patas largas y colmillos que rozan el suelo. Casi siempre golpea primero.'),
  ('hiena', 'Hiena de La Jauría', 'caceria', 1, 2, 'V', 6, '{"manada":2}', null, 'hueste', '+1 de ataque por cada otra Hiena viva (hasta +2).'),
  ('guiverno', 'Guiverno', 'caceria', 4, 4, 'R', 5, '{"vuela":1,"contra_tierra":1}', null, 'hueste', 'Vuela. +1 de daño contra unidades que no vuelan.'),
  -- Carne
  ('kobold', 'Kobold', 'carne', 1, 1, 'V', 4, '{"manada":3}', null, 'hueste', '+1 de ataque por cada otro Kobold vivo (hasta +3).'),
  ('cubo', 'Cubo gelatinoso', 'carne', 2, 5, 'V', 1, '{"absorber":1}', null, 'hueste', 'Cada vez que mata, gana +1/+1.'),
  ('guillotina', 'Guillotina', 'carne', 4, 4, 'V', 3, '{"arrollar":1}', null, 'hueste', 'Una gata enorme con un apetito que no se acaba. Arrolla.'),
  ('dragarto', 'Dragarto', 'carne', 3, 6, 'V', 2, '{"arrollar":1}', null, 'hueste', 'Arrollar: el daño que sobra al matar pasa a la siguiente unidad.'),
  ('hidra', 'Hidra', 'carne', 3, 7, 'V', 2, '{"regen":2}', null, 'hueste', 'Recupera 2 de vida al empezar su turno.'),
  ('ent', 'Ent Mayor', 'carne', 2, 6, 'V', 1, '{"provocar":1,"aura_carne":1}', null, 'hueste', 'Provocar. Tus demás unidades de Carne tienen +1 de ataque.'),
  -- Sombra
  ('comadreja', 'Comadreja', 'sombra', 2, 2, 'V', 6, '{"escurridizo":1,"asesino":1}', null, 'hueste', 'Nadie la ve la primera ronda. Va a por el enemigo con menos vida.'),
  ('mimico', 'Mímico', 'sombra', 2, 3, 'V', 3, '{"al_morir_aturde":1}', null, 'hueste', 'Al morir, quien lo mató pierde su siguiente turno.'),
  ('cofrade', 'Cofrade del Carbón', 'sombra', 2, 3, 'R', 4, '{"veneno":2}', null, 'hueste', 'Envenena: 1 de daño por ronda durante 2 rondas.'),
  ('basilisco', 'Basilisco', 'sombra', 2, 6, 'V', 1, '{"petrifica":1}', null, 'hueste', 'Quien lo golpea cuerpo a cuerpo pierde su siguiente turno.'),
  ('medusa_s', 'Medusa', 'sombra', 2, 4, 'R', 3, '{"al_entrar_todos":1}', null, 'hueste', 'Al entrar, 1 de daño a cada enemigo.'),
  ('eclivelo', 'Eclivelo', 'sombra', 4, 3, 'V', 7, '{"escurridizo":1,"asesino":1,"al_entrar_reserva":1}', null, 'hueste', 'Al entrar, se lleva una unidad de la reserva enemiga (o hace 2 de daño al más débil).'),
  ('senora', 'Señora de la Madriguera', 'sombra', 2, 4, 'R', 4, '{"al_entrar_aturdir":2}', null, 'hueste', 'Al entrar, el enemigo con más ataque pierde sus 2 siguientes turnos.'),
  -- Eternidad
  ('gargola', 'Gárgola', 'eternidad', 2, 3, 'V', 2, '{"duro":1,"al_morir_crea":"fragmento"}', null, 'hueste', 'Duro. Al morir deja un Fragmento de gárgola (2/2, Duro).'),
  ('fragmento', 'Fragmento de gárgola', 'eternidad', 2, 2, 'V', 1, '{"duro":1}', null, 'invocada', 'Duro: recibe 1 menos de daño.'),
  ('cuervo', 'Cuervo del augurio', 'eternidad', 1, 1, 'R', 6, '{"vuela":1,"aura_frente":1}', null, 'hueste', 'El aliado de vanguardia de su columna tiene +1 de ataque.'),
  ('gelifante', 'Gelifante', 'eternidad', 3, 7, 'V', 1, '{"duro":1}', null, 'hueste', 'Duro: recibe 1 menos de daño.'),
  ('protodraco', 'Protodraco', 'eternidad', 3, 5, 'R', 4, '{"vuela":1,"al_entrar_dano":2}', null, 'hueste', 'Vuela. Al entrar, 2 de daño al primer enemigo.'),
  ('fenix', 'Fénix', 'eternidad', 4, 4, 'R', 5, '{"vuela":1,"renace":2}', null, 'hueste', 'La primera vez que muere, vuelve con 2 de vida.'),
  -- Arcano
  ('aeromanta', 'Aeromanta', 'arcano', 2, 3, 'R', 4, '{"vuela":1}', null, 'hueste', 'Vuela: golpea primero a la retaguardia enemiga.'),
  ('fulguepardo', 'Fulguepardo', 'arcano', 2, 3, 'V', 8, '{"escurridizo":1}', null, 'hueste', 'Muy rápido. Nadie lo puede elegir la primera ronda.'),
  ('automata', 'Autómata', 'arcano', 1, 2, 'V', 2, '{}', null, 'hueste', 'Obedece y aguanta lo que puede.'),
  ('pegaso', 'Pegaso', 'arcano', 2, 3, 'R', 5, '{"vuela":1,"al_entrar_vuela":1}', null, 'hueste', 'Al entrar, el aliado de vanguardia con más ataque gana Vuela.'),
  ('kirin', 'Kirin', 'arcano', 2, 4, 'R', 3, '{"al_entrar_cura_todos":2}', null, 'hueste', 'Al entrar, cura 2 a cada aliado y les quita el veneno.'),
  ('unicornio', 'Unicornio', 'arcano', 2, 4, 'R', 3, '{"al_entrar_cura_max":1}', null, 'hueste', 'Al entrar, cura del todo al aliado más herido.'),
  ('engranaje', 'Primer Engranaje', 'arcano', 2, 5, 'R', 2, '{"al_entrar_crea":"automata","crea_n":2,"aura_automata":1}', null, 'hueste', 'Al entrar, crea 2 Autómatas. Tus Autómatas tienen +1 de ataque.'),
  ('dmagma', 'Dragón de Magma', 'arcano', 4, 5, 'V', 3, '{"arrollar":1,"al_entrar_dano":2}', null, 'hueste', 'Arrollar. Al entrar, 2 de daño al primer enemigo.'),
  ('ddorado', 'Dragón Dorado', 'arcano', 3, 4, 'R', 4, '{"vuela":1,"tesoro":1}', null, 'hueste', 'Vuela. Si gana el combate, el botín tiene una opción más.'),

  -- Las dunas de Mravec
  ('carapek', 'Carapek', 'carne', 1, 4, 'V', 2, '{"duro":1}', 'mravec', 'normal', 'Caparazón de arena prensada. Recibe 1 menos de daño.'),
  ('zumbral', 'Zumbral', 'caceria', 2, 2, 'R', 6, '{"vuela":1}', 'mravec', 'normal', 'Zumba sobre las dunas y cae sobre la retaguardia.'),
  ('melkora', 'Melkora', 'sombra', 2, 3, 'R', 5, '{"vuela":1,"veneno":1}', 'mravec', 'normal', 'Abeja colosal. Vuela y su aguijón envenena.'),
  ('customex', 'Customex', 'carne', 2, 5, 'V', 2, '{"provocar":1}', 'mravec', 'normal', 'Guarda el hormiguero con el cuerpo.'),
  ('segantula', 'Segantula', 'sombra', 3, 4, 'V', 5, '{"veneno":2}', 'mravec', 'normal', 'Veneno espeso: 2 rondas de daño.'),
  ('latespina', 'Latespina', 'carne', 3, 5, 'V', 3, '{"espinas":1}', 'mravec', 'normal', 'Quien la golpea cuerpo a cuerpo recibe 1 de daño.'),
  ('venatomex', 'Venatomex', 'caceria', 3, 3, 'R', 5, '{"vuela":1}', 'mravec', 'normal', 'Hormiga alada de caza. Vuela.'),
  ('toxocien', 'Toxocien', 'sombra', 1, 2, 'V', 6, '{"veneno":3,"escurridizo":1}', 'mravec', 'normal', 'Del largo de un dedo, escondido en la arena. Su veneno dura 3 rondas.'),
  ('quelarion', 'Quelarión', 'carne', 4, 7, 'V', 3, '{"arrollar":1,"duro":1}', 'mravec', 'elite', 'Pinzas de arenisca. Arrolla y aguanta.'),
  ('voravermis', 'Voravermis', 'carne', 5, 9, 'V', 2, '{"regen":2}', 'mravec', 'elite', 'Gusano devorador. Se regenera.'),
  ('gusano', 'Gusano de arena', 'carne', 2, 2, 'V', 4, '{"escurridizo":1}', 'mravec', 'invocada', 'Sale de debajo de la arena: nadie lo ve la primera ronda.'),
  ('madre', 'La Madre del Desierto', 'carne', 4, 24, 'V', 2, '{"jefe":"madre","duro":1}', 'mravec', 'jefe', 'Duro. Cada ronda pare un Gusano de arena. Venerada en Mravec desde antes del Quitinismo.'),
  ('cria_madre', 'Cría de la Madre', 'carne', 3, 6, 'V', 2, '{"al_morir_crea":"gusano","crea_n":2}', 'mravec', 'invocada', 'Al morir deja 2 Gusanos de arena.'),

  -- La costa de Genevia
  ('pinzaro', 'Pinzaro', 'caceria', 3, 3, 'V', 4, '{}', 'genevia', 'normal', 'Un camarón del tamaño de un bote de remos.'),
  ('tenazur', 'Tenazur', 'juramento', 2, 5, 'V', 2, '{"duro":1}', 'genevia', 'normal', 'Cangrejo colosal de caparazón durísimo.'),
  ('escualopo', 'Escualopo', 'caceria', 3, 2, 'V', 7, '{}', 'genevia', 'normal', 'Rápido como el agua que lo trae.'),
  ('medusa_e', 'Medusa de Genevia', 'sombra', 1, 2, 'R', 3, '{"veneno":2}', 'genevia', 'normal', 'Sus filamentos envenenan.'),
  ('hipocampo', 'Hipocampo', 'arcano', 1, 3, 'R', 4, '{"sanador":2}', 'genevia', 'normal', 'Cura 2 al aliado más herido.'),
  ('kelpie', 'Kelpie', 'carne', 2, 4, 'V', 4, '{"al_entrar_aturdir":1}', 'genevia', 'normal', 'Al llegar, el enemigo con más ataque pierde su siguiente turno.'),
  ('dentavela', 'Dentavela', 'caceria', 4, 3, 'V', 5, '{"arrollar":1}', 'genevia', 'normal', 'Arrollar.'),
  ('algarraz', 'Algarraz', 'sombra', 3, 5, 'V', 3, '{"espinas":1,"escurridizo":1}', 'genevia', 'normal', 'Parece un montón de algas. Quien lo golpea se clava sus espinas.'),
  ('rostrodonte', 'Rostrodonte', 'caceria', 5, 6, 'V', 6, '{"arrollar":1,"duro":1}', 'genevia', 'elite', 'Tiburón de nariz espinosa. Embiste y arrolla.'),
  ('tentabismo', 'Tentabismo', 'arcano', 3, 8, 'V', 2, '{"doble":1}', 'genevia', 'elite', 'Golpea a dos enemigos a la vez.'),
  ('kraken', 'Kraken', 'arcano', 4, 36, 'V', 3, '{"jefe":"kraken","doble":1}', 'genevia', 'jefe', 'Golpea a dos enemigos. Cada tres rondas, la marea hace 2 de daño a todos.'),
  ('tentaculo', 'Tentáculo del Kraken', 'arcano', 3, 5, 'V', 3, '{"doble":1}', 'genevia', 'invocada', 'Golpea a dos enemigos a la vez.'),

  -- El osario de Osses
  ('osteovoro', 'Osteovoro', 'eternidad', 1, 2, 'V', 4, '{"renace":1}', 'osses', 'normal', 'La primera vez que muere, se recompone con 1 de vida.'),
  ('urzul', 'Urzul', 'eternidad', 2, 3, 'R', 4, '{"vuela":1}', 'osses', 'normal', 'Quimera cosida en los talleres de Osses. Vuela.'),
  ('carronabueso', 'Carroñabueso', 'sombra', 2, 3, 'R', 4, '{"devora":1}', 'osses', 'normal', 'Cada vez que muere un aliado suyo, gana +1/+1.'),
  ('osarion', 'Osarion', 'juramento', 2, 7, 'V', 1, '{"provocar":1,"duro":1}', 'osses', 'normal', 'Una pared de huesos. Provocar y Duro.'),
  ('craniopinza', 'Craniopinza', 'caceria', 3, 4, 'V', 4, '{"cazador":1}', 'osses', 'normal', '+1 de daño contra unidades heridas.'),
  ('longibrazo', 'Longibrazo', 'eternidad', 3, 4, 'R', 3, '{}', 'osses', 'normal', 'Alcanza desde atrás.'),
  ('susurromante', 'Susurromante', 'arcano', 1, 4, 'R', 3, '{"al_entrar_aturdir":2}', 'osses', 'normal', 'Al llegar, el enemigo con más ataque pierde sus 2 siguientes turnos.'),
  ('triturahuesos', 'Triturahuesos', 'carne', 4, 5, 'V', 3, '{"arrollar":1}', 'osses', 'normal', 'Arrollar.'),
  ('sanguinario', 'Sanguinario', 'sombra', 3, 6, 'V', 5, '{"vampiro":2}', 'osses', 'elite', 'Cada golpe que da le cura 2.'),
  ('fulgurhueso', 'Fulgurhueso', 'eternidad', 5, 5, 'V', 6, '{"renace":2}', 'osses', 'elite', 'Felino esquelético recorrido por rayos. La primera vez que muere, vuelve con 2 de vida.'),
  ('podredumbre', 'Dragón de la Podredumbre', 'eternidad', 5, 40, 'V', 2, '{"jefe":"podredumbre"}', 'osses', 'jefe', 'Cada tres rondas, su aliento hace 2 de daño y envenena a todos.')
)
insert into hueste_unidades (id, nombre, afinidad, atq, vida, fila, vel, rasgos, zona, rango, coste, texto)
select id, nombre, afinidad, atq, vida, fila, vel, rasgos::jsonb, zona, rango, hueste_i_coste(atq, vida, rasgos::jsonb), texto from u
on conflict (id) do update set nombre = excluded.nombre, afinidad = excluded.afinidad, atq = excluded.atq, vida = excluded.vida, fila = excluded.fila,
  vel = excluded.vel, rasgos = excluded.rasgos, zona = excluded.zona, rango = excluded.rango, coste = excluded.coste, texto = excluded.texto;

insert into hueste_zonas (id, nombre, lugar, texto, jefe, requiere, orden) values
  ('mravec', 'Las dunas de Mravec', 'Mravec', 'Arena que se mueve sola, hormigueros del tamaño de un pueblo y, en el centro, la Madre del Desierto.', 'madre', null, 1),
  ('genevia', 'La costa de Genevia', 'Genevia', 'Calas, arrecifes y lo que la marea deja varado. Más allá de la rompiente espera el Kraken.', 'kraken', 'mravec', 2),
  ('osses', 'El osario de Osses', 'Osses', 'Galerías de hueso bajo el Trono de Ceniza. Al fondo duerme el Dragón de la Podredumbre.', 'podredumbre', 'genevia', 3)
on conflict (id) do update set nombre = excluded.nombre, lugar = excluded.lugar, texto = excluded.texto, jefe = excluded.jefe, requiere = excluded.requiere, orden = excluded.orden;

insert into hueste_dados (id, nombre, afinidad, caras, material, identidad, resultados, receta, requiere, orden) values
  ('juramento', 'Dado del Juramento', 'juramento', 6, 'acero', 'Aguanta la línea. Provocar, barreras y curas.',
   '[[{"u":"legionario","n":2}],[{"u":"legionario","n":2}],[{"u":"legionario","n":1},{"u":"peregrino","n":1}],[{"u":"legionario","n":3}],[{"u":"vigia","n":1},{"u":"peregrino","n":1}],[{"u":"vigia","n":1},{"u":"legionario","n":2}]]',
   '{"afinidades":["juramento"],"puntos":0}', null, 1),
  ('caceria', 'Dado de la Cacería', 'caceria', 6, 'madera y colmillo', 'Llega a la retaguardia y remata a los heridos.',
   '[[{"u":"lobo","n":2}],[{"u":"lobo","n":2}],[{"u":"halcon","n":1}],[{"u":"colmillo","n":1}],[{"u":"hiena","n":3}],[{"u":"guiverno","n":1}]]',
   '{"afinidades":["caceria"],"puntos":0}', null, 2),
  ('carne', 'Dado de la Carne', 'carne', 8, 'carne y gelatina', 'Cantidad y crecimiento. Lo que sobrevive se hace más grande.',
   '[[{"u":"kobold","n":3}],[{"u":"kobold","n":3}],[{"u":"kobold","n":3}],[{"u":"cubo","n":1}],[{"u":"guillotina","n":1}],[{"u":"dragarto","n":1}],[{"u":"hidra","n":1}],[{"u":"ent","n":1}]]',
   '{"afinidades":["carne"],"puntos":0}', null, 3),
  ('sombra', 'Dado de la Sombra', 'sombra', 8, 'obsidiana', 'Frena al enemigo: veneno, turnos perdidos y asesinos.',
   '[[{"u":"comadreja","n":2}],[{"u":"comadreja","n":2}],[{"u":"mimico","n":1}],[{"u":"cofrade","n":1}],[{"u":"basilisco","n":1}],[{"u":"medusa_s","n":1}],[{"u":"eclivelo","n":1}],[{"u":"senora","n":1}]]',
   '{"afinidades":["sombra"],"puntos":10}', null, 4),
  ('eternidad', 'Dado de la Eternidad', 'eternidad', 6, 'hueso y piedra', 'No cae: Duro, restos que siguen peleando y un Fénix que vuelve.',
   '[[{"u":"gargola","n":1}],[{"u":"gargola","n":1}],[{"u":"cuervo","n":3}],[{"u":"gelifante","n":1}],[{"u":"protodraco","n":1}],[{"u":"fenix","n":1}]]',
   '{"afinidades":["eternidad"],"puntos":10}', null, 5),
  ('arcano', 'Dado Arcano', 'arcano', 10, 'cristal', 'Pocas unidades y mucho efecto: curas, vuelo, autómatas y dragones.',
   '[[{"u":"aeromanta","n":2}],[{"u":"aeromanta","n":2}],[{"u":"fulguepardo","n":1}],[{"u":"automata","n":2}],[{"u":"pegaso","n":1}],[{"u":"kirin","n":1}],[{"u":"unicornio","n":1}],[{"u":"engranaje","n":1}],[{"u":"dmagma","n":1}],[{"u":"ddorado","n":1}]]',
   '{"afinidades":["arcano"],"puntos":12}', null, 6),
  ('dunas', 'Dado de las Dunas', 'carne', 8, 'quitina y arena', 'Lo que se trajo de Mravec. Enjambres que salen de la arena.',
   '[[{"u":"gusano","n":2}],[{"u":"gusano","n":2}],[{"u":"carapek","n":2}],[{"u":"zumbral","n":2}],[{"u":"segantula","n":1}],[{"u":"latespina","n":1}],[{"u":"venatomex","n":1}],[{"u":"cria_madre","n":1}]]',
   '{"afinidades":["carne","caceria"],"puntos":14}', 'mravec', 7),
  ('marea', 'Dado de la Marea', 'arcano', 10, 'nácar', 'Lo que dejó la marea de Genevia. Caparazones, venenos y un tentáculo.',
   '[[{"u":"pinzaro","n":2}],[{"u":"escualopo","n":2}],[{"u":"medusa_e","n":2}],[{"u":"hipocampo","n":1}],[{"u":"kelpie","n":1}],[{"u":"tenazur","n":2}],[{"u":"dentavela","n":1}],[{"u":"algarraz","n":1}],[{"u":"rostrodonte","n":1}],[{"u":"tentaculo","n":1}]]',
   '{"afinidades":["arcano","sombra"],"puntos":14}', 'genevia', 8),
  ('osario', 'Dado del Osario', 'eternidad', 6, 'hueso ennegrecido', 'Lo que no se quedó en Osses. Huesos que vuelven a levantarse.',
   '[[{"u":"osteovoro","n":3}],[{"u":"urzul","n":2}],[{"u":"carronabueso","n":1}],[{"u":"osarion","n":1}],[{"u":"susurromante","n":1}],[{"u":"fulgurhueso","n":1}]]',
   '{"afinidades":["eternidad","juramento"],"puntos":14}', 'osses', 9)
on conflict (id) do update set nombre = excluded.nombre, afinidad = excluded.afinidad, caras = excluded.caras, material = excluded.material, identidad = excluded.identidad,
  resultados = excluded.resultados, receta = excluded.receta, requiere = excluded.requiere, orden = excluded.orden;

insert into hueste_reliquias (id, nombre, texto, efecto, orden) values
  ('cuerno-de-guerra', 'Cuerno de guerra', 'En la primera ronda tus unidades tienen +2 de ataque.', '{"atq_r1":2}', 1),
  ('estandarte-de-brurland', 'Estandarte de Brurland', 'Tu primera unidad de vanguardia gana Provocar y +3 de vida.', '{"estandarte":3}', 2),
  ('brujula-de-los-cartografos', 'Brújula de los Cartógrafos', 'Puedes relanzar un dado más en cada encuentro.', '{"relanzar":1}', 3),
  ('botas-de-velocidad', 'Botas de velocidad', 'Tus unidades tienen +2 de velocidad.', '{"vel":2}', 4),
  ('antidoto', 'Antídoto', 'Tus unidades no sufren veneno.', '{"sin_veneno":1}', 5),
  ('reliquia-de-asmodeo', 'Reliquia de Asmodeo', 'Tus unidades de Juramento tienen +1/+1.', '{"juramento":1}', 6),
  ('bomba-alquimica-de-nernib', 'Bomba alquímica de Nernib', 'Al empezar el combate, 4 de daño a la unidad enemiga con más vida.', '{"bomba":4}', 7),
  ('moneda-de-la-suerte', 'Moneda de la suerte', 'Si un dado saca su cara más baja, se relanza solo (una vez).', '{"moneda":1}', 8),
  ('mapa-del-tesoro', 'Mapa del tesoro', 'El botín ofrece una opción más.', '{"botin":1}', 9),
  ('capa-elfica', 'Capa élfica', 'Tus unidades de retaguardia empiezan con Barrera.', '{"capa":1}', 10),
  ('muro-de-escudos', 'Muro de escudos', 'En la primera ronda tu vanguardia recibe 1 menos de daño.', '{"muro":1}', 11),
  ('taberna-del-camino', 'Taberna del Camino', 'Si ganas un combate sin bajas, recuperas un estandarte.', '{"taberna":1}', 12)
on conflict (id) do update set nombre = excluded.nombre, texto = excluded.texto, efecto = excluded.efecto, orden = excluded.orden;

/* ================================================================== 4) PIEZAS */
create or replace function hueste_i_error(p_msg text, p_codigo text)
returns void
language plpgsql
as $$
begin
  raise exception '%', p_msg using hint = p_codigo;
end;
$$;

-- Un número entre 0 y p_n - 1 con el aleatorio del servidor
create or replace function hueste_i_azar(p_n int)
returns int
language sql
volatile
as $$
  select (('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % greatest(p_n, 1))::int
$$;

create or replace function hueste_i_acceso()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then perform hueste_i_error('Hay que iniciar sesión.', 'sin_sesion'); end if;
  if not (cartas_ajuste('hueste_publico', 'false'))::text::boolean and not coalesce(fichas_es_admin(), false) then
    perform hueste_i_error('La Hueste de los Dados todavía no está abierta.', 'oculto');
  end if;
end;
$$;

-- Valor de un rasgo: el número que lleva, 1 si es una marca sin número, 0 si no lo tiene
create or replace function hueste_i_r(p_r jsonb, p_k text)
returns int
language sql
immutable
as $$
  select case when p_r is null or not (p_r ? p_k) then 0
              when jsonb_typeof(p_r -> p_k) = 'number' then (p_r ->> p_k)::int
              else 1 end
$$;

/* ================================================================== 5) EL COMBATE
   Determinista: con los mismos ejércitos sale siempre lo mismo. Reglas (docs/hueste.md, «El combate»):
   - Cada bando tiene 4 casillas de vanguardia y 4 de retaguardia. Lo que no cabe espera en la reserva y entra cuando se libera sitio.
   - Cada ronda actúan todos, de más a menos velocidad (empate: primero la hueste, luego el orden de entrada).
   - Objetivo por defecto: la línea enemiga de delante (la retaguardia solo cuando no queda nadie delante). Dentro de la línea, primero
     quien tenga Provocar, después la casilla de la misma columna, después la más cercana.
   - Vuela: golpea primero a la retaguardia. Asesino: al enemigo con menos vida. Escurridizo: nadie lo elige en la primera ronda.
   - Desde la ronda 13, Agotamiento: cada unidad pierde (ronda - 12) de vida al empezar la ronda. A la ronda 30 gana quien defiende.
   El registro (eventos) es lo que el navegador reproduce. */
drop type if exists hueste_u cascade;
create type hueste_u as (
  k int, lado int, uid text, nombre text, afin text,
  atq int, vida int, vmax int, vel int, fila text, col int,
  estado text,               -- reserva, campo, muerto, fuera
  ras jsonb, veneno int, aturdido int, barrera boolean, renacido boolean, vuela boolean,
  hecho int, recibido int, bajas int, ent int
);

-- El ataque de una unidad contra otra, con todo lo que lo modifica
create or replace function hueste_i_atq(us hueste_u[], i int, t int, ronda int, mods jsonb)
returns int
language plpgsql
immutable
as $$
declare
  a int := us[i].atq;
  j int;
  n int;
begin
  if hueste_i_r(us[i].ras, 'cazador') > 0 and us[t].vida < us[t].vmax then a := a + hueste_i_r(us[i].ras, 'cazador'); end if;
  if hueste_i_r(us[i].ras, 'contra_tierra') > 0 and not us[t].vuela then a := a + hueste_i_r(us[i].ras, 'contra_tierra'); end if;
  if hueste_i_r(us[i].ras, 'manada') > 0 then
    n := 0;
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if j <> i and us[j].lado = us[i].lado and us[j].estado = 'campo' and us[j].uid = us[i].uid then n := n + 1; end if;
    end loop;
    a := a + least(n, hueste_i_r(us[i].ras, 'manada'));
  end if;
  for j in 1 .. coalesce(array_length(us, 1), 0) loop
    if j <> i and us[j].lado = us[i].lado and us[j].estado = 'campo' then
      if hueste_i_r(us[j].ras, 'aura_carne') > 0 and us[i].afin = 'carne' then a := a + hueste_i_r(us[j].ras, 'aura_carne'); end if;
      if hueste_i_r(us[j].ras, 'aura_automata') > 0 and us[i].uid = 'automata' then a := a + hueste_i_r(us[j].ras, 'aura_automata'); end if;
      if hueste_i_r(us[j].ras, 'aura_frente') > 0 and us[i].fila = 'V' and us[j].fila = 'R' and us[j].col = us[i].col then a := a + hueste_i_r(us[j].ras, 'aura_frente'); end if;
    end if;
  end loop;
  if us[i].lado = 0 and ronda = 1 then a := a + coalesce((mods ->> 'atq_r1')::int, 0); end if;
  return greatest(a, 0);
end;
$$;

-- Elige objetivo para la unidad i. p_excluir: una unidad que no cuenta (el segundo golpe de Doble, Arrollar). 0 si no hay nadie.
create or replace function hueste_i_objetivo(us hueste_u[], i int, ronda int, p_excluir int default 0)
returns int
language plpgsql
immutable
as $$
declare
  j int;
  mejor int := 0;
  puntos numeric;
  mejor_p numeric := -1e9;
  enemigo int := 1 - us[i].lado;
  hay_v boolean := false;
  hay_r boolean := false;
  asesino boolean := hueste_i_r(us[i].ras, 'asesino') > 0;
  vuela boolean := us[i].vuela;
  cuerpo boolean := us[i].fila = 'V' and not us[i].vuela;
  linea text;
begin
  for j in 1 .. coalesce(array_length(us, 1), 0) loop
    if us[j].lado = enemigo and us[j].estado = 'campo' and j <> p_excluir
       and not (ronda = 1 and hueste_i_r(us[j].ras, 'escurridizo') > 0) then
      if us[j].fila = 'V' then hay_v := true; else hay_r := true; end if;
    end if;
  end loop;
  if not hay_v and not hay_r then
    -- solo quedan escurridizos en la primera ronda: se espera
    return 0;
  end if;
  linea := case when vuela and hay_r then 'R' when hay_v then 'V' else 'R' end;
  for j in 1 .. coalesce(array_length(us, 1), 0) loop
    if us[j].lado <> enemigo or us[j].estado <> 'campo' or j = p_excluir then continue; end if;
    if ronda = 1 and hueste_i_r(us[j].ras, 'escurridizo') > 0 then continue; end if;
    if asesino then
      puntos := -us[j].vida * 100 - us[j].col;
    else
      if us[j].fila <> linea then continue; end if;
      puntos := 0;
      if linea = 'V' and hueste_i_r(us[j].ras, 'provocar') > 0 then puntos := puntos + 1000; end if;
      if cuerpo and us[j].vuela then puntos := puntos - 500; end if;          -- al que vuela le cuesta llegar al cuerpo a cuerpo
      puntos := puntos - abs(us[j].col - us[i].col) * 10 - us[j].col;
    end if;
    if puntos > mejor_p then mejor_p := puntos; mejor := j; end if;
  end loop;
  return mejor;
end;
$$;

-- Busca casilla libre para la unidad i en su fila preferida (o la otra). Devuelve 'V0'..'R3' o null.
create or replace function hueste_i_casilla(us hueste_u[], i int)
returns text
language plpgsql
immutable
as $$
declare
  f text;
  c int;
  j int;
  ocupada boolean;
begin
  foreach f in array array[us[i].fila, case when us[i].fila = 'V' then 'R' else 'V' end] loop
    for c in 0 .. 3 loop
      ocupada := false;
      for j in 1 .. coalesce(array_length(us, 1), 0) loop
        if us[j].lado = us[i].lado and us[j].estado = 'campo' and us[j].fila = f and us[j].col = c then ocupada := true; exit; end if;
      end loop;
      if not ocupada then return f || c; end if;
    end loop;
  end loop;
  return null;
end;
$$;

-- Añade una unidad nueva (invocada) a la reserva de un bando
create or replace function hueste_i_nueva(inout us hueste_u[], p_lado int, p_uid text, p_delante boolean default true)
language plpgsql
as $$
declare
  d hueste_unidades%rowtype;
  n int := coalesce(array_length(us, 1), 0);
  e int;
begin
  select * into d from hueste_unidades where id = p_uid;
  if not found then return; end if;
  select coalesce(case when p_delante then min(x.ent) - 1 else max(x.ent) + 1 end, 1) into e from unnest(us) x where x.lado = p_lado and x.estado = 'reserva';
  if e is null then e := n + 1; end if;
  us := us || row(n + 1, p_lado, d.id, d.nombre, d.afinidad, d.atq, d.vida, d.vida, d.vel, d.fila, -1, 'reserva', d.rasgos, 0, 0,
                  hueste_i_r(d.rasgos, 'barrera') > 0, false, hueste_i_r(d.rasgos, 'vuela') > 0, 0, 0, 0, coalesce(e, n + 1))::hueste_u;
end;
$$;

-- Daño a una unidad. src = quien lo causa (0 si nadie). Devuelve el daño que sobró (para Arrollar).
create or replace function hueste_i_danar(inout us hueste_u[], inout ev jsonb, src int, t int, p_dmg int, p_causa text, ronda int, mods jsonb, out sobra int)
language plpgsql
as $$
declare
  dmg int := p_dmg;
  antes int;
  j int;
  c text;
  k int;
begin
  sobra := 0;
  if us[t].estado <> 'campo' or dmg <= 0 then return; end if;
  if hueste_i_r(us[t].ras, 'duro') > 0 and p_causa in ('golpe', 'arrollar', 'area', 'aliento') then dmg := greatest(dmg - 1, 0); end if;
  if us[t].lado = 0 and ronda = 1 and us[t].fila = 'V' and (mods ->> 'muro') is not null and p_causa in ('golpe', 'arrollar') then dmg := greatest(dmg - 1, 0); end if;
  if us[t].barrera and p_causa in ('golpe', 'arrollar', 'area', 'aliento', 'bomba') then
    us[t].barrera := false;
    ev := ev || jsonb_build_array(jsonb_build_array('S', us[t].k, 'barrera_rota'));
    return;
  end if;
  if dmg <= 0 then return; end if;
  antes := us[t].vida;
  us[t].vida := us[t].vida - dmg;
  us[t].recibido := us[t].recibido + least(dmg, antes);
  if src > 0 then us[src].hecho := us[src].hecho + least(dmg, antes); end if;
  if p_causa not in ('golpe', 'arrollar') then
    ev := ev || jsonb_build_array(jsonb_build_array('D', us[t].k, dmg, p_causa, greatest(us[t].vida, 0)));
  end if;
  if us[t].vida > 0 then return; end if;
  sobra := -us[t].vida;
  -- Renace
  if hueste_i_r(us[t].ras, 'renace') > 0 and not us[t].renacido then
    us[t].renacido := true;
    us[t].vida := hueste_i_r(us[t].ras, 'renace');
    us[t].veneno := 0;
    ev := ev || jsonb_build_array(jsonb_build_array('N', us[t].k, us[t].vida));
    return;
  end if;
  us[t].vida := 0;
  us[t].estado := 'muerto';
  ev := ev || jsonb_build_array(jsonb_build_array('M', us[t].k, case when src > 0 then us[src].k else 0 end));
  if src > 0 and us[src].lado <> us[t].lado then
    us[src].bajas := us[src].bajas + 1;
    if hueste_i_r(us[src].ras, 'absorber') > 0 and us[src].estado = 'campo' then
      us[src].atq := us[src].atq + 1; us[src].vida := us[src].vida + 1; us[src].vmax := us[src].vmax + 1;
      ev := ev || jsonb_build_array(jsonb_build_array('B', us[src].k, us[src].atq, us[src].vida, us[src].vmax, 'absorbe'));
    end if;
    if hueste_i_r(us[t].ras, 'al_morir_aturde') > 0 and us[src].estado = 'campo' then
      us[src].aturdido := greatest(us[src].aturdido, 1);
      ev := ev || jsonb_build_array(jsonb_build_array('S', us[src].k, 'aturdido'));
    end if;
  end if;
  -- Devora: los aliados con «devora» crecen
  for j in 1 .. coalesce(array_length(us, 1), 0) loop
    if us[j].lado = us[t].lado and us[j].estado = 'campo' and hueste_i_r(us[j].ras, 'devora') > 0 then
      us[j].atq := us[j].atq + 1; us[j].vida := us[j].vida + 1; us[j].vmax := us[j].vmax + 1;
      ev := ev || jsonb_build_array(jsonb_build_array('B', us[j].k, us[j].atq, us[j].vida, us[j].vmax, 'devora'));
    end if;
  end loop;
  -- Al morir deja otras unidades (a la reserva, delante de la cola)
  if us[t].ras ? 'al_morir_crea' then
    c := us[t].ras ->> 'al_morir_crea';
    for k in 1 .. greatest(hueste_i_r(us[t].ras, 'crea_n'), 1) loop
      us := hueste_i_nueva(us, us[t].lado, c, true);
    end loop;
    ev := ev || jsonb_build_array(jsonb_build_array('H', us[t].k, 'deja'));
  end if;
end;
$$;

-- Cura (sin pasar del máximo)
create or replace function hueste_i_curar(inout us hueste_u[], inout ev jsonb, t int, p_n int)
language plpgsql
as $$
declare
  n int := least(p_n, us[t].vmax - us[t].vida);
begin
  if us[t].estado <> 'campo' or n <= 0 then return; end if;
  us[t].vida := us[t].vida + n;
  ev := ev || jsonb_build_array(jsonb_build_array('C', us[t].k, n, us[t].vida));
end;
$$;

-- Lo que hace una unidad al entrar en el campo
create or replace function hueste_i_al_entrar(inout us hueste_u[], inout ev jsonb, i int, ronda int, mods jsonb)
language plpgsql
as $$
declare
  j int;
  t int;
  mejor int;
  n int;
  r jsonb := us[i].ras;
  sob int;
begin
  if hueste_i_r(r, 'al_entrar_dano') > 0 then
    t := hueste_i_objetivo(us, i, 2);
    if t > 0 then
      ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'aliento', us[t].k));
      select x.us, x.ev into us, ev from hueste_i_danar(us, ev, i, t, hueste_i_r(r, 'al_entrar_dano'), 'aliento', ronda, mods) x;
    end if;
  end if;
  if hueste_i_r(r, 'al_entrar_todos') > 0 then
    ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'nube'));
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[j].lado <> us[i].lado and us[j].estado = 'campo' then
        select x.us, x.ev into us, ev from hueste_i_danar(us, ev, i, j, hueste_i_r(r, 'al_entrar_todos'), 'area', ronda, mods) x;
      end if;
    end loop;
  end if;
  if hueste_i_r(r, 'al_entrar_aturdir') > 0 then
    mejor := 0;
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[j].lado <> us[i].lado and us[j].estado = 'campo' and (mejor = 0 or us[j].atq > us[mejor].atq) then mejor := j; end if;
    end loop;
    if mejor > 0 then
      us[mejor].aturdido := greatest(us[mejor].aturdido, hueste_i_r(r, 'al_entrar_aturdir'));
      ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'hechizo', us[mejor].k), jsonb_build_array('S', us[mejor].k, 'aturdido'));
    end if;
  end if;
  if hueste_i_r(r, 'al_entrar_reserva') > 0 then
    mejor := 0;
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[j].lado <> us[i].lado and us[j].estado = 'reserva' and (mejor = 0 or us[j].ent < us[mejor].ent) then mejor := j; end if;
    end loop;
    if mejor > 0 then
      us[mejor].estado := 'fuera';
      ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'roba', us[mejor].k), jsonb_build_array('X', us[mejor].k));
    else
      mejor := 0;
      for j in 1 .. coalesce(array_length(us, 1), 0) loop
        if us[j].lado <> us[i].lado and us[j].estado = 'campo' and (mejor = 0 or us[j].vida < us[mejor].vida) then mejor := j; end if;
      end loop;
      if mejor > 0 then
        ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'puñal', us[mejor].k));
        select x.us, x.ev into us, ev from hueste_i_danar(us, ev, i, mejor, 2, 'area', ronda, mods) x;
      end if;
    end if;
  end if;
  if hueste_i_r(r, 'al_entrar_cura_todos') > 0 then
    ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'purifica'));
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[j].lado = us[i].lado and us[j].estado = 'campo' then
        us[j].veneno := 0;
        select x.us, x.ev into us, ev from hueste_i_curar(us, ev, j, hueste_i_r(r, 'al_entrar_cura_todos')) x;
      end if;
    end loop;
  end if;
  if hueste_i_r(r, 'al_entrar_cura_max') > 0 then
    mejor := 0;
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[j].lado = us[i].lado and us[j].estado = 'campo' and us[j].vida < us[j].vmax
         and (mejor = 0 or us[j].vmax - us[j].vida > us[mejor].vmax - us[mejor].vida) then mejor := j; end if;
    end loop;
    if mejor > 0 then
      ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'cuerno', us[mejor].k));
      select x.us, x.ev into us, ev from hueste_i_curar(us, ev, mejor, 99) x;
    end if;
  end if;
  if hueste_i_r(r, 'al_entrar_vuela') > 0 then
    mejor := 0;
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if j <> i and us[j].lado = us[i].lado and us[j].estado = 'campo' and us[j].fila = 'V' and not us[j].vuela and (mejor = 0 or us[j].atq > us[mejor].atq) then mejor := j; end if;
    end loop;
    if mejor > 0 then
      us[mejor].vuela := true;
      ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'alas', us[mejor].k), jsonb_build_array('S', us[mejor].k, 'vuela'));
    end if;
  end if;
  if r ? 'al_entrar_crea' then
    n := greatest(hueste_i_r(r, 'crea_n'), 1);
    for j in 1 .. n loop
      us := hueste_i_nueva(us, us[i].lado, r ->> 'al_entrar_crea', true);
    end loop;
    ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'taller'));
  end if;
end;
$$;

-- Saca de la reserva a quien quepa (en orden). Devuelve cuántas entraron.
create or replace function hueste_i_llenar(inout us hueste_u[], inout ev jsonb, ronda int, mods jsonb, p_efectos boolean, out entraron int, out nuevos int[])
language plpgsql
as $$
declare
  bando int;
  i int;
  c text;
  sigue boolean;
begin
  entraron := 0;
  nuevos := '{}';
  for bando in 0 .. 1 loop
    loop
      sigue := false;
      i := 0;
      select x.k into i from unnest(us) x where x.lado = bando and x.estado = 'reserva' order by x.ent, x.k limit 1;
      exit when i is null or i = 0;
      c := hueste_i_casilla(us, i);
      exit when c is null;
      us[i].estado := 'campo';
      us[i].fila := substr(c, 1, 1);
      us[i].col := substr(c, 2, 1)::int;
      ev := ev || jsonb_build_array(jsonb_build_array('E', us[i].k, us[i].fila, us[i].col, us[i].uid, us[i].atq, us[i].vida, us[i].vmax, us[i].lado, us[i].nombre));
      nuevos := nuevos || i;
      entraron := entraron + 1;
    end loop;
  end loop;
  if not p_efectos then return; end if;
  -- Los efectos al entrar, de más rápido a más lento, cuando ya están todos colocados
  for i in select x from unnest(nuevos) x order by (us[x]).vel desc, (us[x]).lado, (us[x]).ent loop
    if us[i].estado = 'campo' then
      select x.us, x.ev into us, ev from hueste_i_al_entrar(us, ev, i, ronda, mods) x;
    end if;
  end loop;
end;
$$;

-- El combate entero. p_hueste / p_enemigos: [{"u":id, "atq":+n, "vida":+n}] en orden de entrada.
-- p_mods: los efectos de las reliquias del jugador; p_mods_enemigo: los del grado (vida extra, barrera de élites...).
drop function if exists hueste_i_combate(jsonb, jsonb, jsonb, jsonb);
-- p_campo: la condición del encuentro, si la hay: {"tormenta":1} (lo que vuela recibe 1 de daño cada ronda), {"emboscada":1} (los enemigos
-- tienen +3 de velocidad) o {"santuario":1} (al empezar cada ronda todos se curan 1). En p_hueste cada unidad puede traer "fila" y "col":
-- la formación que eligió el jugador (ya validada en hueste_combatir); las demás entran por orden.
create or replace function hueste_i_combate(p_hueste jsonb, p_enemigos jsonb, p_mods jsonb default '{}'::jsonb, p_mods_enemigo jsonb default '{}'::jsonb, p_campo jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  us hueste_u[] := '{}';
  ev jsonb := '[]'::jsonb;
  e jsonb;
  d hueste_unidades%rowtype;
  lado int;
  lista jsonb;
  i int;
  j int;
  t int;
  t2 int;
  n int;
  ronda int := 0;
  orden int[];
  dmg int;
  sob int;
  vivos0 int;
  vivos1 int;
  ganador int := -1;
  motivo text;
  inicial jsonb;
  primera boolean;
  ent int := 0;
  a int;
  falta int;
  mejor int;
  colocados int[];
  fijos int[] := '{}';
begin
  -- Montar los dos ejércitos
  for lado in 0 .. 1 loop
    lista := case when lado = 0 then p_hueste else p_enemigos end;
    primera := true;
    for e in select value from jsonb_array_elements(coalesce(lista, '[]'::jsonb)) loop
      select * into d from hueste_unidades where id = e ->> 'u';
      if not found then continue; end if;
      ent := ent + 1;
      n := coalesce(array_length(us, 1), 0) + 1;
      us := us || row(n, lado, d.id, d.nombre, d.afinidad,
        d.atq + coalesce((e ->> 'atq')::int, 0), d.vida + coalesce((e ->> 'vida')::int, 0), d.vida + coalesce((e ->> 'vida')::int, 0),
        d.vel, d.fila, -1, 'reserva', d.rasgos, 0, 0, hueste_i_r(d.rasgos, 'barrera') > 0, false, hueste_i_r(d.rasgos, 'vuela') > 0, 0, 0, 0, ent)::hueste_u;
      -- La formación elegida: va directa a su casilla
      if lado = 0 and e ? 'fila' and e ? 'col' then
        us[n].fila := e ->> 'fila'; us[n].col := (e ->> 'col')::int; us[n].estado := 'campo';
        fijos := fijos || n;
      end if;
      if lado = 1 and (p_campo ->> 'emboscada') is not null then us[n].vel := us[n].vel + 3; end if;
      -- Reliquias del jugador
      if lado = 0 then
        us[n].vel := us[n].vel + coalesce((p_mods ->> 'vel')::int, 0);
        if d.afinidad = 'juramento' and (p_mods ->> 'juramento') is not null then
          us[n].atq := us[n].atq + (p_mods ->> 'juramento')::int; us[n].vida := us[n].vida + (p_mods ->> 'juramento')::int; us[n].vmax := us[n].vida;
        end if;
        if (p_mods ->> 'capa') is not null and d.fila = 'R' then us[n].barrera := true; end if;
        if (p_mods ->> 'estandarte') is not null and primera and d.fila = 'V' then
          us[n].ras := us[n].ras || '{"provocar":1}'::jsonb;
          us[n].vida := us[n].vida + (p_mods ->> 'estandarte')::int; us[n].vmax := us[n].vida;
          primera := false;
        end if;
      else
        if (p_mods_enemigo ->> 'vida') is not null and d.rango <> 'jefe' then
          us[n].vida := us[n].vida + (p_mods_enemigo ->> 'vida')::int; us[n].vmax := us[n].vida;
        end if;
        if (p_mods_enemigo ->> 'jefe_vida') is not null and d.rango = 'jefe' then
          us[n].vida := round(us[n].vida * (1 + (p_mods_enemigo ->> 'jefe_vida')::numeric)); us[n].vmax := us[n].vida;
        end if;
        if (p_mods_enemigo ->> 'elite_barrera') is not null and d.rango = 'elite' then us[n].barrera := true; end if;
      end if;
    end loop;
  end loop;
  if (p_mods ->> 'sin_veneno') is not null then
    for i in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[i].lado = 0 then us[i].ras := us[i].ras || '{"inmune_veneno":1}'::jsonb; end if;
    end loop;
  end if;

  -- Despliegue
  select x.us, x.nuevos into us, colocados from hueste_i_llenar(us, '[]'::jsonb, 1, p_mods, false) x;
  colocados := fijos || colocados;
  ev := '[]'::jsonb;
  inicial := (select coalesce(jsonb_agg(jsonb_build_object('k', x.k, 'lado', x.lado, 'u', x.uid, 'nombre', x.nombre, 'atq', x.atq, 'vida', x.vida, 'vmax', x.vmax,
    'fila', x.fila, 'col', x.col, 'estado', x.estado, 'barrera', x.barrera, 'vuela', x.vuela) order by x.k), '[]'::jsonb) from unnest(us) x);
  -- Los efectos al entrar del despliegue, ya con la foto inicial tomada
  for i in select c from unnest(colocados) c order by (us[c]).vel desc, (us[c]).lado, (us[c]).ent loop
    if us[i].estado = 'campo' then
      select x.us, x.ev into us, ev from hueste_i_al_entrar(us, ev, i, 1, case when us[i].lado = 0 then p_mods else p_mods_enemigo end) x;
    end if;
  end loop;

  -- Bomba alquímica
  if (p_mods ->> 'bomba') is not null then
    mejor := 0;
    for j in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[j].lado = 1 and us[j].estado = 'campo' and (mejor = 0 or us[j].vida > us[mejor].vida) then mejor := j; end if;
    end loop;
    if mejor > 0 then
      ev := ev || jsonb_build_array(jsonb_build_array('H', 0, 'bomba', us[mejor].k));
      select x.us, x.ev into us, ev from hueste_i_danar(us, ev, 0, mejor, (p_mods ->> 'bomba')::int, 'bomba', 1, p_mods) x;
    end if;
  end if;

  loop
    ronda := ronda + 1;
    ev := ev || jsonb_build_array(jsonb_build_array('R', ronda));
    -- Agotamiento
    if ronda >= 13 then
      for i in 1 .. coalesce(array_length(us, 1), 0) loop
        if us[i].estado = 'campo' then
          select x.us, x.ev into us, ev from hueste_i_danar(us, ev, 0, i, ronda - 12, 'agotamiento', ronda, p_mods) x;
        end if;
      end loop;
    end if;
    -- Condición del campo
    if (p_campo ->> 'tormenta') is not null then
      for i in 1 .. coalesce(array_length(us, 1), 0) loop
        if us[i].estado = 'campo' and us[i].vuela then
          select x.us, x.ev into us, ev from hueste_i_danar(us, ev, 0, i, 1, 'tormenta', ronda, p_mods) x;
        end if;
      end loop;
    elsif (p_campo ->> 'santuario') is not null and ronda > 1 then
      for i in 1 .. coalesce(array_length(us, 1), 0) loop
        if us[i].estado = 'campo' then select x.us, x.ev into us, ev from hueste_i_curar(us, ev, i, 1) x; end if;
      end loop;
    end if;
    -- Veneno
    for i in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[i].estado = 'campo' and us[i].veneno > 0 then
        us[i].veneno := us[i].veneno - 1;
        select x.us, x.ev into us, ev from hueste_i_danar(us, ev, 0, i, 1, 'veneno', ronda, p_mods) x;
      end if;
    end loop;
    -- Habilidades de los jefes
    for i in 1 .. coalesce(array_length(us, 1), 0) loop
      if us[i].estado <> 'campo' or not (us[i].ras ? 'jefe') then continue; end if;
      if us[i].ras ->> 'jefe' = 'madre' then
        us := hueste_i_nueva(us, us[i].lado, 'gusano', false);
        ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'pare'));
      elsif us[i].ras ->> 'jefe' = 'kraken' and ronda % 3 = 0 then
        ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'marea'));
        for j in 1 .. coalesce(array_length(us, 1), 0) loop
          if us[j].lado <> us[i].lado and us[j].estado = 'campo' then
            select x.us, x.ev into us, ev from hueste_i_danar(us, ev, i, j, 2, 'area', ronda, p_mods) x;
          end if;
        end loop;
      elsif us[i].ras ->> 'jefe' = 'podredumbre' and ronda % 3 = 0 then
        ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'podredumbre'));
        for j in 1 .. coalesce(array_length(us, 1), 0) loop
          if us[j].lado <> us[i].lado and us[j].estado = 'campo' then
            select x.us, x.ev into us, ev from hueste_i_danar(us, ev, i, j, 2, 'area', ronda, p_mods) x;
            if us[j].estado = 'campo' and hueste_i_r(us[j].ras, 'inmune_veneno') = 0 then us[j].veneno := greatest(us[j].veneno, 2); end if;
          end if;
        end loop;
      end if;
    end loop;
    -- Refuerzos
    select x.us, x.ev into us, ev from hueste_i_llenar(us, ev, ronda, p_mods, true) x;

    -- Turnos
    select array_agg(x.k order by x.vel desc, x.lado, x.ent) into orden from unnest(us) x where x.estado = 'campo';
    foreach i in array coalesce(orden, '{}') loop
      if us[i].estado <> 'campo' then continue; end if;
      -- ¿alguien vivo en cada bando?
      select count(*) filter (where x.lado = 0), count(*) filter (where x.lado = 1) into vivos0, vivos1 from unnest(us) x where x.estado in ('campo', 'reserva');
      exit when vivos0 = 0 or vivos1 = 0;
      if us[i].aturdido > 0 then
        us[i].aturdido := us[i].aturdido - 1;
        ev := ev || jsonb_build_array(jsonb_build_array('S', us[i].k, 'pierde_turno'));
        continue;
      end if;
      if hueste_i_r(us[i].ras, 'regen') > 0 and us[i].vida < us[i].vmax then
        select x.us, x.ev into us, ev from hueste_i_curar(us, ev, i, hueste_i_r(us[i].ras, 'regen')) x;
      end if;
      -- Sanador: cura si alguien lo necesita
      if hueste_i_r(us[i].ras, 'sanador') > 0 then
        mejor := 0;
        for j in 1 .. coalesce(array_length(us, 1), 0) loop
          if us[j].lado = us[i].lado and us[j].estado = 'campo' and us[j].vmax - us[j].vida >= hueste_i_r(us[i].ras, 'sanador')
             and (mejor = 0 or us[j].vmax - us[j].vida > us[mejor].vmax - us[mejor].vida) then mejor := j; end if;
        end loop;
        if mejor > 0 then
          ev := ev || jsonb_build_array(jsonb_build_array('H', us[i].k, 'cura', us[mejor].k));
          select x.us, x.ev into us, ev from hueste_i_curar(us, ev, mejor, hueste_i_r(us[i].ras, 'sanador')) x;
          continue;
        end if;
      end if;
      t := hueste_i_objetivo(us, i, ronda);
      if t = 0 then continue; end if;
      a := hueste_i_atq(us, i, t, ronda, case when us[i].lado = 0 then p_mods else p_mods_enemigo end);
      ev := ev || jsonb_build_array(jsonb_build_array('A', us[i].k, us[t].k, a,
        case when us[t].barrera then 'barrera' when hueste_i_r(us[t].ras, 'duro') > 0 then 'duro' else '' end));
      select x.us, x.ev, x.sobra into us, ev, sob from hueste_i_danar(us, ev, i, t, a, 'golpe', ronda, p_mods) x;
      ev := ev || jsonb_build_array(jsonb_build_array('V', us[t].k, us[t].vida));
      -- Lo que pasa al golpear
      if us[t].estado = 'campo' then
        if hueste_i_r(us[i].ras, 'veneno') > 0 and hueste_i_r(us[t].ras, 'inmune_veneno') = 0 then
          us[t].veneno := greatest(us[t].veneno, hueste_i_r(us[i].ras, 'veneno'));
          ev := ev || jsonb_build_array(jsonb_build_array('S', us[t].k, 'veneno'));
        end if;
        if hueste_i_r(us[t].ras, 'petrifica') > 0 and us[i].fila = 'V' and not us[i].vuela and us[i].estado = 'campo' then
          us[i].aturdido := greatest(us[i].aturdido, 1);
          ev := ev || jsonb_build_array(jsonb_build_array('H', us[t].k, 'mirada', us[i].k), jsonb_build_array('S', us[i].k, 'aturdido'));
        end if;
      end if;
      if hueste_i_r(us[t].ras, 'espinas') > 0 and us[i].fila = 'V' and not us[i].vuela and us[i].estado = 'campo' then
        select x.us, x.ev into us, ev from hueste_i_danar(us, ev, t, i, hueste_i_r(us[t].ras, 'espinas'), 'espinas', ronda, p_mods) x;
      end if;
      if hueste_i_r(us[i].ras, 'vampiro') > 0 and us[i].estado = 'campo' then
        select x.us, x.ev into us, ev from hueste_i_curar(us, ev, i, hueste_i_r(us[i].ras, 'vampiro')) x;
      end if;
      -- Arrollar: lo que sobra pasa al siguiente
      if sob > 0 and hueste_i_r(us[i].ras, 'arrollar') > 0 and us[i].estado = 'campo' then
        t2 := hueste_i_objetivo(us, i, ronda);
        if t2 > 0 then
          ev := ev || jsonb_build_array(jsonb_build_array('A', us[i].k, us[t2].k, sob, 'arrollar'));
          select x.us, x.ev into us, ev from hueste_i_danar(us, ev, i, t2, sob, 'arrollar', ronda, p_mods) x;
          ev := ev || jsonb_build_array(jsonb_build_array('V', us[t2].k, us[t2].vida));
        end if;
      end if;
      -- Doble: un segundo golpe a otro
      if hueste_i_r(us[i].ras, 'doble') > 0 and us[i].estado = 'campo' then
        t2 := hueste_i_objetivo(us, i, ronda, t);
        if t2 > 0 then
          a := hueste_i_atq(us, i, t2, ronda, case when us[i].lado = 0 then p_mods else p_mods_enemigo end);
          ev := ev || jsonb_build_array(jsonb_build_array('A', us[i].k, us[t2].k, a, 'doble'));
          select x.us, x.ev into us, ev from hueste_i_danar(us, ev, i, t2, a, 'golpe', ronda, p_mods) x;
          ev := ev || jsonb_build_array(jsonb_build_array('V', us[t2].k, us[t2].vida));
        end if;
      end if;
    end loop;

    select count(*) filter (where x.lado = 0), count(*) filter (where x.lado = 1) into vivos0, vivos1 from unnest(us) x where x.estado in ('campo', 'reserva');
    if vivos1 = 0 and vivos0 > 0 then ganador := 0; motivo := case when ronda <= 3 then 'aplastante' else 'linea_rota' end; exit; end if;
    if vivos0 = 0 then ganador := 1; motivo := case when vivos1 = 0 then 'mutua' when ronda >= 13 then 'agotamiento' else 'sin_unidades' end; exit; end if;
    if ronda >= 30 then ganador := 1; motivo := 'tiempo'; exit; end if;
  end loop;

  return jsonb_build_object(
    'gana', ganador = 0,
    'rondas', ronda,
    'motivo', motivo,
    'unidades', inicial,
    'todas', (select jsonb_agg(jsonb_build_object('k', x.k, 'lado', x.lado, 'u', x.uid, 'nombre', x.nombre, 'estado', x.estado, 'hecho', x.hecho,
                'recibido', x.recibido, 'bajas', x.bajas, 'vida', x.vida, 'vmax', x.vmax) order by x.k) from unnest(us) x),
    'eventos', ev,
    'resumen', jsonb_build_object(
      'hecho', (select coalesce(sum(x.hecho), 0) from unnest(us) x where x.lado = 0),
      'recibido', (select coalesce(sum(x.recibido), 0) from unnest(us) x where x.lado = 0),
      'bajas_propias', (select count(*) from unnest(us) x where x.lado = 0 and x.estado = 'muerto'),
      'bajas_enemigas', (select count(*) from unnest(us) x where x.lado = 1 and x.estado in ('muerto', 'fuera')),
      'supervivientes', (select count(*) from unnest(us) x where x.lado = 0 and x.estado in ('campo', 'reserva')),
      'tesoro', exists (select 1 from unnest(us) x where x.lado = 0 and x.estado in ('campo', 'reserva') and hueste_i_r(x.ras, 'tesoro') > 0)
    )
  );
end;
$$;

/* ================================================================== 6) EXPEDICIONES */
-- Los efectos sumados de las reliquias que se llevan
create or replace function hueste_i_mods(p_reliquias text[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(k, s), '{}'::jsonb) from (
    select e.key k, sum((e.value)::text::numeric) s
    from hueste_reliquias r, jsonb_each(r.efecto) e
    where r.id = any(coalesce(p_reliquias, '{}'))
    group by e.key
  ) x
$$;

create or replace function hueste_i_mods_enemigo(p_grado int)
returns jsonb
language sql
immutable
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'vida', case when p_grado >= 3 then 1 end,
    'jefe_vida', case when p_grado >= 4 then 0.3 end,
    'elite_barrera', case when p_grado >= 5 then 1 end))
$$;

-- Un encuentro enemigo: unidades de la zona hasta gastar el presupuesto. tipo: combate, elite, jefe.
create or replace function hueste_i_encuentro(p_zona text, p_paso int, p_grado int, p_tipo text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  presupuesto numeric;
  gastado numeric := 0;
  lista jsonb := '[]'::jsonb;
  u hueste_unidades%rowtype;
  jefe text;
  n int := 0;
  intentos int := 0;
begin
  presupuesto := 8 + p_paso * 4.6 + p_paso * p_paso * 0.32 + (p_grado - 1) * 5;
  if p_tipo = 'elite' then presupuesto := presupuesto * 1.25; end if;
  if p_tipo = 'jefe' then
    select z.jefe into jefe from hueste_zonas z where z.id = p_zona;
    lista := jsonb_build_array(jsonb_build_object('u', jefe));
    presupuesto := 8 + (p_grado - 1) * 5;
  elsif p_tipo = 'elite' then
    select * into u from hueste_unidades where zona = p_zona and rango = 'elite' order by hueste_i_azar(1000), id limit 1;
    lista := jsonb_build_array(jsonb_build_object('u', u.id));
    gastado := u.coste;
    n := 1;
  end if;
  loop
    intentos := intentos + 1;
    exit when intentos > 40 or n >= 12;
    select * into u from hueste_unidades where zona = p_zona and rango = 'normal' and coste <= presupuesto - gastado + 1.5
    order by hueste_i_azar(1000), id limit 1;
    exit when not found;
    lista := lista || jsonb_build_array(jsonb_build_object('u', u.id));
    gastado := gastado + u.coste;
    n := n + 1;
    exit when gastado >= presupuesto;
  end loop;
  return lista;
end;
$$;

-- La ruta: 9 pasos con 2 o 3 caminos y el jefe en el 10. El paso 5 siempre tiene una élite y el 9 una hoguera.
create or replace function hueste_i_ruta(p_zona text, p_grado int)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  ruta jsonb := '[]'::jsonb;
  paso int;
  opciones jsonb;
  k int;
  n int;
  tipo text;
  hay_hoguera boolean;
begin
  for paso in 1 .. 9 loop
    opciones := '[]'::jsonb;
    n := case when paso = 1 then 2 else 2 + hueste_i_azar(2) end;
    hay_hoguera := false;
    for k in 1 .. n loop
      tipo := case
        when paso = 1 then 'combate'
        when paso = 5 and k = 1 then 'elite'
        when paso = 9 and k = n then 'hoguera'
        when paso in (3, 7) and k = n and not hay_hoguera then 'hoguera'
        else (array['combate', 'combate', 'misterio', 'elite', 'hoguera', 'combate'])[1 + hueste_i_azar(case when paso < 3 then 3 else 6 end)] end;
      if tipo = 'hoguera' then
        if hay_hoguera then tipo := 'combate'; end if;
        hay_hoguera := true;
      end if;
      opciones := opciones || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('tipo', tipo,
        'enemigos', case when tipo in ('hoguera', 'misterio') then '[]'::jsonb else hueste_i_encuentro(p_zona, paso, p_grado, tipo) end,
        -- desde el paso 3, uno de cada cuatro encuentros tiene una condición
        'condicion', case when tipo in ('combate', 'elite') and paso >= 3 and hueste_i_azar(4) = 0 then (array['tormenta', 'emboscada', 'santuario'])[1 + hueste_i_azar(3)] end,
        'suceso', case when tipo = 'misterio' then (array['buhonero', 'tallador', 'santuario', 'restos'])[1 + hueste_i_azar(4)] end)));
    end loop;
    ruta := ruta || jsonb_build_array(opciones);
  end loop;
  ruta := ruta || jsonb_build_array(jsonb_build_array(jsonb_build_object('tipo', 'jefe', 'enemigos', hueste_i_encuentro(p_zona, 10, p_grado, 'jefe'))));
  return ruta;
end;
$$;

-- Lanza los dados equipados (o solo uno, si p_indice no es null). Moneda de la suerte: la cara más baja se relanza sola una vez.
drop function if exists hueste_i_lanzar(hueste_expediciones, int);
create or replace function hueste_i_lanzar(x hueste_expediciones, p_indices int[] default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  caras jsonb := coalesce(x.tirada -> 'caras', '[]'::jsonb);
  i int;
  d hueste_dados%rowtype;
  c int;
  moneda boolean := 'moneda-de-la-suerte' = any(x.reliquias);
  suerte jsonb := coalesce(x.tirada -> 'suerte', '[]'::jsonb);
begin
  for i in 1 .. array_length(x.dados, 1) loop
    if p_indices is not null and not (i = any(p_indices)) then continue; end if;
    select * into d from hueste_dados where id = x.dados[i];
    c := hueste_i_azar(d.caras);
    if moneda and c = 0 then
      suerte := suerte || to_jsonb(i);
      c := hueste_i_azar(d.caras);
    end if;
    if jsonb_array_length(caras) >= i then caras := jsonb_set(caras, array[(i - 1)::text], to_jsonb(c));
    else caras := caras || to_jsonb(c); end if;
  end loop;
  return jsonb_build_object('caras', caras, 'relanzar', coalesce((x.tirada ->> 'relanzar')::int, 2 + coalesce((hueste_i_mods(x.reliquias) ->> 'relanzar')::int, 0)), 'suerte', suerte);
end;
$$;

-- El ejército que sale de una tirada, con las tallas: [{"u", "atq", "vida", "dado", "cara"}]. Hasta 12 (8 en el campo y 4 en la reserva).
create or replace function hueste_i_ejercito(p_dados text[], p_caras jsonb, p_tallas jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  lista jsonb := '[]'::jsonb;
  i int;
  d hueste_dados%rowtype;
  cara int;
  fuente int;
  t jsonb;
  r jsonb;
  k int;
begin
  for i in 1 .. coalesce(array_length(p_dados, 1), 0) loop
    select * into d from hueste_dados where id = p_dados[i];
    cara := (p_caras ->> (i - 1))::int;
    t := coalesce(p_tallas -> d.id -> cara::text, '{}'::jsonb);
    fuente := coalesce((t ->> 'copia')::int, cara);
    for r in select value from jsonb_array_elements(d.resultados -> fuente) loop
      for k in 1 .. (r ->> 'n')::int loop
        exit when jsonb_array_length(lista) >= 12;
        lista := lista || jsonb_build_array(jsonb_build_object('u', r ->> 'u', 'atq', coalesce((t ->> 'atq')::int, 0), 'vida', coalesce((t ->> 'vida')::int, 0), 'dado', i - 1, 'cara', cara));
      end loop;
    end loop;
  end loop;
  return lista;
end;
$$;

-- Opciones del botín (o de la hoguera). Cada opción: {tipo, ...}. Las tallas piden elegir dado y cara después.
create or replace function hueste_i_opciones(x hueste_expediciones, p_tipo text, p_tesoro boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  ops jsonb := '[]'::jsonb;
  n int;
  rel text;
  pool text[];
  k int;
begin
  if p_tipo = 'hoguera' then
    if x.banderas < x.max_banderas then ops := ops || '[{"tipo":"estandarte"}]'::jsonb; end if;
    ops := ops || '[{"tipo":"escudo"}]'::jsonb || '[{"tipo":"copia"}]'::jsonb;
    if x.banderas >= x.max_banderas then ops := ops || '[{"tipo":"filo"}]'::jsonb; end if;
    return ops;
  end if;
  n := 3 + coalesce((hueste_i_mods(x.reliquias) ->> 'botin')::int, 0) + case when p_tesoro then 1 else 0 end;
  -- Reliquias que todavía no se llevan
  select array_agg(id order by hueste_i_azar(1000)) into pool from hueste_reliquias where not (id = any(x.reliquias));
  pool := coalesce(pool, '{}');
  if p_tipo in ('elite', 'jefe') then
    for k in 1 .. least(2, coalesce(array_length(pool, 1), 0)) loop
      ops := ops || jsonb_build_array(jsonb_build_object('tipo', 'reliquia', 'id', pool[k]));
    end loop;
    pool := pool[3:];
  elsif coalesce(array_length(pool, 1), 0) > 0 and hueste_i_azar(3) = 0 then
    ops := ops || jsonb_build_array(jsonb_build_object('tipo', 'reliquia', 'id', pool[1]));
    pool := pool[2:];
  end if;
  while jsonb_array_length(ops) < n loop
    k := hueste_i_azar(case when x.banderas < x.max_banderas then 4 else 3 end);
    if k = 3 and not exists (select 1 from jsonb_array_elements(ops) o where o.value ->> 'tipo' = 'estandarte') then
      ops := ops || '[{"tipo":"estandarte"}]'::jsonb;
    elsif k = 0 and not exists (select 1 from jsonb_array_elements(ops) o where o.value ->> 'tipo' = 'copia') then
      ops := ops || '[{"tipo":"copia"}]'::jsonb;
    elsif k = 1 and not exists (select 1 from jsonb_array_elements(ops) o where o.value ->> 'tipo' = 'filo') then
      ops := ops || '[{"tipo":"filo"}]'::jsonb;
    elsif not exists (select 1 from jsonb_array_elements(ops) o where o.value ->> 'tipo' = 'escudo') then
      ops := ops || '[{"tipo":"escudo"}]'::jsonb;
    elsif coalesce(array_length(pool, 1), 0) > 0 then
      ops := ops || jsonb_build_array(jsonb_build_object('tipo', 'reliquia', 'id', pool[1]));
      pool := pool[2:];
    else
      exit;
    end if;
  end loop;
  return ops;
end;
$$;

-- Lo que ve el jugador de una expedición (todo menos nada: aquí no hay nada oculto, la ruta y los enemigos se ven a propósito)
create or replace function hueste_i_json(x hueste_expediciones)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('id', x.id, 'zona', x.zona, 'grado', x.grado, 'estado', x.estado, 'paso', x.paso, 'nodo', x.nodo,
    'banderas', x.banderas, 'max_banderas', x.max_banderas, 'dados', to_jsonb(x.dados), 'tallas', x.tallas, 'reliquias', to_jsonb(x.reliquias),
    'ruta', x.ruta, 'actual', x.actual, 'tirada', x.tirada, 'opciones', x.opciones, 'ultimo', x.ultimo, 'historial', x.historial,
    'premio', x.premio, 'creada', x.creada)
$$;

create or replace function hueste_i_progreso(p_uid uuid)
returns hueste_progreso
language plpgsql
security definer
set search_path = public
as $$
declare
  p hueste_progreso%rowtype;
begin
  insert into hueste_progreso (user_id) values (p_uid) on conflict do nothing;
  select * into p from hueste_progreso where user_id = p_uid;
  return p;
end;
$$;

-- Las copias que se pueden entregar a la fragua: libres, ni legendarias ni limitadas, con su afinidad y lo que valen
create or replace function hueste_i_puntos(p_rareza text)
returns int
language sql
immutable
as $$ select case p_rareza when 'comun' then 1 when 'infrecuente' then 2 when 'rara' then 4 else 0 end $$;

create or replace function hueste_i_cartas_libres(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ejemplar', e.id, 'carta', e.carta_id, 'numero', e.numero, 'rareza', c.rareza,
    'afinidad', coalesce(d.data -> 'afinidad', '[]'::jsonb), 'puntos', hueste_i_puntos(c.rareza)) order by e.carta_id, e.numero), '[]'::jsonb)
  from cartas_ejemplares e
  join cartas_catalogo c on c.id = e.carta_id
  left join cartas_definiciones d on d.id = e.carta_id
  where e.propietario = p_uid and e.estado = 'poseida' and c.rareza in ('comun', 'infrecuente', 'rara')
$$;

/* ================================================================== 7) FUNCIONES PÚBLICAS */
-- Todo lo que necesita la pantalla: catálogo, colección, progreso, cartas que se pueden entregar y la expedición en curso
create or replace function hueste_estado()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  p hueste_progreso%rowtype;
  x hueste_expediciones%rowtype;
begin
  perform hueste_i_acceso();
  p := hueste_i_progreso(uid);
  -- Los dados de serie se tienen siempre
  insert into hueste_coleccion (user_id, dado) select uid, id from hueste_dados where (receta ->> 'puntos')::int = 0 on conflict do nothing;
  -- Una expedición olvidada más de 14 días se da por abandonada
  update hueste_expediciones set estado = 'abandonada', terminada = now(), actualizada = now()
  where user_id = uid and estado in ('ruta', 'despliegue', 'botin', 'hoguera', 'evento') and actualizada < now() - interval '14 days';
  select * into x from hueste_expediciones where user_id = uid and estado in ('ruta', 'despliegue', 'botin', 'hoguera', 'evento');
  return jsonb_build_object(
    'catalogo', jsonb_build_object(
      'unidades', (select jsonb_object_agg(u.id, jsonb_build_object('nombre', u.nombre, 'afinidad', u.afinidad, 'atq', u.atq, 'vida', u.vida, 'fila', u.fila, 'vel', u.vel,
                     'rasgos', u.rasgos, 'zona', u.zona, 'rango', u.rango, 'texto', u.texto)) from hueste_unidades u),
      'dados', (select jsonb_agg(jsonb_build_object('id', d.id, 'nombre', d.nombre, 'afinidad', d.afinidad, 'caras', d.caras, 'material', d.material, 'identidad', d.identidad,
                     'resultados', d.resultados, 'receta', d.receta, 'requiere', d.requiere) order by d.orden) from hueste_dados d),
      'reliquias', (select jsonb_agg(jsonb_build_object('id', r.id, 'nombre', r.nombre, 'texto', r.texto) order by r.orden) from hueste_reliquias r),
      'zonas', (select jsonb_agg(jsonb_build_object('id', z.id, 'nombre', z.nombre, 'lugar', z.lugar, 'texto', z.texto, 'jefe', z.jefe, 'requiere', z.requiere) order by z.orden) from hueste_zonas z)
    ),
    'coleccion', (select coalesce(jsonb_agg(jsonb_build_object('dado', c.dado, 'fabricado', c.fabricado, 'victorias', c.victorias)), '[]'::jsonb) from hueste_coleccion c where c.user_id = uid),
    'progreso', jsonb_build_object('zonas', p.zonas, 'bestiario', p.bestiario, 'expediciones', p.expediciones, 'victorias', p.victorias, 'mejor_paso', p.mejor_paso),
    'cartas', hueste_i_cartas_libres(uid),
    'expedicion', case when x.id is null then null else hueste_i_json(x) end,
    'recompensas', coalesce((select activo from cartas_juegos where juego = 'hueste'), false),
    'publico', (cartas_ajuste('hueste_publico', 'false'))::text::boolean
  );
end;
$$;

-- Fabricar un dado entregando copias de cartas de su afinidad. Atómico: o se consumen las copias y se desbloquea el dado, o no pasa nada.
create or replace function hueste_fabricar(p_dado text, p_ejemplares uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  d hueste_dados%rowtype;
  p hueste_progreso%rowtype;
  problema text;
  total int;
  minimo int;
  n int := coalesce(array_length(p_ejemplares, 1), 0);
  e uuid;
  invalidas int;
  hoy int;
begin
  perform hueste_i_acceso();
  perform cartas_i_candado_jugador(uid);
  select * into d from hueste_dados where id = p_dado;
  if not found then perform hueste_i_error('Ese dado no existe.', 'no_encontrado'); end if;
  if (d.receta ->> 'puntos')::int = 0 then perform hueste_i_error('Ese dado se tiene de serie.', 'de_serie'); end if;
  if exists (select 1 from hueste_coleccion where user_id = uid and dado = p_dado) then perform hueste_i_error('Ya tienes ese dado.', 'ya_lo_tienes'); end if;
  if d.requiere is not null then
    p := hueste_i_progreso(uid);
    if coalesce((p.zonas -> d.requiere ->> 'victorias')::int, 0) < 1 then
      perform hueste_i_error('Antes hay que vencer al jefe de ' || (select nombre from hueste_zonas where id = d.requiere) || '.', 'bloqueado');
    end if;
  end if;
  select count(*) into hoy from hueste_fabricaciones where user_id = uid and creado >= date_trunc('day', now());
  if hoy >= 3 then perform hueste_i_error('Hoy ya fabricaste 3 dados. Vuelve mañana.', 'tope_dia'); end if;
  problema := cartas_i_error_copias(uid, p_ejemplares, 20);
  if problema is not null then perform hueste_i_error('Lo que entregas: ' || problema || '.', 'copias'); end if;
  -- Cada copia: ni legendaria ni limitada, y de una afinidad de la receta
  select count(*) into invalidas
  from cartas_ejemplares x join cartas_catalogo c on c.id = x.carta_id left join cartas_definiciones df on df.id = x.carta_id
  where x.id = any(p_ejemplares) and (c.rareza not in ('comun', 'infrecuente', 'rara')
    or not exists (select 1 from jsonb_array_elements_text(coalesce(df.data -> 'afinidad', '[]'::jsonb)) a where a in (select jsonb_array_elements_text(d.receta -> 'afinidades'))));
  if invalidas > 0 then perform hueste_i_error('Hay cartas que no sirven para este dado (otra afinidad, o legendarias y limitadas, que no se funden).', 'carta_invalida'); end if;
  select sum(hueste_i_puntos(c.rareza)), min(hueste_i_puntos(c.rareza)) into total, minimo
  from cartas_ejemplares x join cartas_catalogo c on c.id = x.carta_id where x.id = any(p_ejemplares);
  if total < (d.receta ->> 'puntos')::int then
    perform hueste_i_error('Faltan ' || ((d.receta ->> 'puntos')::int - total) || ' puntos.', 'faltan_puntos');
  end if;
  if total - minimo >= (d.receta ->> 'puntos')::int then
    perform hueste_i_error('Sobran cartas: con una menos ya llegas. Quita alguna para no gastarla.', 'sobran');
  end if;
  foreach e in array p_ejemplares loop
    perform cartas_i_retirar(e, 'reserva', 'hueste: ' || d.nombre, 'hueste:' || d.id);
  end loop;
  insert into hueste_coleccion (user_id, dado) values (uid, d.id);
  insert into hueste_fabricaciones (user_id, dado, puntos, entrega) values (uid, d.id, total, cartas_i_info_apuesta(p_ejemplares));
  return jsonb_build_object('dado', d.id, 'nombre', d.nombre, 'puntos', total, 'cartas', n);
end;
$$;

-- Empezar una expedición. p_cliente: un identificador nuevo por intento (repetirlo devuelve la misma).
create or replace function hueste_empezar(p_cliente uuid, p_zona text, p_grado int, p_dados text[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  x hueste_expediciones%rowtype;
  z hueste_zonas%rowtype;
  p hueste_progreso%rowtype;
  maxg int;
  d text;
begin
  perform hueste_i_acceso();
  perform pg_advisory_xact_lock(hashtextextended('hueste_u_' || uid::text, 0));
  select * into x from hueste_expediciones where user_id = uid and cliente = p_cliente;
  if found then return hueste_i_json(x); end if;
  if exists (select 1 from hueste_expediciones where user_id = uid and estado in ('ruta', 'despliegue', 'botin', 'hoguera', 'evento')) then
    perform hueste_i_error('Ya tienes una expedición en marcha.', 'en_curso');
  end if;
  select * into z from hueste_zonas where id = p_zona;
  if not found then perform hueste_i_error('Esa expedición no existe.', 'no_encontrado'); end if;
  p := hueste_i_progreso(uid);
  if z.requiere is not null and coalesce((p.zonas -> z.requiere ->> 'victorias')::int, 0) < 1 then
    perform hueste_i_error('Antes hay que vencer en ' || (select nombre from hueste_zonas where id = z.requiere) || '.', 'bloqueado');
  end if;
  maxg := greatest(coalesce((p.zonas -> p_zona ->> 'grado')::int, 1), 1);
  if p_grado is null or p_grado < 1 or p_grado > least(maxg, 5) then perform hueste_i_error('Ese grado todavía no está abierto.', 'grado'); end if;
  if coalesce(array_length(p_dados, 1), 0) < 1 or array_length(p_dados, 1) > 4 then perform hueste_i_error('Lleva de 1 a 4 dados.', 'dados'); end if;
  if (select count(distinct v) from unnest(p_dados) v) <> array_length(p_dados, 1) then perform hueste_i_error('Cada dado solo se lleva una vez.', 'dados'); end if;
  foreach d in array p_dados loop
    if not exists (select 1 from hueste_coleccion where user_id = uid and dado = d) then perform hueste_i_error('No tienes ese dado.', 'dados'); end if;
  end loop;
  insert into hueste_expediciones (user_id, cliente, zona, grado, estado, banderas, max_banderas, dados, ruta)
  values (uid, p_cliente, p_zona, p_grado, 'ruta', case when p_grado >= 4 then 2 else 3 end, case when p_grado >= 4 then 2 else 3 end, p_dados, hueste_i_ruta(p_zona, p_grado))
  returning * into x;
  update hueste_progreso set expediciones = expediciones + 1, actualizado = now() where user_id = uid;
  return hueste_i_json(x);
end;
$$;

-- Carga la expedición del jugador y comprueba el paso. Si la petición es vieja (ya se aplicó), lo dice.
create or replace function hueste_i_cargar(p_exp uuid, p_paso int, p_estados text[])
returns hueste_expediciones
language plpgsql
security definer
set search_path = public
as $$
declare
  x hueste_expediciones%rowtype;
begin
  perform hueste_i_acceso();
  perform pg_advisory_xact_lock(hashtextextended('hueste_u_' || auth.uid()::text, 0));
  select * into x from hueste_expediciones where id = p_exp and user_id = auth.uid() for update;
  if not found then perform hueste_i_error('Esa expedición no existe.', 'no_encontrado'); end if;
  if p_paso <> x.paso then perform hueste_i_error('La expedición ya avanzó. Se vuelve a cargar.', 'paso_viejo'); end if;
  if not (x.estado = any(p_estados)) then perform hueste_i_error('Ahora no se puede hacer eso.', 'estado'); end if;
  return x;
end;
$$;

/* Sucesos de la ruta (camino «Misterio»). Cada uno ofrece opciones; «seguir» siempre está (p_opcion null).
   buhonero: comprar una reliquia por un estandarte, o vender la reliquia más antigua por un estandarte.
   tallador: una copia de cara gratis.
   santuario: ofrecer un estandarte y todas las caras de un dado dan +1 de vida.
   restos: rebuscar entre los restos de una batalla. Mitad de las veces sale una reliquia; la otra, una emboscada (combate de élite). */
create or replace function hueste_i_suceso(x hueste_expediciones, p_suceso text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  ops jsonb := '[]'::jsonb;
  rel text;
begin
  if p_suceso = 'buhonero' then
    select id into rel from hueste_reliquias where not (id = any(x.reliquias)) order by hueste_i_azar(1000) limit 1;
    if rel is not null and x.banderas > 1 then ops := ops || jsonb_build_array(jsonb_build_object('tipo', 'comprar', 'id', rel)); end if;
    if coalesce(array_length(x.reliquias, 1), 0) > 0 and x.banderas < x.max_banderas then ops := ops || jsonb_build_array(jsonb_build_object('tipo', 'vender', 'id', x.reliquias[1])); end if;
  elsif p_suceso = 'tallador' then
    ops := ops || '[{"tipo":"copia"}]'::jsonb;
  elsif p_suceso = 'santuario' then
    if x.banderas > 1 then ops := ops || '[{"tipo":"ofrenda"}]'::jsonb; end if;
  elsif p_suceso = 'restos' then
    ops := ops || '[{"tipo":"rebuscar"}]'::jsonb;
  end if;
  return ops;
end;
$$;

create or replace function hueste_i_suceso_elegir(x hueste_expediciones, o jsonb, p_objetivo jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d hueste_dados%rowtype;
  i int;
  cara int;
  t jsonb;
  rel text;
  nota text;
begin
  if o ->> 'tipo' = 'comprar' then
    x.banderas := x.banderas - 1;
    x.reliquias := x.reliquias || (o ->> 'id');
    nota := 'compra';
  elsif o ->> 'tipo' = 'vender' then
    x.reliquias := array_remove(x.reliquias, o ->> 'id');
    x.banderas := least(x.max_banderas, x.banderas + 1);
    nota := 'venta';
  elsif o ->> 'tipo' = 'ofrenda' then
    i := (p_objetivo ->> 'dado')::int;
    if i is null or i < 0 or i >= array_length(x.dados, 1) then perform hueste_i_error('Elige un dado.', 'objetivo'); end if;
    select * into d from hueste_dados where id = x.dados[i + 1];
    x.banderas := x.banderas - 1;
    if not (x.tallas ? d.id) then x.tallas := x.tallas || jsonb_build_object(d.id, '{}'::jsonb); end if;
    for cara in 0 .. d.caras - 1 loop
      t := coalesce(x.tallas -> d.id -> cara::text, '{}'::jsonb);
      t := t || jsonb_build_object('vida', coalesce((t ->> 'vida')::int, 0) + 1);
      x.tallas := jsonb_set(x.tallas, array[d.id, cara::text], t);
    end loop;
    nota := 'ofrenda';
  elsif o ->> 'tipo' = 'rebuscar' then
    if hueste_i_azar(2) = 0 then
      select id into rel from hueste_reliquias where not (id = any(x.reliquias)) order by hueste_i_azar(1000) limit 1;
      if rel is not null then x.reliquias := x.reliquias || rel; end if;
      nota := 'hallazgo';
      x.actual := x.actual || jsonb_build_object('resultado', 'hallazgo', 'reliquia', rel);
    else
      -- emboscada: un combate de élite con los enemigos de la zona, y ellos actúan antes
      x.actual := jsonb_build_object('tipo', 'elite', 'condicion', 'emboscada', 'suceso', 'restos', 'opcion', x.actual -> 'opcion',
        'enemigos', hueste_i_encuentro(x.zona, x.nodo + 1, x.grado, 'elite'));
      x.estado := 'despliegue';
      x.tirada := null;
      x.tirada := hueste_i_lanzar(x);
      x.tirada := x.tirada || jsonb_build_object('ejercito', hueste_i_ejercito(x.dados, x.tirada -> 'caras', x.tallas));
      x.opciones := null;
      update hueste_expediciones set estado = x.estado, actual = x.actual, tirada = x.tirada, opciones = null, paso = paso + 1, actualizada = now()
      where id = x.id returning * into x;
      return hueste_i_json(x) || jsonb_build_object('suceso', 'emboscada');
    end if;
  end if;
  x.nodo := x.nodo + 1;
  x.historial := x.historial || jsonb_build_array(jsonb_build_object('nodo', x.nodo, 'tipo', 'misterio', 'opcion', x.actual -> 'opcion', 'gana', true, 'rondas', 0, 'bajas', 0, 'derrotados', 0, 'nota', nota));
  x.estado := 'ruta';
  update hueste_expediciones set estado = x.estado, actual = x.actual, opciones = null, tallas = x.tallas, reliquias = x.reliquias, banderas = x.banderas, nodo = x.nodo,
    historial = x.historial, paso = paso + 1, actualizada = now()
  where id = x.id returning * into x;
  return hueste_i_json(x) || jsonb_build_object('suceso', nota);
end;
$$;

-- Elegir camino en el mapa
create or replace function hueste_ir(p_exp uuid, p_paso int, p_opcion int)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  x hueste_expediciones%rowtype;
  nodo jsonb;
begin
  x := hueste_i_cargar(p_exp, p_paso, array['ruta']);
  nodo := x.ruta -> x.nodo -> p_opcion;
  if nodo is null then perform hueste_i_error('Ese camino no existe.', 'opcion'); end if;
  x.actual := nodo || jsonb_build_object('opcion', p_opcion);
  if nodo ->> 'tipo' = 'hoguera' then
    x.estado := 'hoguera';
    x.opciones := hueste_i_opciones(x, 'hoguera', false);
    x.tirada := null;
  elsif nodo ->> 'tipo' = 'misterio' then
    x.estado := 'evento';
    x.opciones := hueste_i_suceso(x, nodo ->> 'suceso');
    x.tirada := null;
  else
    x.estado := 'despliegue';
    x.tirada := null;
    x.tirada := hueste_i_lanzar(x);
    x.tirada := x.tirada || jsonb_build_object('ejercito', hueste_i_ejercito(x.dados, x.tirada -> 'caras', x.tallas));
  end if;
  update hueste_expediciones set estado = x.estado, actual = x.actual, tirada = x.tirada, opciones = x.opciones, paso = paso + 1, actualizada = now()
  where id = x.id returning * into x;
  return hueste_i_json(x);
end;
$$;

-- Relanzar uno de los dados antes de combatir
drop function if exists hueste_relanzar(uuid, int, int);
-- Relanzar los dados que no se fijaron (p_indices: los que se relanzan, empezando en 0)
create or replace function hueste_relanzar(p_exp uuid, p_paso int, p_indices int[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  x hueste_expediciones%rowtype;
  t jsonb;
begin
  x := hueste_i_cargar(p_exp, p_paso, array['despliegue']);
  if coalesce(array_length(p_indices, 1), 0) = 0 then perform hueste_i_error('Deja algún dado sin fijar para relanzarlo.', 'opcion'); end if;
  if exists (select 1 from unnest(p_indices) v where v is null or v < 0 or v >= array_length(x.dados, 1)) then perform hueste_i_error('Ese dado no existe.', 'opcion'); end if;
  if (select count(distinct v) from unnest(p_indices) v) <> array_length(p_indices, 1) then perform hueste_i_error('Un dado repetido.', 'opcion'); end if;
  if coalesce((x.tirada ->> 'relanzar')::int, 0) <= 0 then perform hueste_i_error('Ya no te quedan relanzamientos en este encuentro.', 'sin_relanzar'); end if;
  t := hueste_i_lanzar(x, (select array_agg(v + 1) from unnest(p_indices) v));
  t := jsonb_set(t, '{relanzar}', to_jsonb((x.tirada ->> 'relanzar')::int - 1));
  t := t || jsonb_build_object('ejercito', hueste_i_ejercito(x.dados, t -> 'caras', x.tallas), 'relanzados', to_jsonb(p_indices));
  update hueste_expediciones set tirada = t, paso = paso + 1, actualizada = now() where id = x.id returning * into x;
  return hueste_i_json(x);
end;
$$;

-- Termina la expedición: progreso, muescas y, si se venció al jefe, la carta por el cierre oficial
create or replace function hueste_i_terminar(inout x hueste_expediciones, p_gana boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  p hueste_progreso%rowtype;
  z jsonb;
  cfg cartas_juegos%rowtype;
  v_token uuid;
  r jsonb := '{}'::jsonb;
  nivel text;
  hoy_total int;
  hoy_juego int;
  tope_total int := (cartas_ajuste('tope_dia_total', '6'))::text::int;
  premio jsonb := '{}'::jsonb;
  primera boolean;
begin
  p := hueste_i_progreso(x.user_id);
  z := coalesce(p.zonas -> x.zona, '{}'::jsonb);
  if p_gana then
    primera := coalesce((z ->> 'vencido')::int, 0) < x.grado;
    z := z || jsonb_build_object('victorias', coalesce((z ->> 'victorias')::int, 0) + 1,
      'vencido', greatest(coalesce((z ->> 'vencido')::int, 0), x.grado),
      'grado', least(5, greatest(coalesce((z ->> 'grado')::int, 1), x.grado + 1)));
    update hueste_progreso set zonas = jsonb_set(zonas, array[x.zona], z), victorias = victorias + 1, mejor_paso = greatest(mejor_paso, 10), actualizado = now()
    where user_id = x.user_id;
    update hueste_coleccion set victorias = victorias + 1 where user_id = x.user_id and dado = any(x.dados);
    premio := jsonb_build_object('grado_abierto', (z ->> 'grado')::int, 'primera', primera,
      'dado_desbloqueado', (select id from hueste_dados where requiere = x.zona and coalesce((p.zonas -> x.zona ->> 'victorias')::int, 0) = 0),
      'zona_abierta', (select id from hueste_zonas where requiere = x.zona and coalesce((p.zonas -> x.zona ->> 'victorias')::int, 0) = 0));
    -- La carta: por el sistema oficial de recompensas (topes del día, límites, reserva). Si no hay carta, no pasa nada más.
    select * into cfg from cartas_juegos where juego = 'hueste';
    if found and cfg.activo then
      select count(*) into hoy_total from cartas_recompensas_registro where user_id = x.user_id and resultado = 'carta' and creado >= date_trunc('day', now());
      select count(*) into hoy_juego from cartas_recompensas_registro where user_id = x.user_id and resultado = 'carta' and juego = 'hueste' and creado >= date_trunc('day', now());
      if hoy_total >= tope_total or hoy_juego >= cfg.tope_dia then
        premio := premio || jsonb_build_object('carta', jsonb_build_object('resultado', 'nada', 'motivo', 'tope-diario'));
      else
        nivel := case when x.grado >= 4 then 'oro' when x.grado >= 2 then 'plata' else 'bronce' end;
        insert into cartas_progreso (user_id, juego, mejor) values (x.user_id, 'hueste', 1000) on conflict (user_id, juego) do update set mejor = 1000;
        begin
          insert into cartas_partidas_juego (user_id, juego, clave, inicio) values (x.user_id, 'hueste', nivel, now() - interval '1 hour') returning token into v_token;
          r := cartas_i_juego_terminar_nucleo(v_token, 'gana', 0);
          if r ->> 'resultado' is distinct from 'carta' then raise exception 'sin carta' using errcode = 'VE001'; end if;
          premio := premio || jsonb_build_object('carta', r);
        exception when sqlstate 'VE001' then
          premio := premio || jsonb_build_object('carta', jsonb_build_object('resultado', 'nada', 'motivo', coalesce(nullif(r ->> 'motivo', ''), 'agotado')));
        end;
      end if;
    end if;
    x.estado := 'victoria';
  else
    update hueste_progreso set mejor_paso = greatest(mejor_paso, x.nodo), actualizado = now() where user_id = x.user_id;
    x.estado := 'derrota';
  end if;
  x.premio := premio;
  x.terminada := now();
end;
$$;

-- El combate del encuentro actual
drop function if exists hueste_combatir(uuid, int);
-- p_formacion (opcional): {"campo": [{"i": índice del ejército, "f": "V" | "R", "c": 0..3}, ...], "reserva": [índices en orden]}.
-- Cada unidad una vez; en el campo, hasta 8 y en casillas distintas; si hay reserva, el campo va lleno.
create or replace function hueste_combatir(p_exp uuid, p_paso int, p_formacion jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  x hueste_expediciones%rowtype;
  res jsonb;
  tipo text;
  gana boolean;
  vistos jsonb;
  e jsonb;
  taberna boolean;
  ej jsonb;
  lista jsonb := '[]'::jsonb;
  n int;
  vistos_i int[] := '{}';
  casillas text[] := '{}';
  c jsonb;
  k int;
begin
  x := hueste_i_cargar(p_exp, p_paso, array['despliegue']);
  tipo := x.actual ->> 'tipo';
  ej := x.tirada -> 'ejercito';
  n := jsonb_array_length(ej);
  if p_formacion is null then
    lista := ej;
  else
    if jsonb_typeof(p_formacion -> 'campo') <> 'array' then perform hueste_i_error('La formación no es válida.', 'formacion'); end if;
    if jsonb_array_length(p_formacion -> 'campo') <> least(n, 8) then perform hueste_i_error('En el campo van ' || least(n, 8) || ' unidades.', 'formacion'); end if;
    for c in select value from jsonb_array_elements(p_formacion -> 'campo') loop
      k := (c ->> 'i')::int;
      if k is null or k < 0 or k >= n or k = any(vistos_i) then perform hueste_i_error('La formación no es válida.', 'formacion'); end if;
      if c ->> 'f' not in ('V', 'R') or (c ->> 'c')::int not between 0 and 3 then perform hueste_i_error('Esa casilla no existe.', 'formacion'); end if;
      if (c ->> 'f') || (c ->> 'c') = any(casillas) then perform hueste_i_error('Dos unidades en la misma casilla.', 'formacion'); end if;
      vistos_i := vistos_i || k;
      casillas := casillas || ((c ->> 'f') || (c ->> 'c'));
      lista := lista || jsonb_build_array((ej -> k) || jsonb_build_object('fila', c ->> 'f', 'col', (c ->> 'c')::int));
    end loop;
    for c in select value from jsonb_array_elements(coalesce(p_formacion -> 'reserva', '[]'::jsonb)) loop
      k := (c #>> '{}')::int;
      if k is null or k < 0 or k >= n or k = any(vistos_i) then perform hueste_i_error('La formación no es válida.', 'formacion'); end if;
      vistos_i := vistos_i || k;
      lista := lista || jsonb_build_array(ej -> k);
    end loop;
    if coalesce(array_length(vistos_i, 1), 0) <> n then perform hueste_i_error('Falta alguna unidad en la formación.', 'formacion'); end if;
  end if;
  res := hueste_i_combate(lista, x.actual -> 'enemigos', hueste_i_mods(x.reliquias), hueste_i_mods_enemigo(x.grado),
    case when x.actual ? 'condicion' then jsonb_build_object(x.actual ->> 'condicion', 1) else '{}'::jsonb end);
  gana := (res ->> 'gana')::boolean;
  -- Bestiario
  vistos := (select bestiario from hueste_progreso where user_id = x.user_id);
  for e in select value from jsonb_array_elements(res -> 'todas') loop
    if (e ->> 'lado')::int = 1 then
      vistos := jsonb_set(coalesce(vistos, '{}'::jsonb), array[e ->> 'u'], to_jsonb(coalesce((vistos ->> (e ->> 'u'))::int, 0) + 1));
    end if;
  end loop;
  update hueste_progreso set bestiario = vistos where user_id = x.user_id;
  x.historial := x.historial || jsonb_build_array(jsonb_build_object('nodo', x.nodo + 1, 'tipo', tipo, 'opcion', x.actual -> 'opcion', 'gana', gana, 'rondas', res -> 'rondas',
    'bajas', res -> 'resumen' -> 'bajas_propias', 'derrotados', res -> 'resumen' -> 'bajas_enemigas'));
  x.ultimo := res || jsonb_build_object('tipo', tipo, 'nodo', x.nodo + 1);
  taberna := 'taberna-del-camino' = any(x.reliquias) and gana and (res -> 'resumen' ->> 'bajas_propias')::int = 0 and x.banderas < x.max_banderas;
  if gana then
    x.nodo := x.nodo + 1;
    if taberna then x.banderas := x.banderas + 1; x.ultimo := x.ultimo || '{"taberna":true}'::jsonb; end if;
    if tipo = 'jefe' then
      x := hueste_i_terminar(x, true);
      x.opciones := null;
    else
      x.estado := 'botin';
      x.opciones := hueste_i_opciones(x, tipo, (res -> 'resumen' ->> 'tesoro')::boolean);
    end if;
  else
    if tipo = 'jefe' then
      x.banderas := 0;
      x := hueste_i_terminar(x, false);
    else
      x.banderas := x.banderas - 1;
      x.nodo := x.nodo + 1;                                -- se pasa de largo, sin botín
      if x.banderas <= 0 then
        x := hueste_i_terminar(x, false);
      else
        x.estado := 'ruta';
      end if;
    end if;
    x.opciones := null;
  end if;
  update hueste_expediciones set estado = x.estado, nodo = x.nodo, banderas = x.banderas, historial = x.historial, ultimo = x.ultimo,
    opciones = x.opciones, premio = x.premio, terminada = x.terminada, paso = paso + 1, actualizada = now()
  where id = x.id returning * into x;
  return hueste_i_json(x);
end;
$$;

-- Elegir en el botín o en la hoguera. p_objetivo para las tallas: {"dado":i, "cara":n} y, en la copia, también "de":n.
create or replace function hueste_elegir(p_exp uuid, p_paso int, p_opcion int, p_objetivo jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  x hueste_expediciones%rowtype;
  o jsonb;
  d hueste_dados%rowtype;
  i int;
  cara int;
  de int;
  t jsonb;
begin
  x := hueste_i_cargar(p_exp, p_paso, array['botin', 'hoguera', 'evento']);
  if p_opcion is not null then
    o := x.opciones -> p_opcion;
    if o is null then perform hueste_i_error('Esa opción no existe.', 'opcion'); end if;
    if o ->> 'tipo' in ('comprar', 'vender', 'ofrenda', 'rebuscar') then
      return hueste_i_suceso_elegir(x, o, p_objetivo);
    end if;
    if o ->> 'tipo' in ('filo', 'escudo', 'copia') then
      i := (p_objetivo ->> 'dado')::int;
      cara := (p_objetivo ->> 'cara')::int;
      if i is null or i < 0 or i >= array_length(x.dados, 1) then perform hueste_i_error('Elige un dado.', 'objetivo'); end if;
      select * into d from hueste_dados where id = x.dados[i + 1];
      if cara is null or cara < 0 or cara >= d.caras then perform hueste_i_error('Elige una cara del dado.', 'objetivo'); end if;
      t := coalesce(x.tallas -> d.id -> cara::text, '{}'::jsonb);
      if o ->> 'tipo' = 'filo' then t := t || jsonb_build_object('atq', coalesce((t ->> 'atq')::int, 0) + 1);
      elsif o ->> 'tipo' = 'escudo' then t := t || jsonb_build_object('vida', coalesce((t ->> 'vida')::int, 0) + 2);
      else
        de := (p_objetivo ->> 'de')::int;
        if de is null or de < 0 or de >= d.caras or de = cara then perform hueste_i_error('Elige qué cara copias sobre cuál.', 'objetivo'); end if;
        -- La copia se lleva también lo tallado en la cara de origen
        t := coalesce(x.tallas -> d.id -> de::text, '{}'::jsonb) || jsonb_build_object('copia', coalesce((x.tallas -> d.id -> de::text ->> 'copia')::int, de));
      end if;
      x.tallas := jsonb_set(case when x.tallas ? d.id then x.tallas else x.tallas || jsonb_build_object(d.id, '{}'::jsonb) end, array[d.id, cara::text], t);
    elsif o ->> 'tipo' = 'reliquia' then
      if not (o ->> 'id' = any(x.reliquias)) then x.reliquias := x.reliquias || (o ->> 'id'); end if;
    elsif o ->> 'tipo' = 'estandarte' then
      x.banderas := least(x.max_banderas, x.banderas + 1);
    end if;
    if x.estado = 'evento' then
      x.nodo := x.nodo + 1;
      x.historial := x.historial || jsonb_build_array(jsonb_build_object('nodo', x.nodo, 'tipo', 'misterio', 'opcion', x.actual -> 'opcion', 'gana', true, 'rondas', 0, 'bajas', 0, 'derrotados', 0, 'nota', 'tallador'));
      x.estado := 'ruta';
    end if;
  end if;
  -- p_opcion null (o «seguir»): renunciar al botín o al suceso. Tras un suceso se avanza un paso.
  if x.estado = 'evento' then x.nodo := x.nodo + 1; x.historial := x.historial || jsonb_build_array(jsonb_build_object('nodo', x.nodo, 'tipo', 'misterio', 'opcion', x.actual -> 'opcion', 'gana', true, 'rondas', 0, 'bajas', 0, 'derrotados', 0)); end if;
  x.estado := 'ruta';
  x.opciones := null;
  update hueste_expediciones set estado = x.estado, opciones = null, tallas = x.tallas, reliquias = x.reliquias, banderas = x.banderas, nodo = x.nodo, historial = x.historial,
    paso = paso + 1, actualizada = now()
  where id = x.id returning * into x;
  return hueste_i_json(x);
end;
$$;

create or replace function hueste_abandonar(p_exp uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  x hueste_expediciones%rowtype;
begin
  perform hueste_i_acceso();
  update hueste_expediciones set estado = 'abandonada', terminada = now(), actualizada = now(), paso = paso + 1
  where id = p_exp and user_id = auth.uid() and estado in ('ruta', 'despliegue', 'botin', 'hoguera', 'evento') returning * into x;
  if not found then perform hueste_i_error('No hay ninguna expedición en marcha con ese identificador.', 'no_encontrado'); end if;
  update hueste_progreso set mejor_paso = greatest(mejor_paso, x.nodo), actualizado = now() where user_id = x.user_id;
  return hueste_i_json(x);
end;
$$;

-- Las últimas expediciones terminadas (para la crónica)
create or replace function hueste_cronica(p_limite int default 12)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform hueste_i_acceso();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'zona', x.zona, 'grado', x.grado, 'estado', x.estado, 'nodo', x.nodo, 'dados', to_jsonb(x.dados),
    'reliquias', to_jsonb(x.reliquias), 'historial', x.historial, 'premio', x.premio, 'terminada', x.terminada) order by x.terminada desc), '[]'::jsonb)
    from (select * from hueste_expediciones where user_id = auth.uid() and estado in ('victoria', 'derrota', 'abandonada') order by terminada desc limit least(greatest(p_limite, 1), 50)) x);
end;
$$;

/* ================================================================== 8) RECOMPENSAS DE CARTAS (apagadas) */
insert into cartas_juegos (juego, nombre, activo, umbrales, tope_dia, min_segundos, sellos_por_carta, grupo, pesos, prob, grupos, valores) values
  ('hueste', 'La Hueste de los Dados', false, '{"participacion": 0, "bueno": 1, "excelente": 3, "extraordinario": 4}', 2, 0, 5, '{}',
   '{"bueno": {"comun": 80, "infrecuente": 20}, "excelente": {"infrecuente": 60, "rara": 40}, "extraordinario": {"rara": 100}}',
   '{"bueno": 1, "excelente": 1, "extraordinario": 1}', '{}',
   '{"rivales": {"bronce": {"gana": 1, "tablas": 0, "pierde": 0}, "plata": {"gana": 3, "tablas": 0, "pierde": 0}, "oro": {"gana": 4, "tablas": 0, "pierde": 0}, "_otros": {"gana": 1, "tablas": 0, "pierde": 0}}}')
on conflict (juego) do nothing;

-- El editor de Juegos y recetas valida «valores»: el validador tiene que conocer este juego, igual que el Pozo del Dragón
do $$
declare
  d text := pg_get_functiondef('public.cartas_i_validar_valores(text,jsonb)'::regprocedure);
begin
  if position('''hueste''' in d) > 0 then return; end if;
  if position('''pozo_dragon''' in d) = 0 then
    raise notice 'cartas_i_validar_valores no conoce el Pozo del Dragón: añade «hueste» a mano a sus listas de juegos con «rivales» si quieres editar sus valores desde Admin';
    return;
  end if;
  execute replace(d, '''pozo_dragon''', '''pozo_dragon'', ''hueste''');
exception when undefined_function then
  raise notice 'Sin validador de valores: no hace falta parchearlo';
end $$;

/* ================================================================== 9) PERMISOS */
revoke all on function hueste_i_error(text, text), hueste_i_azar(int), hueste_i_acceso(), hueste_i_r(jsonb, text), hueste_i_coste(int, int, jsonb),
  hueste_i_atq(hueste_u[], int, int, int, jsonb), hueste_i_objetivo(hueste_u[], int, int, int), hueste_i_casilla(hueste_u[], int),
  hueste_i_nueva(hueste_u[], int, text, boolean), hueste_i_danar(hueste_u[], jsonb, int, int, int, text, int, jsonb), hueste_i_curar(hueste_u[], jsonb, int, int),
  hueste_i_al_entrar(hueste_u[], jsonb, int, int, jsonb), hueste_i_llenar(hueste_u[], jsonb, int, jsonb, boolean), hueste_i_combate(jsonb, jsonb, jsonb, jsonb, jsonb),
  hueste_i_mods(text[]), hueste_i_mods_enemigo(int), hueste_i_encuentro(text, int, int, text), hueste_i_ruta(text, int), hueste_i_lanzar(hueste_expediciones, int[]), hueste_i_suceso(hueste_expediciones, text), hueste_i_suceso_elegir(hueste_expediciones, jsonb, jsonb),
  hueste_i_ejercito(text[], jsonb, jsonb), hueste_i_opciones(hueste_expediciones, text, boolean), hueste_i_json(hueste_expediciones), hueste_i_progreso(uuid),
  hueste_i_puntos(text), hueste_i_cartas_libres(uuid), hueste_i_cargar(uuid, int, text[]), hueste_i_terminar(hueste_expediciones, boolean)
  from public, anon, authenticated;
revoke all on function hueste_estado(), hueste_fabricar(text, uuid[]), hueste_empezar(uuid, text, int, text[]), hueste_ir(uuid, int, int), hueste_relanzar(uuid, int, int[]),
  hueste_combatir(uuid, int, jsonb), hueste_elegir(uuid, int, int, jsonb), hueste_abandonar(uuid), hueste_cronica(int) from public, anon;
grant execute on function hueste_estado(), hueste_fabricar(text, uuid[]), hueste_empezar(uuid, text, int, text[]), hueste_ir(uuid, int, int), hueste_relanzar(uuid, int, int[]),
  hueste_combatir(uuid, int, jsonb), hueste_elegir(uuid, int, int, jsonb), hueste_abandonar(uuid), hueste_cronica(int) to authenticated;
