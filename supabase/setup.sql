-- =====================================================================
-- EduClaret Interactive - Configuración complementaria (ejecutar UNA vez
-- en Supabase > SQL Editor). Las 4 tablas ya existen.
-- Re-executar este archivo es seguro: usa CREATE OR REPLACE / IF NOT EXISTS.
-- =====================================================================

-- 1) Helper: ¿el usuario autenticado es docente?
create or replace function public.es_docente()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'docente');
$$;

-- 2) Trigger: crea el perfil con código anónimo (EST-11D-01, EST-11D-02...)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_seccion text;
  v_prefijo text;
  v_num int;
begin
  v_seccion := upper(coalesce(new.raw_user_meta_data->>'seccion', '11D'));
  if v_seccion !~ '^11[A-Z]$' then v_seccion := '11D'; end if;
  v_prefijo := 'EST-' || v_seccion || '-';

  perform pg_advisory_xact_lock(hashtext(v_prefijo));

  select coalesce(max(substring(codigo_anonimo from '([0-9]+)$')::int), 0) + 1
    into v_num
    from public.perfiles
   where codigo_anonimo like v_prefijo || '%';

  insert into public.perfiles (id, codigo_anonimo, nombre_completo, rol)
  values (
    new.id,
    v_prefijo || lpad(v_num::text, 2, '0'),
    coalesce(nullif(trim(new.raw_user_meta_data->>'nombre_completo'), ''), 'Estudiante'),
    'estudiante'
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3) Resumen para el docente: SOLO código anónimo, sin nombres ni correos
create or replace function public.resumen_participacion()
returns table (
  codigo text, intentos_total bigint, aciertos bigint, pct_acierto numeric,
  ejercicios_distintos bigint, xp int, nivel_actual int, racha int, ultima date
) language plpgsql security definer set search_path = public as $$
begin
  if not public.es_docente() then raise exception 'No autorizado'; end if;
  return query
    select p.codigo_anonimo,
           count(i.id),
           count(i.id) filter (where i.es_correcto),
           coalesce(round(100.0 * count(i.id) filter (where i.es_correcto) / nullif(count(i.id), 0), 1), 0),
           count(distinct i.ejercicio_id),
           p.xp_total, p.nivel, p.racha_dias, p.ultima_practica
      from public.perfiles p
      left join public.intentos i on i.usuario_id = p.id
     where p.rol = 'estudiante'
     group by p.id
     order by p.codigo_anonimo;
end $$;

-- 4) Registro de intentos. Una sola función con parámetro opcional evita la
--    ambigüedad de sobrecargas y mantiene la validación en el servidor.
--    p_es_quiz = true  -> modalidad Aprender/Ranked: suma XP y actualiza racha.
--    p_es_quiz = false -> práctica libre: registra el intento pero no da XP.
drop function if exists public.registrar_intento(uuid, text);
drop function if exists public.registrar_intento(uuid, text, boolean);

