-- ============================================================================
-- EduClaret Interactive · Salones, códigos únicos y control docente
-- ============================================================================
-- Ejecutar DESPUÉS de supabase/setup.sql en el SQL Editor de Supabase.
-- Es idempotente: se puede volver a ejecutar sin duplicar salones ni códigos.
-- No modifica tablas, RPC ni políticas existentes; solo añade lo nuevo y
-- reemplaza es_docente() / handle_new_user() para adaptarlos a los salones.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Catálogo de salones (grados 1–11, secciones A–E)
-- ----------------------------------------------------------------------------
create table if not exists public.salones (
  id uuid primary key default gen_random_uuid(),
  grado smallint not null check (grado between 1 and 11),
  letra text not null check (letra in ('A', 'B', 'C', 'D', 'E')),
  nombre text not null,
  anio_cohorte integer,
  creado_en timestamptz not null default now(),
  constraint salones_grado_letra_uk unique (grado, letra)
);

insert into public.salones (grado, letra, nombre)
select g, s.letra, g::text || s.letra
from generate_series(1, 11) as g
cross join (values ('A'), ('B'), ('C'), ('D'), ('E')) as s(letra)
on conflict (grado, letra) do nothing;

create table if not exists public.salon_profesores (
  salon_id uuid not null references public.salones(id) on delete cascade,
  profesor_id uuid not null references public.perfiles(id) on delete cascade,
  asignado_en timestamptz not null default now(),
  primary key (salon_id, profesor_id)
);

-- ----------------------------------------------------------------------------
-- 2. Códigos únicos por estudiante
--    Alfabeto sin I, O, 0 ni 1 para evitar confusiones al entregarlos en papel.
-- ----------------------------------------------------------------------------
create table if not exists public.codigos_acceso (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  salon_id uuid not null references public.salones(id) on delete restrict,
  estado text not null default 'disponible'
    check (estado in ('disponible', 'usado', 'revocado', 'expirado')),
  nombre_estudiante text,
  correo_referencia text,
  nota text,
  creado_por uuid references public.perfiles(id) on delete set null,
  creado_en timestamptz not null default now(),
  expira_en timestamptz,
  usado_por uuid references auth.users(id) on delete set null,
  usado_en timestamptz,
  revocado_en timestamptz,
  constraint codigos_acceso_formato_ck
    check (codigo ~ '^CLR-(?:[1-9]|1[01])[A-E]-[A-HJ-NP-Z2-9]{5}$')
);

create index if not exists codigos_acceso_salon_idx
  on public.codigos_acceso (salon_id, estado);
create index if not exists codigos_acceso_estado_idx
  on public.codigos_acceso (estado);

-- Historial de vinculaciones: permite auditar cambios de salón sin borrar el
-- rastro del código anterior.
create table if not exists public.historial_cambios_salon (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  salon_anterior text,
  salon_nuevo text not null,
  codigo_anterior text,
  codigo_nuevo text not null,
  cambiado_en timestamptz not null default now()
);

create index if not exists historial_cambios_salon_usuario_idx
  on public.historial_cambios_salon (usuario_id, cambiado_en desc);

-- Columnas nuevas en perfiles. El default true conserva el acceso de las
-- cuentas ya existentes (cuentas de prueba/docente) sin exigirles un código.
alter table public.perfiles add column if not exists grado smallint;
alter table public.perfiles add column if not exists seccion text;
alter table public.perfiles add column if not exists salon_id uuid;
alter table public.perfiles add column if not exists codigo_acceso_id uuid;
alter table public.perfiles add column if not exists acceso_activo boolean not null default true;

create index if not exists perfiles_codigo_acceso_idx
  on public.perfiles (codigo_acceso_id);

alter table public.perfiles drop constraint if exists perfiles_grado_ck;
alter table public.perfiles add constraint perfiles_grado_ck
  check (grado is null or grado between 1 and 11);
alter table public.perfiles drop constraint if exists perfiles_seccion_ck;
alter table public.perfiles add constraint perfiles_seccion_ck
  check (seccion is null or seccion in ('A', 'B', 'C', 'D', 'E'));

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'perfiles_salon_id_fkey'
      and conrelid = 'public.perfiles'::regclass
  ) then
    alter table public.perfiles add constraint perfiles_salon_id_fkey
      foreign key (salon_id) references public.salones(id) on delete set null;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'perfiles_codigo_acceso_id_fkey'
      and conrelid = 'public.perfiles'::regclass
  ) then
    alter table public.perfiles add constraint perfiles_codigo_acceso_id_fkey
      foreign key (codigo_acceso_id) references public.codigos_acceso(id) on delete set null;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3. Roles: docente y administrador pueden gestionar salones.
