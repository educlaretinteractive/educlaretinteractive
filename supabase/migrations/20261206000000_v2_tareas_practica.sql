-- Tareas de práctica: el docente arma una tarea con ejercicios del banco de Práctica
-- (listening, reading, writing, speaking, gramática) y la asigna a un salón, a un grado
-- o a estudiantes concretos. Migración aditiva: solo crea tablas y funciones nuevas.

-- ─────────────────────────────────────────────────────────────
-- 1. Tablas
-- ─────────────────────────────────────────────────────────────
create table if not exists public.tareas_practica (
  id uuid primary key default gen_random_uuid(),
  docente_id uuid not null references public.perfiles (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 3 and 90),
  instrucciones text not null default '' check (char_length(instrucciones) <= 600),
  -- [{"habilidad": "listening", "item": "l:sig:e1v3"}, ...] en el orden elegido.
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 60),
  meta integer not null check (meta >= 1),
  fecha_limite timestamptz not null,
  destino text not null check (destino in ('salon', 'grado', 'estudiantes')),
  salon_id uuid references public.salones (id) on delete cascade,
  grado smallint check (grado between 1 and 11),
  estudiantes uuid[] not null default '{}',
  archivada boolean not null default false,
  creado_en timestamptz not null default now(),
  check (meta <= jsonb_array_length(items)),
  check (
    (destino = 'salon' and salon_id is not null)
    or (destino = 'grado' and grado is not null)
    or (destino = 'estudiantes' and cardinality(estudiantes) between 1 and 200)
  )
);
create index if not exists tareas_practica_docente_idx on public.tareas_practica (docente_id, creado_en desc);
create index if not exists tareas_practica_salon_idx on public.tareas_practica (salon_id) where not archivada;
create index if not exists tareas_practica_grado_idx on public.tareas_practica (grado) where not archivada;
create index if not exists tareas_practica_estudiantes_idx on public.tareas_practica using gin (estudiantes);
alter table public.tareas_practica enable row level security;

create table if not exists public.tareas_practica_respuestas (
  tarea_id uuid not null references public.tareas_practica (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  habilidad text not null check (habilidad in ('listening', 'reading', 'writing', 'speaking', 'gramatica')),
  item_id text not null check (item_id ~ '^[a-z0-9:_-]{3,60}$'),
  correcta boolean not null,
  intentos integer not null default 1 check (intentos >= 1),
  actualizado_en timestamptz not null default now(),
  primary key (tarea_id, usuario_id, habilidad, item_id)
);
create index if not exists tareas_practica_respuestas_usuario_idx on public.tareas_practica_respuestas (usuario_id);
alter table public.tareas_practica_respuestas enable row level security;

drop policy if exists "respuestas de tarea propias (lectura)" on public.tareas_practica_respuestas;
create policy "respuestas de tarea propias (lectura)" on public.tareas_practica_respuestas
  for select using (usuario_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- 2. Permisos del docente
-- ─────────────────────────────────────────────────────────────

-- Salones que el docente puede usar como destino (todos si es administrador).
create or replace function public.salones_de_docente(p_uid uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select s.id from public.salones s
   where exists (select 1 from public.perfiles p where p.id = p_uid and p.rol = 'admin')
      or exists (select 1 from public.salon_profesores sp where sp.salon_id = s.id and sp.profesor_id = p_uid)
$$;

-- ¿La tarea le toca a este estudiante?
create or replace function public.tarea_es_para(t public.tareas_practica, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not t.archivada and exists (
    select 1 from public.perfiles p
     where p.id = p_uid and p.rol = 'estudiante' and p.acceso_activo is not false
       and (
         (t.destino = 'salon' and p.salon_id = t.salon_id)
         or (t.destino = 'grado' and p.grado = t.grado)
         or (t.destino = 'estudiantes' and p.id = any (t.estudiantes))
       )
  )
$$;

-- Estudiantes a quienes llega la tarea.
create or replace function public.destinatarios_tarea(t public.tareas_practica)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id from public.perfiles p
   where p.rol = 'estudiante' and p.acceso_activo is not false
     and (
       (t.destino = 'salon' and p.salon_id = t.salon_id)
       or (t.destino = 'grado' and p.grado = t.grado)
       or (t.destino = 'estudiantes' and p.id = any (t.estudiantes))
     )
$$;

-- ─────────────────────────────────────────────────────────────
-- 3. Docente: opciones de destino, crear, listar y archivar
-- ─────────────────────────────────────────────────────────────

-- Salones del docente con sus estudiantes, para elegir el destino.
create or replace function public.opciones_destino_tareas()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not public.es_docente() then raise exception 'Solo los docentes pueden asignar tareas'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', s.id,
             'grado', s.grado,
             'letra', s.letra,
             'nombre', s.nombre,
             'estudiantes', coalesce((
               select jsonb_agg(jsonb_build_object('id', p.id, 'nombre', p.nombre_completo) order by p.nombre_completo)
                 from public.perfiles p
                where p.salon_id = s.id and p.rol = 'estudiante' and p.acceso_activo is not false
             ), '[]'::jsonb)
           ) order by s.grado, s.letra)
      from public.salones s
     where s.id in (select public.salones_de_docente(v_uid))
  ), '[]'::jsonb);