create or replace function public.registrar_intento(
  p_ejercicio_id uuid,
  p_respuesta text,
  p_es_quiz boolean default true
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ej public.ejercicios%rowtype;
  v_perfil public.perfiles%rowtype;
  v_ok boolean;
  v_previo boolean;
  v_xp int := 0;
  v_racha int;
  v_diamanticos int := 0;
  v_congelante_usado boolean := false;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_respuesta is null or char_length(p_respuesta) > 500 then
    raise exception 'Respuesta no válida';
  end if;

  select * into v_ej from public.ejercicios where id = p_ejercicio_id;
  if not found then raise exception 'Ejercicio no encontrado'; end if;

  v_ok := btrim(p_respuesta) = btrim(v_ej.respuesta_correcta);

  select exists (
    select 1 from public.intentos
     where usuario_id = v_uid and ejercicio_id = p_ejercicio_id and es_correcto
  ) into v_previo;

  insert into public.intentos (usuario_id, ejercicio_id, es_correcto)
  values (v_uid, p_ejercicio_id, v_ok);

  select * into v_perfil from public.perfiles where id = v_uid for update;

  if v_ok and p_es_quiz then
    -- XP y Diamanticos solo la primera vez que se acierta (evita "farmear").
    if not v_previo then
      v_xp := v_ej.xp_recompensa;
      v_diamanticos := 2;
    end if;

    if v_perfil.ultima_practica = v_hoy then
      v_racha := greatest(v_perfil.racha_dias, 1);
    elsif v_perfil.ultima_practica = v_hoy - 1 then
      v_racha := v_perfil.racha_dias + 1;
    elsif v_perfil.ultima_practica = v_hoy - 2 and v_perfil.congelantes_racha > 0 then
      -- Se faltó exactamente un día: un congelante cubre ese día y la racha sigue.
      v_racha := v_perfil.racha_dias + 1;
      v_congelante_usado := true;
    else
      v_racha := 1;
    end if;

    update public.perfiles
       set xp_total = xp_total + v_xp,
           nivel = 1 + ((xp_total + v_xp) / 100),
           diamanticos = least(diamanticos + v_diamanticos, 999999),
           racha_dias = v_racha,
           congelantes_racha = congelantes_racha - case when v_congelante_usado then 1 else 0 end,
           ultima_practica = v_hoy
     where id = v_uid
     returning * into v_perfil;
  end if;

  return jsonb_build_object(
    'es_correcto', v_ok,
    'explicacion_error', case when v_ok then null else v_ej.explicacion_error end,
    'xp_ganado', v_xp,
    'xp_total', v_perfil.xp_total,
    'nivel', v_perfil.nivel,
    'racha_dias', v_perfil.racha_dias,
    'diamanticos_ganados', v_diamanticos,
    'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha,
    'congelante_usado', v_congelante_usado
  );
end $$;

-- 5) Progreso del juego (etapa desbloqueada, RP, skins). El cliente NO puede
--    escribir directamente en estas columnas: solo a través de esta función.
alter table public.perfiles add column if not exists etapa_juego integer not null default 1;
alter table public.perfiles add column if not exists rp_juego integer not null default 175;
alter table public.perfiles add column if not exists prestigio_juego integer not null default 1;
alter table public.perfiles add column if not exists victorias_juego integer not null default 45;
alter table public.perfiles add column if not exists derrotas_juego integer not null default 2;
alter table public.perfiles add column if not exists avatar_juego text not null default 'basica-amarilla';

-- 5a) Economía: Diamanticos ganados al aprender y congelantes que protegen la racha.
--     El cliente nunca puede escribir estas columnas: solo las funciones SECURITY DEFINER.
alter table public.perfiles add column if not exists diamanticos integer not null default 0;
alter table public.perfiles add column if not exists congelantes_racha integer not null default 0;

alter table public.perfiles drop constraint if exists perfiles_diamanticos_check;
alter table public.perfiles add constraint perfiles_diamanticos_check check (diamanticos between 0 and 999999);
alter table public.perfiles drop constraint if exists perfiles_congelantes_racha_check;
alter table public.perfiles add constraint perfiles_congelantes_racha_check check (congelantes_racha between 0 and 999);

alter table public.perfiles drop constraint if exists perfiles_etapa_juego_check;
alter table public.perfiles add constraint perfiles_etapa_juego_check check (etapa_juego between 1 and 8);
alter table public.perfiles drop constraint if exists perfiles_rp_juego_check;
alter table public.perfiles add constraint perfiles_rp_juego_check check (rp_juego between 0 and 100000);
alter table public.perfiles drop constraint if exists perfiles_prestigio_juego_check;
alter table public.perfiles add constraint perfiles_prestigio_juego_check check (prestigio_juego between 1 and 100);

create or replace function public.obtener_progreso_juego()
returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'etapa', etapa_juego,
    'rp', rp_juego,
    'prestigio', prestigio_juego,
    'victorias', victorias_juego,
    'derrotas', derrotas_juego,
    'avatar', avatar_juego,
    'diamanticos', diamanticos,
    'congelantes_racha', congelantes_racha
  )
  from public.perfiles
  where id = auth.uid();
