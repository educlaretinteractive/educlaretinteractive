-- EduClaret v2: configuración sincronizada, práctica por habilidades,
-- duelos ranked en línea (emparejamiento, salas, marcador en vivo),
-- temporadas con recompensas y nuevos cosméticos de la tienda.
-- Todo es aditivo: no borra columnas, tablas ni datos existentes.

-- ─────────────────────────────────────────────────────────────
-- 1. Preferencias del estudiante (sonido, voz, meta, accesibilidad)
-- ─────────────────────────────────────────────────────────────
alter table public.perfiles
  add column if not exists preferencias jsonb not null default '{}'::jsonb;

create or replace function public.mis_preferencias()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pref jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select coalesce(preferencias, '{}'::jsonb) into v_pref from public.perfiles where id = v_uid;
  return coalesce(v_pref, '{}'::jsonb);
end $$;

create or replace function public.guardar_preferencias(p_preferencias jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_limpio jsonb := '{}'::jsonb;
  v_clave text;
  v_valor jsonb;
  v_numero numeric;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_preferencias is null or jsonb_typeof(p_preferencias) <> 'object' then
    raise exception 'Preferencias no válidas';
  end if;
  if length(p_preferencias::text) > 2000 then
    raise exception 'Preferencias demasiado grandes';
  end if;

  for v_clave, v_valor in select key, value from jsonb_each(p_preferencias) loop
    if v_clave in ('sonido', 'mensajes', 'audio', 'recordatorio', 'textoGrande', 'altoContraste')
       and jsonb_typeof(v_valor) = 'boolean' then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    elsif v_clave = 'velocidadVoz' and jsonb_typeof(v_valor) = 'number' then
      v_numero := least(1.3, greatest(0.5, (v_valor #>> '{}')::numeric));
      v_limpio := v_limpio || jsonb_build_object(v_clave, round(v_numero, 2));
    elsif v_clave = 'acento' and v_valor #>> '{}' in ('en-US', 'en-GB') then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    elsif v_clave = 'movimiento' and v_valor #>> '{}' in ('sistema', 'reducido') then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    elsif v_clave = 'horaRecordatorio' and jsonb_typeof(v_valor) = 'string'
          and (v_valor #>> '{}') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    end if;
  end loop;

  update public.perfiles
     set preferencias = coalesce(preferencias, '{}'::jsonb) || v_limpio
   where id = v_uid
  returning preferencias into v_limpio;
  return coalesce(v_limpio, '{}'::jsonb);
end $$;

-- ─────────────────────────────────────────────────────────────
-- 2. Práctica por habilidades: aciertos y fallos por ejercicio
-- ─────────────────────────────────────────────────────────────
create table if not exists public.practica_items (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  habilidad text not null
    check (habilidad in ('listening', 'reading', 'writing', 'speaking', 'gramatica')),
  item_id text not null check (item_id ~ '^[a-z0-9:_-]{3,60}$'),
  aciertos integer not null default 0 check (aciertos >= 0),
  fallos integer not null default 0 check (fallos >= 0),
  ultima_correcta boolean not null,
  actualizado_en timestamptz not null default now(),
  primary key (usuario_id, habilidad, item_id)
);
create index if not exists practica_items_pendientes_idx
  on public.practica_items (usuario_id, actualizado_en desc)
  where ultima_correcta = false;
alter table public.practica_items enable row level security;
drop policy if exists "practica propia (lectura)" on public.practica_items;
create policy "practica propia (lectura)" on public.practica_items
  for select using (usuario_id = (select auth.uid()));

create or replace function public.registrar_respuesta_practica(
  p_habilidad text,
  p_item_id text,
  p_correcta boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_habilidad not in ('listening', 'reading', 'writing', 'speaking', 'gramatica')
     or p_item_id is null or p_item_id !~ '^[a-z0-9:_-]{3,60}$' or p_correcta is null then
    raise exception 'Respuesta de práctica no válida';
  end if;
  insert into public.practica_items as pi (usuario_id, habilidad, item_id, aciertos, fallos, ultima_correcta)
  values (v_uid, p_habilidad, p_item_id, case when p_correcta then 1 else 0 end,
          case when p_correcta then 0 else 1 end, p_correcta)
  on conflict (usuario_id, habilidad, item_id) do update
    set aciertos = pi.aciertos + case when p_correcta then 1 else 0 end,
        fallos = pi.fallos + case when p_correcta then 0 else 1 end,
        ultima_correcta = p_correcta,
        actualizado_en = now();
end $$;

create or replace function public.resumen_practica()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_habilidades jsonb;
  v_pendientes jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  select coalesce(jsonb_object_agg(habilidad, datos), '{}'::jsonb) into v_habilidades
    from (
      select habilidad,
             jsonb_build_object(
               'respondidas', sum(aciertos + fallos),
               'correctas', sum(aciertos),
               'items', count(*),
               'dominados', count(*) filter (where ultima_correcta and aciertos > fallos)
             ) as datos
        from public.practica_items
       where usuario_id = v_uid
       group by habilidad
    ) h;

  select coalesce(jsonb_agg(jsonb_build_object(
           'habilidad', habilidad, 'item', item_id, 'fallos', fallos, 'aciertos', aciertos
         ) order by actualizado_en desc), '[]'::jsonb)
    into v_pendientes
    from (
      select * from public.practica_items
       where usuario_id = v_uid and ultima_correcta = false
       order by actualizado_en desc
       limit 40
    ) p;

  return jsonb_build_object('habilidades', v_habilidades, 'pendientes', v_pendientes);
end $$;

-- ─────────────────────────────────────────────────────────────
-- 3. Duelos ranked: bot, emparejamiento en línea y salas privadas
-- ─────────────────────────────────────────────────────────────
create table if not exists public.duelos_ranked (
  id uuid primary key default gen_random_uuid(),
  modalidad text not null check (modalidad in ('online', 'bot')),
  estado text not null default 'buscando'
    check (estado in ('buscando', 'jugando', 'terminado', 'cancelado')),
  rango text not null check (rango in ('Bronce', 'Plata', 'Oro', 'Platino', 'Diamante')),
  semilla bigint not null,
  total_preguntas smallint not null default 8 check (total_preguntas between 4 and 12),
  privado boolean not null default false,
  codigo text unique check (codigo is null or codigo ~ '^[A-Z2-9]{6}$'),
  jugador_a uuid not null references public.perfiles (id) on delete cascade,
  jugador_b uuid references public.perfiles (id) on delete cascade,
  bot_nivel text check (bot_nivel is null or bot_nivel in ('Bronce', 'Plata', 'Oro', 'Platino', 'Diamante')),
  puntos_a integer not null default 0,
  puntos_b integer not null default 0,
  aciertos_a smallint not null default 0,
  aciertos_b smallint not null default 0,
  respondidas_a smallint not null default 0,
  respondidas_b smallint not null default 0,
  ganador text check (ganador in ('a', 'b', 'empate')),
  rp_a integer,
  rp_b integer,
  aplicado_a boolean not null default false,
  aplicado_b boolean not null default false,
  creado_en timestamptz not null default now(),
  emparejado_en timestamptz,
  terminado_en timestamptz,
  actualizado_en timestamptz not null default now(),
  check (jugador_b is null or jugador_b <> jugador_a)
);
create index if not exists duelos_ranked_a_idx on public.duelos_ranked (jugador_a, creado_en desc);
create index if not exists duelos_ranked_b_idx on public.duelos_ranked (jugador_b, creado_en desc);
create index if not exists duelos_ranked_cola_idx on public.duelos_ranked (rango, creado_en)
  where estado = 'buscando' and jugador_b is null and privado = false;

alter table public.duelos_ranked enable row level security;
drop policy if exists "duelos propios (lectura)" on public.duelos_ranked;
create policy "duelos propios (lectura)" on public.duelos_ranked
  for select using ((select auth.uid()) in (jugador_a, jugador_b));

-- Marcador en vivo: los participantes reciben los cambios por Realtime.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'duelos_ranked'
     ) then
    execute 'alter publication supabase_realtime add table public.duelos_ranked';
  end if;
end $$;

create or replace function public.rango_por_rp(p_rp integer)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when coalesce(p_rp, 0) < 150 then 'Bronce'
    when p_rp < 350 then 'Plata'
    when p_rp < 600 then 'Oro'
    when p_rp < 900 then 'Platino'
    else 'Diamante'
  end
$$;

create or replace function public.nombre_corto(p_nombre text)
returns text
language sql
immutable
set search_path = public
as $$
  select split_part(coalesce(p_nombre, 'Estudiante'), ' ', 1)
    || coalesce(' ' || left(nullif(split_part(coalesce(p_nombre, ''), ' ', 2), ''), 1) || '.', '')
$$;

-- Vista de un duelo desde el punto de vista de un jugador.
create or replace function public.vista_duelo_ranked(p_id uuid, p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  d public.duelos_ranked%rowtype;
  v_soy_a boolean;
  v_rival uuid;
  v_rival_json jsonb := null;
  v_ganador text := null;
begin
  select * into d from public.duelos_ranked where id = p_id;
  if not found or p_uid not in (d.jugador_a, coalesce(d.jugador_b, d.jugador_a)) then
    return null;
  end if;
  v_soy_a := d.jugador_a = p_uid;
  v_rival := case when v_soy_a then d.jugador_b else d.jugador_a end;

  if d.modalidad = 'bot' then
    v_rival_json := jsonb_build_object(
      'nombre', 'Claret Bot', 'avatar', null, 'rango', d.bot_nivel,
      'puntos', d.puntos_b, 'aciertos', d.aciertos_b, 'respondidas', d.respondidas_b
    );
  elsif v_rival is not null then
    select jsonb_build_object(
             'nombre', public.nombre_corto(p.nombre_completo),
             'avatar', pj.avatar,
             'rango', public.rango_por_rp(coalesce(pj.rp, 0)),
             'puntos', case when v_soy_a then d.puntos_b else d.puntos_a end,
             'aciertos', case when v_soy_a then d.aciertos_b else d.aciertos_a end,
             'respondidas', case when v_soy_a then d.respondidas_b else d.respondidas_a end
           )
      into v_rival_json
      from public.perfiles p
      left join public.progreso_juegos pj on pj.usuario_id = p.id
     where p.id = v_rival;
  end if;

  if d.ganador = 'empate' then v_ganador := 'empate';
  elsif d.ganador is not null then
    v_ganador := case when (d.ganador = 'a') = v_soy_a then 'yo' else 'rival' end;
  end if;

  return jsonb_build_object(
    'id', d.id,
    'modalidad', d.modalidad,
    'estado', d.estado,
    'rango', d.rango,
    'semilla', d.semilla,
    'total', d.total_preguntas,
    'privado', d.privado,
    'codigo', case when v_soy_a then d.codigo else null end,
    'soy', case when v_soy_a then 'a' else 'b' end,
    'puntos', case when v_soy_a then d.puntos_a else d.puntos_b end,
    'aciertos', case when v_soy_a then d.aciertos_a else d.aciertos_b end,
    'respondidas', case when v_soy_a then d.respondidas_a else d.respondidas_b end,
    'rival', v_rival_json,
    'ganador', v_ganador,
    'rp_cambio', case when v_soy_a then d.rp_a else d.rp_b end,
    'aplicado', case when v_soy_a then d.aplicado_a else d.aplicado_b end,
    'creado_en', d.creado_en,
    'terminado_en', d.terminado_en
  );
end $$;

-- Cierra un duelo en línea: decide ganador y RP de cada lado.
create or replace function public.cerrar_duelo_ranked(p_id uuid, p_rendido text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.duelos_ranked%rowtype;
  v_rp_a integer;
  v_rp_b integer;
  v_ganador text;
begin
  select * into d from public.duelos_ranked where id = p_id for update;
  if not found or d.estado in ('terminado', 'cancelado') then return; end if;
  if d.jugador_b is null then
    update public.duelos_ranked set estado = 'cancelado', actualizado_en = now() where id = p_id;
    return;
  end if;

  select coalesce(rp, 0) into v_rp_a from public.progreso_juegos where usuario_id = d.jugador_a;
  select coalesce(rp, 0) into v_rp_b from public.progreso_juegos where usuario_id = d.jugador_b;
  v_rp_a := coalesce(v_rp_a, 0);
  v_rp_b := coalesce(v_rp_b, 0);

  v_ganador := case
    when p_rendido = 'a' then 'b'
    when p_rendido = 'b' then 'a'
    when d.puntos_a > d.puntos_b then 'a'
    when d.puntos_b > d.puntos_a then 'b'
    else 'empate'
  end;

  update public.duelos_ranked
     set estado = 'terminado',
         respondidas_a = total_preguntas,
         respondidas_b = total_preguntas,
         ganador = v_ganador,
         rp_a = case v_ganador when 'a' then 25 when 'b' then -least(v_rp_a, greatest(10, round(v_rp_a * 0.08)::int)) else 0 end,
         rp_b = case v_ganador when 'b' then 25 when 'a' then -least(v_rp_b, greatest(10, round(v_rp_b * 0.08)::int)) else 0 end,
         terminado_en = now(),
         actualizado_en = now()
   where id = p_id;
end $$;

-- Limpieza perezosa: colas viejas sin rival y partidas abandonadas.
create or replace function public.limpiar_duelos_ranked()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  update public.duelos_ranked
     set estado = 'cancelado', actualizado_en = now()
   where estado = 'buscando' and jugador_b is null and creado_en < now() - interval '2 days';
  for v_id in
    select id from public.duelos_ranked
     where estado = 'jugando' and coalesce(emparejado_en, creado_en) < now() - interval '2 days'
     limit 50
  loop
    perform public.cerrar_duelo_ranked(v_id);
  end loop;
end $$;

create or replace function public.buscar_duelo_ranked()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_rango text;
  v_orden integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante') then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform public.limpiar_duelos_ranked();

  -- Si tiene un duelo a medias, lo retoma.
  select id into v_id from public.duelos_ranked
   where modalidad = 'online' and estado in ('buscando', 'jugando')
     and ((jugador_a = v_uid and respondidas_a < total_preguntas)
       or (jugador_b = v_uid and respondidas_b < total_preguntas))
   order by creado_en desc limit 1;
  if v_id is not null then return public.vista_duelo_ranked(v_id, v_uid); end if;

  if (select count(*) from public.duelos_ranked
       where jugador_a = v_uid and estado = 'buscando') >= 3 then
    raise exception 'Ya tienes 3 retos esperando rival';
  end if;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  v_rango := public.rango_por_rp(coalesce(v_rp, 0));
  v_orden := array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], v_rango);

  select id into v_id from public.duelos_ranked
   where estado = 'buscando' and jugador_b is null and privado = false
     and modalidad = 'online' and jugador_a <> v_uid
     and abs(array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], rango) - v_orden) <= 1
   order by (rango = v_rango) desc, creado_en
   limit 1
   for update skip locked;

  if v_id is not null then
    update public.duelos_ranked
       set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
     where id = v_id;
    return public.vista_duelo_ranked(v_id, v_uid);
  end if;

  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a)
  values ('online', 'buscando', v_rango, floor(random() * 2147483646)::bigint + 1, v_uid)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $$;

create or replace function public.crear_sala_ranked()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_codigo text;
  v_id uuid;
  v_letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_intento integer := 0;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante') then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform public.limpiar_duelos_ranked();
  update public.duelos_ranked set estado = 'cancelado', actualizado_en = now()
   where jugador_a = v_uid and privado and estado = 'buscando' and jugador_b is null;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  loop
    v_intento := v_intento + 1;
    v_codigo := '';
    for i in 1..6 loop
      v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.duelos_ranked where codigo = v_codigo);
    if v_intento > 20 then raise exception 'No se pudo crear la sala'; end if;
  end loop;

  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a, privado, codigo)
  values ('online', 'buscando', public.rango_por_rp(coalesce(v_rp, 0)),
          floor(random() * 2147483646)::bigint + 1, v_uid, true, v_codigo)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $$;