-- ----------------------------------------------------------------------------
create or replace function public.es_docente()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol in ('docente', 'admin')
  );
$$;

create or replace function public.es_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'admin'
  );
$$;

-- Un docente puede adscribirse a uno o varios salones. Un administrador puede
-- adscribir a cualquier docente; así un salón siempre tiene al menos un
-- responsable y puede tener varios.
create or replace function public.asignarme_salon(p_grado integer, p_letra text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_salon public.salones%rowtype;
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;
  if p_grado is null or p_grado not between 1 and 11 then
    raise exception 'El grado debe estar entre 1 y 11.';
  end if;
  if upper(btrim(p_letra)) not in ('A', 'B', 'C', 'D', 'E') then
    raise exception 'La sección debe ser A, B, C, D o E.';
  end if;

  select * into v_salon
  from public.salones
  where grado = p_grado and letra = upper(btrim(p_letra));
  if not found then
    raise exception 'No existe ese salón.';
  end if;

  insert into public.salon_profesores (salon_id, profesor_id)
  values (v_salon.id, auth.uid())
  on conflict do nothing;

  return true;
end $$;

create or replace function public.asignar_profesor_salon(
  p_grado integer,
  p_letra text,
  p_correo_profesor text
)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_salon public.salones%rowtype;
  v_profesor_id uuid;
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede asignar docentes.';
  end if;

  select * into v_salon
  from public.salones
  where grado = p_grado and letra = upper(btrim(p_letra));
  if not found then
    raise exception 'No existe ese salón.';
  end if;

  select u.id into v_profesor_id
  from auth.users u
  join public.perfiles p on p.id = u.id
  where lower(u.email) = lower(btrim(p_correo_profesor))
    and p.rol in ('docente', 'admin');
  if not found then
    raise exception 'No encontramos una cuenta de docente con ese correo.';
  end if;

  insert into public.salon_profesores (salon_id, profesor_id)
  values (v_salon.id, v_profesor_id)
  on conflict do nothing;

  return true;
end $$;

create or replace function public.listar_profesores_salon(p_grado integer, p_letra text)
returns table (
  codigo_anonimo text,
  nombre_completo text,
  correo text,
  asignado_en timestamptz
) language plpgsql security definer stable set search_path = public as $$
declare
  v_letra text := upper(btrim(p_letra));
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  return query
  select
    p.codigo_anonimo,
    p.nombre_completo,
    u.email::text,
    sp.asignado_en
  from public.salon_profesores sp
  join public.salones s on s.id = sp.salon_id
  join public.perfiles p on p.id = sp.profesor_id
  left join auth.users u on u.id = p.id
  where s.grado = p_grado and s.letra = v_letra
  order by sp.asignado_en;
end $$;

-- ----------------------------------------------------------------------------
-- 4. Generación de códigos legibles y únicos.
-- ----------------------------------------------------------------------------
create or replace function public.nuevo_codigo_acceso(p_grado integer, p_letra text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_alfabeto text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_sufijo text := '';
  v_codigo text;
  v_i integer;
begin
  loop
    v_sufijo := '';
    for v_i in 1..5 loop
      v_sufijo := v_sufijo || substr(
        v_alfabeto,
        1 + floor(random() * length(v_alfabeto))::integer,
        1
      );
    end loop;
    v_codigo := 'CLR-' || p_grado::text || upper(p_letra) || '-' || v_sufijo;
    exit when not exists (
      select 1 from public.codigos_acceso where codigo = v_codigo
    );
  end loop;
  return v_codigo;
end $$;

-- ----------------------------------------------------------------------------
-- 5. Validación pública (anon): solo confirma salón y disponibilidad.
--    Nunca devuelve nombre, correo ni datos de otros estudiantes.
-- ----------------------------------------------------------------------------
create or replace function public.validar_codigo_acceso(p_codigo text)
returns table (
  valido boolean,
  grado smallint,
  letra text,
  salon text,
  mensaje text
) language plpgsql security definer stable set search_path = public as $$
declare
  v_codigo text := upper(btrim(coalesce(p_codigo, '')));
  v_fila public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
begin
  select * into v_fila
  from public.codigos_acceso
  where codigo = v_codigo;

  if not found then
    return query select
      false, null::smallint, null::text, null::text,
      'No encontramos ese código. Revísalo y cópialo tal como te lo entregó tu docente.'::text;
    return;
  end if;

  select * into v_salon from public.salones where id = v_fila.salon_id;

  if v_fila.estado = 'usado' then
    return query select
      false, null::smallint, null::text, null::text,
      'Ese código ya fue activado por otra cuenta. Pide uno nuevo a tu docente.'::text;
    return;
  elsif v_fila.estado = 'revocado' then
    return query select
      false, null::smallint, null::text, null::text,
      'Ese código fue revocado. Pide uno nuevo a tu docente.'::text;
    return;
  elsif v_fila.estado = 'expirado'
     or (v_fila.expira_en is not null and v_fila.expira_en < now()) then
    return query select
      false, null::smallint, null::text, null::text,
      'Ese código venció. Pide uno nuevo a tu docente.'::text;
    return;
  end if;

  return query select
    true,
    v_salon.grado,
    v_salon.letra,
    v_salon.grado::text || v_salon.letra,
    ('Salón detectado: Grado ' || v_salon.grado::text || ' · Sección ' || v_salon.letra)::text;
end $$;

-- ----------------------------------------------------------------------------
-- 6. Alta de estudiantes: exige un código disponible y lo consume en la misma
--    transacción. Si el código no sirve, la creación de la cuenta se cancela.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_codigo text := upper(btrim(coalesce(new.raw_user_meta_data->>'codigo_acceso', '')));
  v_item public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
  v_numero integer;
  v_prefijo text;
begin
  -- Las cuentas de personal se crean desde Supabase Auth con metadata
  -- {"rol": "docente"} o {"rol": "admin"}; no consumen códigos de estudiantes.
  if lower(coalesce(new.raw_user_meta_data->>'rol', '')) in ('docente', 'admin') then
    insert into public.perfiles (
      id, codigo_anonimo, nombre_completo, rol, acceso_activo
    ) values (
      new.id,
      'DOC-' || upper(replace(substring(new.id::text from 1 for 8), '-', '')),
      coalesce(nullif(trim(new.raw_user_meta_data->>'nombre_completo'), ''), 'Docente'),
      lower(new.raw_user_meta_data->>'rol'),
      true
    );
    return new;
  end if;

  if v_codigo = '' then
    raise exception 'Código de acceso obligatorio';
  end if;

  select * into v_item
  from public.codigos_acceso
  where codigo = v_codigo
  for update;

  if not found then
    raise exception 'Código de acceso no encontrado';
  end if;

  if v_item.estado <> 'disponible'
     or (v_item.expira_en is not null and v_item.expira_en < now()) then
    raise exception 'Código de acceso no disponible';
  end if;

  select * into v_salon from public.salones where id = v_item.salon_id;

  update public.codigos_acceso
  set estado = 'usado', usado_por = new.id, usado_en = now()
  where id = v_item.id and estado = 'disponible';

  if not found then
    raise exception 'Código de acceso no disponible';
  end if;

  v_prefijo := 'EST-' || v_salon.grado::text || v_salon.letra || '-';
  perform pg_advisory_xact_lock(hashtext(v_prefijo));

  select coalesce(
    max(substring(codigo_anonimo from '([0-9]+)$')::integer), 0
  ) + 1
  into v_numero
  from public.perfiles
  where codigo_anonimo like v_prefijo || '%';

  insert into public.perfiles (
    id, codigo_anonimo, nombre_completo, rol,
    grado, seccion, salon_id, codigo_acceso_id, acceso_activo
  ) values (
    new.id,
    v_prefijo || lpad(v_numero::text, 2, '0'),
    coalesce(nullif(trim(new.raw_user_meta_data->>'nombre_completo'), ''), 'Estudiante'),
    'estudiante',
    v_salon.grado,
    v_salon.letra,
    v_salon.id,
    v_item.id,
    true
  );

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 7. Activación posterior (cuentas creadas antes de la migración o sin código).
-- ----------------------------------------------------------------------------
create or replace function public.activar_codigo_para_usuario(p_codigo text)
returns table (grado smallint, letra text, salon text, codigo text, cambio boolean)
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_codigo text := upper(btrim(coalesce(p_codigo, '')));
  v_item public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
  v_perfil public.perfiles%rowtype;
  v_codigo_anterior text;
  v_salon_anterior text;
  v_prefijo text;
  v_numero integer;
  v_cambio boolean := false;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para activar tu código.';
  end if;

  select * into v_perfil from public.perfiles where id = v_uid;
  if not found then
    raise exception 'No encontramos tu perfil. Vuelve a entrar a la aplicación.';
  end if;

  select * into v_item
  from public.codigos_acceso
  where codigo = v_codigo
  for update;

  if not found then
    raise exception 'No encontramos ese código.';
  end if;

  if v_item.estado <> 'disponible'
     or (v_item.expira_en is not null and v_item.expira_en < now()) then
    raise exception 'Ese código no está disponible.';
  end if;

  select * into v_salon from public.salones where id = v_item.salon_id;

  -- Si la cuenta ya tenía otro código, se invalida y queda registrado el cambio.
  if v_perfil.codigo_acceso_id is not null
     and v_perfil.codigo_acceso_id <> v_item.id then
    v_cambio := true;
    select codigo into v_codigo_anterior
    from public.codigos_acceso
    where id = v_perfil.codigo_acceso_id;
    select grado::text || letra into v_salon_anterior
    from public.salones
    where id = v_perfil.salon_id;

    update public.codigos_acceso
    set estado = 'revocado', revocado_en = now()
    where id = v_perfil.codigo_acceso_id
      and usado_por = v_uid
      and estado = 'usado';

    insert into public.historial_cambios_salon (
      usuario_id, salon_anterior, salon_nuevo, codigo_anterior, codigo_nuevo
    ) values (
      v_uid,
      v_salon_anterior,
      v_salon.grado::text || v_salon.letra,
      v_codigo_anterior,
      v_item.codigo
    );
  end if;

  update public.codigos_acceso
  set estado = 'usado', usado_por = v_uid, usado_en = now()
  where id = v_item.id and estado = 'disponible';

  if not found then
    raise exception 'Ese código ya fue usado.';
  end if;

  v_prefijo := 'EST-' || v_salon.grado::text || v_salon.letra || '-';
  perform pg_advisory_xact_lock(hashtext(v_prefijo));

  select coalesce(
    max(substring(codigo_anonimo from '([0-9]+)$')::integer), 0
  ) + 1
  into v_numero
  from public.perfiles
  where codigo_anonimo like v_prefijo || '%';

  update public.perfiles
  set grado = v_salon.grado,
      seccion = v_salon.letra,
      salon_id = v_salon.id,
      codigo_anonimo = v_prefijo || lpad(v_numero::text, 2, '0'),
      codigo_acceso_id = v_item.id,
      acceso_activo = true
  where id = v_uid;

  return query select
    v_salon.grado,
    v_salon.letra,
    v_salon.grado::text || v_salon.letra,
    v_item.codigo,
    v_cambio;
end $$;

create or replace function public.historial_cambios_usuario()
returns table (
  salon_anterior text,
  salon_nuevo text,
  codigo_nuevo text,
  cambiado_en timestamptz
) language plpgsql security definer stable set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para ver tu historial.';
  end if;

  return query
  select h.salon_anterior, h.salon_nuevo, h.codigo_nuevo, h.cambiado_en
  from public.historial_cambios_salon h
  where h.usuario_id = v_uid
  order by h.cambiado_en desc
  limit 5;
end $$;

-- Datos del salón propio para la pestaña Configuración del estudiante.
create or replace function public.mi_salon_actual()
returns table (
  salon text,
  grado smallint,
  letra text,
  codigo text,
  acceso_activo boolean,
  profesores text
) language plpgsql security definer stable set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para ver tu salón.';
  end if;

  return query
  select
    s.grado::text || s.letra,
    s.grado,
    s.letra,
    c.codigo,
    p.acceso_activo,
    coalesce(
      string_agg(distinct pr.nombre_completo, ', ' order by pr.nombre_completo),
      'Sin docente asignado'
    )
  from public.perfiles p
  join public.salones s on s.id = p.salon_id
  left join public.codigos_acceso c on c.id = p.codigo_acceso_id
  left join public.salon_profesores sp on sp.salon_id = s.id
  left join public.perfiles pr on pr.id = sp.profesor_id
  where p.id = v_uid
  group by s.id, s.grado, s.letra, c.codigo, p.acceso_activo;
end $$;

-- ----------------------------------------------------------------------------
-- 8. Panel docente: resumen, generación, listado, revocación y regeneración.
-- ----------------------------------------------------------------------------
create or replace function public.resumen_salones_docente()
returns table (
  grado smallint,
  letra text,
  nombre text,
  total integer,
  disponibles integer,
  usados integer,
  revocados integer,
  inscritos integer,
  profesores integer
) language plpgsql security definer stable set search_path = public as $$
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  return query
  select
    s.grado,
    s.letra,
    s.nombre,
    count(distinct c.id)::integer,
    count(distinct c.id) filter (where c.estado = 'disponible')::integer,
    count(distinct c.id) filter (where c.estado = 'usado')::integer,
    count(distinct c.id) filter (where c.estado in ('revocado', 'expirado'))::integer,
    count(distinct p.id)::integer,
    count(distinct sp.profesor_id)::integer
  from public.salones s
  left join public.codigos_acceso c on c.salon_id = s.id
  left join public.perfiles p on p.salon_id = s.id and p.rol = 'estudiante'
  left join public.salon_profesores sp on sp.salon_id = s.id
  group by s.id, s.grado, s.letra, s.nombre
  order by s.grado, s.letra;
end $$;

create or replace function public.generar_codigos_acceso(
  p_grado integer,
  p_letra text,
  p_cantidad integer default 1,
  p_nombre_estudiante text default null,
  p_correo_referencia text default null,
  p_nota text default null
)
returns table (codigo text, salon text, estado text, nombre_estudiante text, creado_en timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_letra text := upper(btrim(p_letra));
  v_salon public.salones%rowtype;
  v_codigo text;
  v_i integer;
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;
  if p_grado is null or p_grado not between 1 and 11 then
    raise exception 'El grado debe estar entre 1 y 11.';
  end if;
  if v_letra not in ('A', 'B', 'C', 'D', 'E') then
    raise exception 'La sección debe ser A, B, C, D o E.';
  end if;
  if p_cantidad is null or p_cantidad not between 1 and 40 then
    raise exception 'Puedes generar entre 1 y 40 códigos a la vez.';
  end if;

  select * into v_salon
  from public.salones
  where grado = p_grado and letra = v_letra;

  if not found then
    raise exception 'No existe ese salón.';
  end if;

  perform pg_advisory_xact_lock(hashtext('codigos-' || p_grado::text || v_letra));

  for v_i in 1..p_cantidad loop
    v_codigo := public.nuevo_codigo_acceso(p_grado, v_letra);
    insert into public.codigos_acceso (
      codigo, salon_id, estado, nombre_estudiante, correo_referencia, nota, creado_por
    ) values (
      v_codigo, v_salon.id, 'disponible',
      nullif(btrim(coalesce(p_nombre_estudiante, '')), ''),
      nullif(btrim(coalesce(p_correo_referencia, '')), ''),
      nullif(btrim(coalesce(p_nota, '')), ''),
      auth.uid()
    );

    return query select
      v_codigo,
      v_salon.nombre,
      'disponible'::text,
      nullif(btrim(coalesce(p_nombre_estudiante, '')), ''),
      now();
  end loop;
end $$;

create or replace function public.listar_codigos_salon(p_grado integer, p_letra text)
returns table (
  id uuid,
  codigo text,
  estado text,
  nombre_estudiante text,
  correo_referencia text,
  nota text,
  creado_en timestamptz,
  usado_en timestamptz,
  nombre_usuario text,
  correo_usuario text,
  xp_total integer,
  nivel integer,
  racha_dias integer,
  ultima_practica date
) language plpgsql security definer stable set search_path = public as $$
declare
  v_letra text := upper(btrim(p_letra));
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  return query
  select
    c.id,
    c.codigo,
    c.estado,
    c.nombre_estudiante,
    c.correo_referencia,
    c.nota,
    c.creado_en,
    c.usado_en,
    pr.nombre_completo,
    u.email::text,
    pr.xp_total,
    pr.nivel,
    pr.racha_dias,
    pr.ultima_practica
  from public.codigos_acceso c
  join public.salones s on s.id = c.salon_id
  left join public.perfiles pr on pr.codigo_acceso_id = c.id
  left join auth.users u on u.id = c.usado_por
  where s.grado = p_grado and s.letra = v_letra
  order by c.creado_en desc, c.codigo;
end $$;

create or replace function public.revocar_codigo_acceso(
  p_id uuid,
  p_restringir_acceso boolean default false
)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_item public.codigos_acceso%rowtype;
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  select * into v_item from public.codigos_acceso where id = p_id for update;
  if not found then
    raise exception 'No encontramos ese código.';
  end if;

  if v_item.estado = 'usado' and coalesce(p_restringir_acceso, false) then
    update public.perfiles
    set acceso_activo = false
    where codigo_acceso_id = v_item.id;
  end if;

  update public.codigos_acceso
  set estado = 'revocado', revocado_en = now()
  where id = v_item.id;

  return true;
end $$;

create or replace function public.regenerar_codigo_acceso(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_item public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
  v_codigo text;
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  select * into v_item from public.codigos_acceso where id = p_id for update;
  if not found then
    raise exception 'No encontramos ese código.';
  end if;
  if v_item.estado = 'usado' then
    raise exception 'Un código activado no se puede regenerar. Revócalo primero si necesitas restringir el acceso.';
  end if;

  select * into v_salon from public.salones where id = v_item.salon_id;
  v_codigo := public.nuevo_codigo_acceso(v_salon.grado, v_salon.letra);

  update public.codigos_acceso
  set codigo = v_codigo,
      estado = 'disponible',
      revocado_en = null,
      expira_en = null
  where id = v_item.id;

  return v_codigo;
end $$;

-- ----------------------------------------------------------------------------
-- 9. Seguridad: acceso a tablas solo mediante funciones security definer.
-- ----------------------------------------------------------------------------
alter table public.salones enable row level security;
alter table public.salon_profesores enable row level security;
alter table public.codigos_acceso enable row level security;
alter table public.historial_cambios_salon enable row level security;

revoke all on table public.salones from public, anon, authenticated;
revoke all on table public.salon_profesores from public, anon, authenticated;
revoke all on table public.codigos_acceso from public, anon, authenticated;
revoke all on table public.historial_cambios_salon from public, anon, authenticated;

revoke all on function public.validar_codigo_acceso(text) from public, anon, authenticated;
revoke all on function public.generar_codigos_acceso(integer, text, integer, text, text, text) from public, anon, authenticated;
revoke all on function public.listar_codigos_salon(integer, text) from public, anon, authenticated;
revoke all on function public.revocar_codigo_acceso(uuid, boolean) from public, anon, authenticated;
revoke all on function public.regenerar_codigo_acceso(uuid) from public, anon, authenticated;
revoke all on function public.activar_codigo_para_usuario(text) from public, anon, authenticated;
revoke all on function public.resumen_salones_docente() from public, anon, authenticated;
revoke all on function public.asignarme_salon(integer, text) from public, anon, authenticated;
revoke all on function public.asignar_profesor_salon(integer, text, text) from public, anon, authenticated;
revoke all on function public.listar_profesores_salon(integer, text) from public, anon, authenticated;
revoke all on function public.historial_cambios_usuario() from public, anon, authenticated;
revoke all on function public.mi_salon_actual() from public, anon, authenticated;

grant execute on function public.validar_codigo_acceso(text) to anon, authenticated;
grant execute on function public.activar_codigo_para_usuario(text) to authenticated;
grant execute on function public.generar_codigos_acceso(integer, text, integer, text, text, text) to authenticated;
grant execute on function public.listar_codigos_salon(integer, text) to authenticated;
grant execute on function public.revocar_codigo_acceso(uuid, boolean) to authenticated;
grant execute on function public.regenerar_codigo_acceso(uuid) to authenticated;
grant execute on function public.resumen_salones_docente() to authenticated;
grant execute on function public.asignarme_salon(integer, text) to authenticated;
grant execute on function public.asignar_profesor_salon(integer, text, text) to authenticated;
grant execute on function public.listar_profesores_salon(integer, text) to authenticated;
grant execute on function public.historial_cambios_usuario() to authenticated;
grant execute on function public.mi_salon_actual() to authenticated;
grant execute on function public.es_docente() to authenticated;
grant execute on function public.es_admin() to authenticated;

-- ============================================================================
-- Fin de la migración.
-- ============================================================================