end $$;

create or replace function public.crear_tarea_practica(
  p_titulo text,
  p_instrucciones text,
  p_items jsonb,
  p_meta integer,
  p_fecha_limite timestamptz,
  p_destino text,
  p_salon uuid default null,
  p_grado smallint default null,
  p_estudiantes uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_items jsonb;
  v_total integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not public.es_docente() then raise exception 'Solo los docentes pueden asignar tareas'; end if;

  if p_titulo is null or char_length(btrim(p_titulo)) < 3 then
    raise exception 'Escribe un título de al menos 3 letras';
  end if;
  if p_fecha_limite is null or p_fecha_limite <= now() then
    raise exception 'La fecha límite debe ser futura';
  end if;
  if p_fecha_limite > now() + interval '180 days' then
    raise exception 'La fecha límite no puede pasar de 6 meses';
  end if;

  -- Ejercicios: válidos, sin repetir, en el orden elegido.
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Elige al menos un ejercicio';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('habilidad', habilidad, 'item', item) order by orden), '[]'::jsonb)
    into v_items
    from (
      select distinct on (e ->> 'habilidad', e ->> 'item')
             e ->> 'habilidad' as habilidad, e ->> 'item' as item, o as orden
        from jsonb_array_elements(p_items) with ordinality as x (e, o)
       order by e ->> 'habilidad', e ->> 'item', o
    ) d
   where habilidad in ('listening', 'reading', 'writing', 'speaking', 'gramatica')
     and item ~ '^[a-z0-9:_-]{3,60}$';
  v_total := jsonb_array_length(v_items);
  if v_total = 0 or v_total <> jsonb_array_length(p_items) then
    raise exception 'Hay ejercicios repetidos o no válidos en la tarea';
  end if;
  if v_total > 60 then raise exception 'Una tarea admite hasta 60 ejercicios'; end if;
  if p_meta is null or p_meta < 1 or p_meta > v_total then
    raise exception 'La meta debe estar entre 1 y el número de ejercicios';
  end if;

  -- Destino: solo salones, grados o estudiantes del docente.
  if p_destino = 'salon' then
    if p_salon is null or p_salon not in (select public.salones_de_docente(v_uid)) then
      raise exception 'Ese salón no está entre los tuyos';
    end if;
  elsif p_destino = 'grado' then
    if p_grado is null or not exists (
      select 1 from public.salones s where s.grado = p_grado and s.id in (select public.salones_de_docente(v_uid))
    ) then
      raise exception 'No tienes salones de ese grado';
    end if;
  elsif p_destino = 'estudiantes' then
    if p_estudiantes is null or cardinality(p_estudiantes) = 0 then
      raise exception 'Elige al menos un estudiante';
    end if;
    if exists (
      select 1 from unnest(p_estudiantes) as u (id)
       where not exists (
         select 1 from public.perfiles p
          where p.id = u.id and p.rol = 'estudiante'
            and p.salon_id in (select public.salones_de_docente(v_uid))
       )
    ) then
      raise exception 'Algún estudiante no está en tus salones';
    end if;
  else
    raise exception 'Elige a quién va la tarea';
  end if;

  insert into public.tareas_practica (
    docente_id, titulo, instrucciones, items, meta, fecha_limite, destino, salon_id, grado, estudiantes
  ) values (
    v_uid, btrim(p_titulo), left(coalesce(btrim(p_instrucciones), ''), 600), v_items, p_meta, p_fecha_limite,
    p_destino,
    case when p_destino = 'salon' then p_salon end,
    case when p_destino = 'grado' then p_grado end,
    case when p_destino = 'estudiantes' then (select array_agg(distinct x) from unnest(p_estudiantes) x) else '{}' end
  )
  returning id into v_id;
  return v_id;
end $$;

-- Tareas del docente con el avance de cada estudiante.
create or replace function public.tareas_docente()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not public.es_docente() then raise exception 'Solo los docentes pueden ver sus tareas'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', t.id,
             'titulo', t.titulo,
             'instrucciones', t.instrucciones,
             'items', t.items,
             'meta', t.meta,
             'fecha_limite', t.fecha_limite,
             'destino', t.destino,
             'salon', (select jsonb_build_object('grado', s.grado, 'letra', s.letra) from public.salones s where s.id = t.salon_id),
             'grado', t.grado,
             'creado_en', t.creado_en,
             'estudiantes', coalesce((
               select jsonb_agg(jsonb_build_object(
                        'id', p.id,
                        'nombre', p.nombre_completo,
                        'correctas', coalesce(r.correctas, 0),
                        'respondidas', coalesce(r.respondidas, 0),
                        'ultima', r.ultima
                      ) order by coalesce(r.correctas, 0) desc, p.nombre_completo)
                 from public.destinatarios_tarea(t) d (id)
                 join public.perfiles p on p.id = d.id
                 left join lateral (
                   select count(*) filter (where tr.correcta) as correctas, count(*) as respondidas,
                          max(tr.actualizado_en) as ultima
                     from public.tareas_practica_respuestas tr
                    where tr.tarea_id = t.id and tr.usuario_id = p.id
                 ) r on true
             ), '[]'::jsonb)
           ) order by t.fecha_limite desc)
      from public.tareas_practica t
     where t.docente_id = v_uid and not t.archivada
  ), '[]'::jsonb);