create or replace function public.unirse_sala_ranked(p_codigo text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_codigo text := upper(btrim(coalesce(p_codigo, '')));
  d public.duelos_ranked%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if v_codigo !~ '^[A-Z2-9]{6}$' then raise exception 'Código de sala no válido'; end if;
  select * into d from public.duelos_ranked where codigo = v_codigo for update;
  if not found or d.estado not in ('buscando', 'jugando') then
    raise exception 'Esa sala no existe o ya terminó';
  end if;
  if d.jugador_a = v_uid or d.jugador_b = v_uid then
    return public.vista_duelo_ranked(d.id, v_uid);
  end if;
  if d.jugador_b is not null then raise exception 'La sala ya está llena'; end if;
  update public.duelos_ranked
     set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
   where id = d.id;
  return public.vista_duelo_ranked(d.id, v_uid);
end $$;

create or replace function public.estado_duelo_ranked(p_duelo uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_vista jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  v_vista := public.vista_duelo_ranked(p_duelo, v_uid);
  if v_vista is null then raise exception 'Duelo no encontrado'; end if;
  return v_vista;
end $$;

create or replace function public.responder_duelo_ranked(
  p_duelo uuid,
  p_indice integer,
  p_correcta boolean,
  p_ms integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  d public.duelos_ranked%rowtype;
  v_soy_a boolean;
  v_puntos integer;
  v_ms integer := least(14000, greatest(0, coalesce(p_ms, 14000)));
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into d from public.duelos_ranked where id = p_duelo for update;
  if not found or v_uid not in (d.jugador_a, coalesce(d.jugador_b, d.jugador_a)) then
    raise exception 'Duelo no encontrado';
  end if;
  if d.modalidad <> 'online' or d.estado not in ('buscando', 'jugando') then
    return public.vista_duelo_ranked(p_duelo, v_uid);
  end if;
  v_soy_a := d.jugador_a = v_uid;

  -- Solo cuenta la respuesta que toca: los reintentos no suman dos veces.
  if p_indice is distinct from (case when v_soy_a then d.respondidas_a else d.respondidas_b end)
     or p_indice >= d.total_preguntas then
    return public.vista_duelo_ranked(p_duelo, v_uid);
  end if;

  v_puntos := case when coalesce(p_correcta, false)
                   then 10 + greatest(0, ceil((14000 - v_ms) / 1000.0)::int) else 0 end;

  if v_soy_a then
    update public.duelos_ranked
       set puntos_a = puntos_a + v_puntos,
           aciertos_a = aciertos_a + case when p_correcta then 1 else 0 end,
           respondidas_a = respondidas_a + 1,
           actualizado_en = now()
     where id = p_duelo
    returning * into d;
  else
    update public.duelos_ranked
       set puntos_b = puntos_b + v_puntos,
           aciertos_b = aciertos_b + case when p_correcta then 1 else 0 end,
           respondidas_b = respondidas_b + 1,
           actualizado_en = now()
     where id = p_duelo
    returning * into d;
  end if;

  if d.jugador_b is not null
     and d.respondidas_a >= d.total_preguntas and d.respondidas_b >= d.total_preguntas then
    perform public.cerrar_duelo_ranked(p_duelo);
  end if;
  return public.vista_duelo_ranked(p_duelo, v_uid);
end $$;

create or replace function public.abandonar_duelo_ranked(p_duelo uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  d public.duelos_ranked%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into d from public.duelos_ranked where id = p_duelo for update;
  if not found or v_uid not in (d.jugador_a, coalesce(d.jugador_b, d.jugador_a)) then
    raise exception 'Duelo no encontrado';
  end if;
  if d.estado not in ('buscando', 'jugando') then
    return public.vista_duelo_ranked(p_duelo, v_uid);
  end if;

  -- Salir de la cola antes de responder no penaliza.
  if d.jugador_b is null and d.jugador_a = v_uid and d.respondidas_a = 0 then
    update public.duelos_ranked set estado = 'cancelado', actualizado_en = now() where id = p_duelo;
    return public.vista_duelo_ranked(p_duelo, v_uid);
  end if;

  if d.jugador_a = v_uid then
    update public.duelos_ranked set respondidas_a = total_preguntas, actualizado_en = now() where id = p_duelo;
  else
    update public.duelos_ranked set respondidas_b = total_preguntas, actualizado_en = now() where id = p_duelo;
  end if;

  if d.jugador_b is not null then
    -- Quien se rinde con rival presente pierde aunque fuera ganando.
    perform public.cerrar_duelo_ranked(p_duelo, case when d.jugador_a = v_uid then 'a' else 'b' end);
  end if;
  return public.vista_duelo_ranked(p_duelo, v_uid);
end $$;

-- Marca el cambio de RP como aplicado en el dispositivo (una sola vez).
create or replace function public.aplicar_resultado_duelo(p_duelo uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cambio integer;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  update public.duelos_ranked
     set aplicado_a = true
   where id = p_duelo and jugador_a = v_uid and estado = 'terminado' and not aplicado_a
  returning rp_a into v_cambio;
  if found then return coalesce(v_cambio, 0); end if;
  update public.duelos_ranked
     set aplicado_b = true
   where id = p_duelo and jugador_b = v_uid and estado = 'terminado' and not aplicado_b
  returning rp_b into v_cambio;
  if found then return coalesce(v_cambio, 0); end if;
  return null;
end $$;

create or replace function public.registrar_duelo_bot_ranked(
  p_bot text,
  p_puntos integer,
  p_puntos_bot integer,
  p_aciertos integer,
  p_aciertos_bot integer,
  p_total integer,
  p_rp_cambio integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_bot not in ('Bronce', 'Plata', 'Oro', 'Platino', 'Diamante')
     or p_total not between 4 and 12
     or p_puntos not between 0 and 300 or p_puntos_bot not between 0 and 300
     or p_aciertos not between 0 and p_total or p_aciertos_bot not between 0 and p_total
     or p_rp_cambio not between -200 and 60 then
    raise exception 'Duelo no válido';
  end if;
  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  insert into public.duelos_ranked (
    modalidad, estado, rango, semilla, total_preguntas, jugador_a, bot_nivel,
    puntos_a, puntos_b, aciertos_a, aciertos_b, respondidas_a, respondidas_b,
    ganador, rp_a, aplicado_a, emparejado_en, terminado_en
  ) values (
    'bot', 'terminado', public.rango_por_rp(coalesce(v_rp, 0)), 0, p_total, v_uid, p_bot,
    p_puntos, p_puntos_bot, p_aciertos, p_aciertos_bot, p_total, p_total,
    case when p_puntos > p_puntos_bot then 'a' when p_puntos < p_puntos_bot then 'b' else 'empate' end,
    p_rp_cambio, true, now(), now()
  ) returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $$;

-- ─────────────────────────────────────────────────────────────
-- 4. Temporadas mensuales con recompensas por liga
-- ─────────────────────────────────────────────────────────────
create table if not exists public.temporadas_ranked (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  temporada text not null check (temporada ~ '^[0-9]{4}-[0-9]{2}$'),
  rp_max integer not null default 0 check (rp_max >= 0),
  reclamada_en timestamptz,
  primary key (usuario_id, temporada)
);
alter table public.temporadas_ranked enable row level security;
drop policy if exists "temporadas propias (lectura)" on public.temporadas_ranked;
create policy "temporadas propias (lectura)" on public.temporadas_ranked
  for select using (usuario_id = (select auth.uid()));

create or replace function public.temporada_actual()
returns text
language sql
stable
set search_path = public
as $$ select to_char(now() at time zone 'America/Bogota', 'YYYY-MM') $$;

create or replace function public.anotar_rp_temporada()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.rp is distinct from old.rp then
    insert into public.temporadas_ranked as t (usuario_id, temporada, rp_max)
    values (new.usuario_id, public.temporada_actual(), greatest(0, coalesce(new.rp, 0)))
    on conflict (usuario_id, temporada) do update
      set rp_max = greatest(t.rp_max, excluded.rp_max);
  end if;
  return new;
end $$;

drop trigger if exists anotar_rp_temporada on public.progreso_juegos;
create trigger anotar_rp_temporada
  after insert or update of rp on public.progreso_juegos
  for each row execute function public.anotar_rp_temporada();

create or replace function public.reclamar_recompensas_temporada()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  t record;
  v_liga text;
  v_diamanticos integer := 0;
  v_items text[] := array[]::text[];
  v_temporadas jsonb := '[]'::jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  for t in
    select * from public.temporadas_ranked
     where usuario_id = v_uid and reclamada_en is null and temporada < public.temporada_actual()
     order by temporada
     for update
  loop
    v_liga := public.rango_por_rp(t.rp_max);
    v_diamanticos := v_diamanticos + case v_liga
      when 'Bronce' then 5 when 'Plata' then 15 when 'Oro' then 30 when 'Platino' then 50 else 80 end;
    if v_liga in ('Platino', 'Diamante') then
      v_items := array_append(v_items, 'titulo-temporada-elite'::text);
    end if;
    if v_liga = 'Diamante' then
      v_items := array_append(v_items, 'titulo-temporada-diamante'::text);
      v_items := array_append(v_items, 'marco-campeon'::text);
    end if;
    update public.temporadas_ranked set reclamada_en = now()
     where usuario_id = v_uid and temporada = t.temporada;
    v_temporadas := v_temporadas || jsonb_build_object('temporada', t.temporada, 'liga', v_liga);
  end loop;

  if v_diamanticos > 0 then
    update public.perfiles set diamanticos = diamanticos + v_diamanticos where id = v_uid;
  end if;
  if array_length(v_items, 1) > 0 then
    insert into public.inventario_items (usuario_id, item_id)
    select v_uid, i from unnest(v_items) i
    on conflict do nothing;
  end if;

  return jsonb_build_object(
    'temporadas', v_temporadas,
    'diamanticos', v_diamanticos,
    'items', to_jsonb(v_items)
  );
end $$;

-- Todo lo que necesita la página de ranked en una sola llamada.
create or replace function public.panel_ranked()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_grado smallint;
  v_historial jsonb;
  v_ligas jsonb;
  v_temporada jsonb;
  v_por_reclamar boolean;
  v_rp_max integer;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  perform public.limpiar_duelos_ranked();
  select grado into v_grado from public.perfiles where id = v_uid;

  select coalesce(jsonb_agg(public.vista_duelo_ranked(id, v_uid) order by creado_en desc), '[]'::jsonb)
    into v_historial
    from (
      select id, creado_en from public.duelos_ranked
       where (jugador_a = v_uid or jugador_b = v_uid) and estado <> 'cancelado'
       order by creado_en desc
       limit 12
    ) h;

  select coalesce(jsonb_object_agg(liga, n), '{}'::jsonb) into v_ligas
    from (
      select public.rango_por_rp(coalesce(pj.rp, 0)) as liga, count(*) as n
        from public.perfiles p
        join public.progreso_juegos pj on pj.usuario_id = p.id
       where p.rol = 'estudiante' and p.acceso_activo is not false
         and (v_grado is null or p.grado = v_grado)
       group by 1
    ) l;

  select rp_max into v_rp_max from public.temporadas_ranked
   where usuario_id = v_uid and temporada = public.temporada_actual();
  select exists (
    select 1 from public.temporadas_ranked
     where usuario_id = v_uid and reclamada_en is null and temporada < public.temporada_actual()
  ) into v_por_reclamar;

  v_temporada := jsonb_build_object(
    'id', public.temporada_actual(),
    'termina', (date_trunc('month', now() at time zone 'America/Bogota') + interval '1 month')::date,
    'rp_max', coalesce(v_rp_max, 0),
    'por_reclamar', v_por_reclamar
  );

  return jsonb_build_object(
    'historial', v_historial,
    'ligas', v_ligas,
    'alcance_ligas', case when v_grado is null then 'colegio' else 'grado' end,
    'temporada', v_temporada
  );
end $$;

-- ─────────────────────────────────────────────────────────────
-- 5. Nuevos cosméticos y recompensas de temporada
-- ─────────────────────────────────────────────────────────────
insert into public.catalogo_tienda (id, nombre, categoria, precio, consumible, slot, racha_requerida, en_venta) values
  ('marco-laurel',              'Corona de laurel',              'marco',  60,  false, 'marco',  null, true),
  ('marco-neon',                'Marco neón',                    'marco',  75,  false, 'marco',  null, true),
  ('marco-cristal',             'Marco cristal',                 'marco',  120, false, 'marco',  null, true),
  ('marco-estelar',             'Órbita estelar',                'marco',  160, false, 'marco',  null, true),
  ('fondo-cuaderno',            'Hoja de cuaderno',              'fondo',  35,  false, 'fondo',  null, true),
  ('fondo-confeti',             'Confeti',                       'fondo',  70,  false, 'fondo',  null, true),
  ('fondo-noche',               'Noche estrellada',              'fondo',  95,  false, 'fondo',  null, true),
  ('fondo-aurora',              'Aurora',                        'fondo',  130, false, 'fondo',  null, true),
  ('titulo-cazador',            'Título: Cazador de errores',    'titulo', 40,  false, 'titulo', null, true),
  ('titulo-oido',               'Título: Oído de águila',        'titulo', 55,  false, 'titulo', null, true),
  ('titulo-pluma',              'Título: Pluma veloz',           'titulo', 70,  false, 'titulo', null, true),
  ('titulo-poliglota',          'Título: Políglota en camino',   'titulo', 120, false, 'titulo', null, true),
  ('titulo-temporada-elite',    'Élite de temporada',            'titulo', 0,   false, 'titulo', null, false),
  ('titulo-temporada-diamante', 'Diamante de temporada',         'titulo', 0,   false, 'titulo', null, false),
  ('marco-campeon',             'Marco de campeón',              'marco',  0,   false, 'marco',  null, false)
on conflict (id) do update
  set nombre = excluded.nombre,
      categoria = excluded.categoria,
      precio = excluded.precio,
      consumible = excluded.consumible,
      slot = excluded.slot,
      racha_requerida = excluded.racha_requerida,
      en_venta = excluded.en_venta;

-- ─────────────────────────────────────────────────────────────
-- 6. Permisos: solo usuarios con sesión; los auxiliares quedan internos
-- ─────────────────────────────────────────────────────────────
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.mis_preferencias()',
    'public.guardar_preferencias(jsonb)',
    'public.registrar_respuesta_practica(text, text, boolean)',
    'public.resumen_practica()',
    'public.buscar_duelo_ranked()',
    'public.crear_sala_ranked()',
    'public.unirse_sala_ranked(text)',
    'public.estado_duelo_ranked(uuid)',
    'public.responder_duelo_ranked(uuid, integer, boolean, integer)',
    'public.abandonar_duelo_ranked(uuid)',
    'public.aplicar_resultado_duelo(uuid)',
    'public.registrar_duelo_bot_ranked(text, integer, integer, integer, integer, integer, integer)',
    'public.reclamar_recompensas_temporada()',
    'public.panel_ranked()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;

  foreach f in array array[
    'public.vista_duelo_ranked(uuid, uuid)',
    'public.cerrar_duelo_ranked(uuid, text)',
    'public.limpiar_duelos_ranked()',
    'public.anotar_rp_temporada()'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