$$;

create or replace function public.guardar_progreso_juego(
  p_etapa integer,
  p_rp integer,
  p_prestigio integer,
  p_victorias integer,
  p_derrotas integer,
  p_avatar text
)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  update public.perfiles
     set etapa_juego = least(greatest(coalesce(p_etapa, 1), 1), 8),
         rp_juego = least(greatest(coalesce(p_rp, 0), 0), 100000),
         prestigio_juego = least(greatest(coalesce(p_prestigio, 1), 1), 100),
         victorias_juego = least(greatest(coalesce(p_victorias, 0), 0), 1000000),
         derrotas_juego = least(greatest(coalesce(p_derrotas, 0), 0), 1000000),
         avatar_juego = case
           when p_avatar ~ '^[a-z0-9-]{1,48}$' then p_avatar
           else 'basica-amarilla'
         end
   where id = v_uid;

  return found;
end $$;

-- 5b) Progreso de las secciones extendidas (400 secciones x 16 ejercicios).
--     El cliente solo puede reportar el resultado; el servidor valida el id,
--     el XP permitido y que solo se premie una vez por sección/usuario.
create table if not exists public.practica_extendida_progreso (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  seccion_id text not null,
  aciertos integer not null,
  total integer not null,
  completada_en timestamptz not null default now(),
  primary key (usuario_id, seccion_id),
  constraint practica_extendida_seccion_id_check
    check (seccion_id ~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$'),
  constraint practica_extendida_total_check check (total between 15 and 20),
  constraint practica_extendida_aciertos_check check (aciertos >= 0 and aciertos <= total)
);

drop function if exists public.registrar_seccion_extendida(text, integer, integer);

create or replace function public.registrar_seccion_extendida(
  p_seccion_id text,
  p_aciertos integer,
  p_total integer,
  p_xp integer default 8
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_es_nueva boolean := false;
  v_xp int := 0;
  v_racha int;
  v_diamanticos int := 0;
  v_congelante_usado boolean := false;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_perfil public.perfiles%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_seccion_id is null or p_seccion_id !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' then
    raise exception 'Sección no válida';
  end if;
  -- Los 7 ejercicios de escuchar/hablar se pueden saltar sin penalización:
  -- no exigimos un mínimo de aciertos además de las 5 vidas del cliente.
  if p_total is null or p_total < 15 or p_total > 20
     or p_aciertos is null or p_aciertos < 0 or p_aciertos > p_total
     or p_xp is null or p_xp < 8 or p_xp > 30 then
    raise exception 'Resultado no válido';
  end if;

  insert into public.practica_extendida_progreso (usuario_id, seccion_id, aciertos, total)
  values (v_uid, p_seccion_id, p_aciertos, p_total)
  on conflict (usuario_id, seccion_id) do nothing;

  v_es_nueva := found;

  if v_es_nueva then
    v_xp := p_xp;
    v_diamanticos := 5;
    select * into v_perfil from public.perfiles where id = v_uid for update;

    if v_perfil.ultima_practica = v_hoy then
      v_racha := greatest(v_perfil.racha_dias, 1);
    elsif v_perfil.ultima_practica = v_hoy - 1 then
      v_racha := v_perfil.racha_dias + 1;
    elsif v_perfil.ultima_practica = v_hoy - 2 and v_perfil.congelantes_racha > 0 then
      -- Un congelante cubre el día faltado y la racha continúa.
      v_racha := v_perfil.racha_dias + 1;
      v_congelante_usado := true;
    else
      v_racha := 1;
    end if;

    update public.perfiles
       set xp_total = xp_total + v_xp,
           nivel = 1 + ((xp_total + v_xp) / 100),
           diamanticos = least(diamanticos + v_diamanticos, 999999),
           racha_dias = v_racha,
           congelantes_racha = congelantes_racha - case when v_congelante_usado then 1 else 0 end,
           ultima_practica = v_hoy
     where id = v_uid
     returning * into v_perfil;
  else
    select * into v_perfil from public.perfiles where id = v_uid;
  end if;

  return jsonb_build_object(
    'es_nueva', v_es_nueva,
    'xp_ganado', v_xp,
    'xp_total', v_perfil.xp_total,
    'nivel', v_perfil.nivel,
    'racha_dias', v_perfil.racha_dias,
    'diamanticos_ganados', v_diamanticos,
    'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha,
    'congelante_usado', v_congelante_usado
  );
end $$;

-- 5c) Compra de congelantes. El servidor valida saldo y descuenta los Diamanticos:
--     así el congelante que se ve en la tienda es el mismo que consume la racha.
create or replace function public.comprar_congelante_racha()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then raise exception 'Perfil no encontrado'; end if;
  if v_perfil.diamanticos < 25 then raise exception 'Diamanticos insuficientes'; end if;
  if v_perfil.congelantes_racha >= 999 then raise exception 'Límite de congelantes alcanzado'; end if;

  update public.perfiles
     set diamanticos = diamanticos - 25,
         congelantes_racha = congelantes_racha + 1
   where id = v_uid
  returning * into v_perfil;

  return jsonb_build_object(
    'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha
  );
end $$;

-- 6) Permisos: las funciones solo las puede ejecutar un usuario autenticado.
revoke all on function public.registrar_intento(uuid, text, boolean) from public, anon;
revoke all on function public.resumen_participacion() from public, anon;
revoke all on function public.es_docente() from public, anon;
revoke all on function public.obtener_progreso_juego() from public, anon;
revoke all on function public.guardar_progreso_juego(integer, integer, integer, integer, integer, text) from public, anon;
revoke all on function public.registrar_seccion_extendida(text, integer, integer, integer) from public, anon;
revoke all on function public.comprar_congelante_racha() from public, anon;