end $$;

create or replace function public.archivar_tarea_practica(p_tarea uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  update public.tareas_practica set archivada = true
   where id = p_tarea and (docente_id = v_uid or public.es_admin());
  if not found then raise exception 'Esa tarea no existe o no es tuya'; end if;
end $$;

-- ─────────────────────────────────────────────────────────────
-- 4. Estudiante: mis tareas, una tarea y responder
-- ─────────────────────────────────────────────────────────────

create or replace function public.vista_tarea_estudiante(t public.tareas_practica, p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', t.id,
    'titulo', t.titulo,
    'instrucciones', t.instrucciones,
    'items', t.items,
    'meta', t.meta,
    'fecha_limite', t.fecha_limite,
    'creado_en', t.creado_en,
    'docente', public.nombre_corto(d.nombre_completo),
    'respuestas', coalesce((
      select jsonb_agg(jsonb_build_object('habilidad', r.habilidad, 'item', r.item_id, 'correcta', r.correcta))
        from public.tareas_practica_respuestas r
       where r.tarea_id = t.id and r.usuario_id = p_uid
    ), '[]'::jsonb)
  )
  from public.perfiles d
  where d.id = t.docente_id
$$;

create or replace function public.mis_tareas_practica()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  return coalesce((
    select jsonb_agg(public.vista_tarea_estudiante(t, v_uid) order by t.fecha_limite)
      from public.tareas_practica t
     where public.tarea_es_para(t, v_uid)
       and t.fecha_limite > now() - interval '30 days'
  ), '[]'::jsonb);
end $$;

create or replace function public.mi_tarea_practica(p_tarea uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  t public.tareas_practica;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into t from public.tareas_practica where id = p_tarea;
  if not found or not public.tarea_es_para(t, v_uid) then
    raise exception 'Esa tarea no existe o no es para ti';
  end if;
  return public.vista_tarea_estudiante(t, v_uid);
end $$;

-- Guarda la respuesta en la tarea y en la práctica general del estudiante.
create or replace function public.responder_tarea_practica(
  p_tarea uuid,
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
  t public.tareas_practica;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into t from public.tareas_practica where id = p_tarea;
  if not found or not public.tarea_es_para(t, v_uid) then
    raise exception 'Esa tarea no existe o no es para ti';
  end if;
  if p_correcta is null or not exists (
    select 1 from jsonb_array_elements(t.items) e
     where e ->> 'habilidad' = p_habilidad and e ->> 'item' = p_item_id
  ) then
    raise exception 'Ese ejercicio no es parte de la tarea';
  end if;

  -- Un acierto no se pierde: si ya lo resolvió bien, un fallo posterior no lo borra.
  insert into public.tareas_practica_respuestas as r (tarea_id, usuario_id, habilidad, item_id, correcta)
  values (p_tarea, v_uid, p_habilidad, p_item_id, p_correcta)
  on conflict (tarea_id, usuario_id, habilidad, item_id) do update
    set correcta = r.correcta or excluded.correcta,
        intentos = r.intentos + 1,
        actualizado_en = now();

  perform public.registrar_respuesta_practica(p_habilidad, p_item_id, p_correcta);
end $$;

-- ─────────────────────────────────────────────────────────────
-- 5. Permisos de ejecución: solo usuarios con sesión
-- ─────────────────────────────────────────────────────────────
revoke execute on function public.salones_de_docente(uuid) from public, anon, authenticated;
revoke execute on function public.tarea_es_para(public.tareas_practica, uuid) from public, anon, authenticated;
revoke execute on function public.destinatarios_tarea(public.tareas_practica) from public, anon, authenticated;
revoke execute on function public.vista_tarea_estudiante(public.tareas_practica, uuid) from public, anon, authenticated;

revoke execute on function public.opciones_destino_tareas() from public, anon;
revoke execute on function public.crear_tarea_practica(text, text, jsonb, integer, timestamptz, text, uuid, smallint, uuid[]) from public, anon;
revoke execute on function public.tareas_docente() from public, anon;
revoke execute on function public.archivar_tarea_practica(uuid) from public, anon;
revoke execute on function public.mis_tareas_practica() from public, anon;
revoke execute on function public.mi_tarea_practica(uuid) from public, anon;
revoke execute on function public.responder_tarea_practica(uuid, text, text, boolean) from public, anon;

grant execute on function public.opciones_destino_tareas() to authenticated;
grant execute on function public.crear_tarea_practica(text, text, jsonb, integer, timestamptz, text, uuid, smallint, uuid[]) to authenticated;
grant execute on function public.tareas_docente() to authenticated;
grant execute on function public.archivar_tarea_practica(uuid) to authenticated;
grant execute on function public.mis_tareas_practica() to authenticated;
grant execute on function public.mi_tarea_practica(uuid) to authenticated;
grant execute on function public.responder_tarea_practica(uuid, text, text, boolean) to authenticated;