grant execute on function public.registrar_intento(uuid, text, boolean) to authenticated;
grant execute on function public.resumen_participacion() to authenticated;
grant execute on function public.es_docente() to authenticated;
grant execute on function public.obtener_progreso_juego() to authenticated;
grant execute on function public.guardar_progreso_juego(integer, integer, integer, integer, integer, text) to authenticated;
grant execute on function public.registrar_seccion_extendida(text, integer, integer, integer) to authenticated;
grant execute on function public.comprar_congelante_racha() to authenticated;

-- 7) Row Level Security
alter table public.perfiles  enable row level security;
alter table public.modulos   enable row level security;
alter table public.ejercicios enable row level security;
alter table public.intentos  enable row level security;
alter table public.practica_extendida_progreso enable row level security;

drop policy if exists "perfil propio (lectura)" on public.perfiles;
create policy "perfil propio (lectura)" on public.perfiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "modulos lectura" on public.modulos;
create policy "modulos lectura" on public.modulos
  for select to authenticated using (true);
drop policy if exists "modulos docente escribe" on public.modulos;
create policy "modulos docente escribe" on public.modulos
  for all to authenticated using (public.es_docente()) with check (public.es_docente());

drop policy if exists "ejercicios lectura" on public.ejercicios;
create policy "ejercicios lectura" on public.ejercicios
  for select to authenticated using (true);
drop policy if exists "ejercicios docente escribe" on public.ejercicios;
create policy "ejercicios docente escribe" on public.ejercicios
  for all to authenticated using (public.es_docente()) with check (public.es_docente());

drop policy if exists "intentos propios (lectura)" on public.intentos;
create policy "intentos propios (lectura)" on public.intentos
  for select to authenticated using (usuario_id = auth.uid());

drop policy if exists "progreso extendido propio (lectura)" on public.practica_extendida_progreso;
create policy "progreso extendido propio (lectura)" on public.practica_extendida_progreso
  for select to authenticated using (usuario_id = auth.uid());

-- 8) Para convertir una cuenta en docente (reemplaza el correo):
-- update public.perfiles set rol = 'docente', codigo_anonimo = 'DOC-01'
--  where id = (select id from auth.users where email = 'docente@colegio.edu.co');
