-- ============================================================================
-- EduClaret Interactive · Conexión real de progreso y economía
-- ============================================================================
-- Idempotente. Crea la persistencia que los hooks de src/ ya consumen y que
-- antes dependía de localStorage. No modifica textos ni flujos de la app.
--
--   1) public.perfiles.diamanticos / congelantes_racha
--   2) public.progreso_juegos (una fila por usuario)
--   3) public.secciones_extendidas (una fila por sección completada)
--   4) RPCs con sesión obligatoria, search_path fijo y EXECUTE solo para
--      authenticated (nunca para anon/public).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Economía del perfil
-- ----------------------------------------------------------------------------
alter table public.perfiles
  add column if not exists diamanticos integer not null default 0,
  add column if not exists congelantes_racha integer not null default 0;

alter table public.perfiles drop constraint if exists perfiles_diamanticos_check;
alter table public.perfiles add constraint perfiles_diamanticos_check
  check (diamanticos >= 0);

alter table public.perfiles drop constraint if exists perfiles_congelantes_racha_check;
alter table public.perfiles add constraint perfiles_congelantes_racha_check
  check (congelantes_racha >= 0);

-- ----------------------------------------------------------------------------
-- 2. Progreso de juegos (etapa, ranked y avatar)
-- ----------------------------------------------------------------------------
create table if not exists public.progreso_juegos (
  usuario_id uuid primary key references public.perfiles (id) on delete cascade,
  etapa integer not null default 1 check (etapa between 1 and 8),
  rp integer not null default 0 check (rp >= 0),
  prestigio integer not null default 1 check (prestigio >= 1),
  victorias integer not null default 0 check (victorias >= 0),
  derrotas integer not null default 0 check (derrotas >= 0),
  avatar text not null default 'basica-amarilla'
    check (char_length(avatar) between 1 and 80),
  actualizado_en timestamptz not null default now()
);

-- La primary key (usuario_id) ya indexa la foreign key; no se crea un índice
-- duplicado que dispararía el linter duplicate_index.
alter table public.progreso_juegos enable row level security;
revoke all on table public.progreso_juegos from anon, public;
grant select, insert, update, delete on table public.progreso_juegos to authenticated;

drop policy if exists "progreso propio (lectura)" on public.progreso_juegos;
create policy "progreso propio (lectura)"
  on public.progreso_juegos for select to authenticated
  using (usuario_id = (select auth.uid()));

drop policy if exists "progreso propio (escritura)" on public.progreso_juegos;
create policy "progreso propio (escritura)"
  on public.progreso_juegos for insert to authenticated
  with check (usuario_id = (select auth.uid()));

drop policy if exists "progreso propio (actualización)" on public.progreso_juegos;
create policy "progreso propio (actualización)"
  on public.progreso_juegos for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

drop policy if exists "progreso propio (borrado)" on public.progreso_juegos;
create policy "progreso propio (borrado)"
  on public.progreso_juegos for delete to authenticated
  using (usuario_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. Secciones extendidas completadas
-- ----------------------------------------------------------------------------
create table if not exists public.secciones_extendidas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  seccion_id text not null check (seccion_id ~ '^[a-z0-9_-]{1,60}$'),
  aciertos integer not null default 0 check (aciertos >= 0),
  total integer not null default 0 check (total >= 0),
  xp_ganado integer not null default 0 check (xp_ganado >= 0),
  registrado_en timestamptz not null default now(),
  constraint secciones_extendidas_usuario_seccion_key unique (usuario_id, seccion_id)
);

create index if not exists secciones_extendidas_usuario_id_idx
  on public.secciones_extendidas (usuario_id);

alter table public.secciones_extendidas enable row level security;
revoke all on table public.secciones_extendidas from anon, public;
grant select on table public.secciones_extendidas to authenticated;

drop policy if exists "secciones extendidas propias (lectura)" on public.secciones_extendidas;
create policy "secciones extendidas propias (lectura)"
  on public.secciones_extendidas for select to authenticated
  using (usuario_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 4. RPCs de progreso
-- ----------------------------------------------------------------------------
create or replace function public.guardar_progreso_juego(
  p_etapa integer,
  p_rp integer,
  p_prestigio integer,
  p_victorias integer,
  p_derrotas integer,
  p_avatar text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_avatar text := btrim(coalesce(p_avatar, ''));
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if not exists (select 1 from public.perfiles where id = v_uid) then
    raise exception 'Perfil no encontrado';
  end if;
  if p_etapa is null or p_etapa not between 1 and 8 then
    raise exception 'Etapa no válida';
  end if;
  if p_rp is null or p_rp < 0 or p_prestigio is null or p_prestigio < 1
     or p_victorias is null or p_victorias < 0
     or p_derrotas is null or p_derrotas < 0 then
    raise exception 'Progreso no válido';
  end if;
  if char_length(v_avatar) not between 1 and 80 then
    raise exception 'Avatar no válido';
  end if;

  insert into public.progreso_juegos
    (usuario_id, etapa, rp, prestigio, victorias, derrotas, avatar, actualizado_en)
  values
    (v_uid, p_etapa, p_rp, p_prestigio, p_victorias, p_derrotas, v_avatar, now())
  on conflict (usuario_id) do update
    set etapa = excluded.etapa,
        rp = excluded.rp,
        prestigio = excluded.prestigio,
        victorias = excluded.victorias,
        derrotas = excluded.derrotas,
        avatar = excluded.avatar,
        actualizado_en = now();

  return jsonb_build_object(
    'ok', true,
    'etapa', p_etapa,
    'rp', p_rp,
    'prestigio', p_prestigio,
    'victorias', p_victorias,
    'derrotas', p_derrotas,
    'avatar', v_avatar
  );
end $$;

create or replace function public.obtener_progreso_juego()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_progreso public.progreso_juegos%rowtype;
  v_completadas jsonb;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_progreso from public.progreso_juegos where usuario_id = v_uid;
  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(seccion_id order by seccion_id), '[]'::jsonb)
    into v_completadas
    from public.secciones_extendidas
   where usuario_id = v_uid;

  return jsonb_build_object(
    'etapa', v_progreso.etapa,
    'rp', v_progreso.rp,
    'prestigio', v_progreso.prestigio,
    'victorias', v_progreso.victorias,
    'derrotas', v_progreso.derrotas,
    'avatar', v_progreso.avatar,
    'secciones_completadas', v_completadas
  );
end $$;

-- ----------------------------------------------------------------------------
-- 5. RPC de secciones extendidas (XP, Diamanticos, racha y congelante)
-- ----------------------------------------------------------------------------
create or replace function public.registrar_seccion_extendida(
  p_seccion_id text,
  p_aciertos integer,
  p_total integer,
  p_xp integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_filas integer;
  v_es_nueva boolean;
  v_xp integer := 0;
  v_diamantes integer := 0;
  v_racha integer;
  v_congelante_usado boolean := false;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_completadas jsonb;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if p_seccion_id is null or p_seccion_id !~ '^[a-z0-9_-]{1,60}$' then
    raise exception 'Sección no válida';
  end if;
  if p_total is null or p_total < 1 or p_total > 200 then
    raise exception 'Total de ejercicios no válido';
  end if;
  if p_aciertos is null or p_aciertos < 0 or p_aciertos > p_total then
    raise exception 'Aciertos no válidos';
  end if;
  if p_xp is null or p_xp < 0 or p_xp > 1000 then
    raise exception 'XP no válida';
  end if;

  insert into public.secciones_extendidas (usuario_id, seccion_id, aciertos, total, xp_ganado)
  values (v_uid, p_seccion_id, p_aciertos, p_total, p_xp)
  on conflict (usuario_id, seccion_id) do nothing;
  get diagnostics v_filas = row_count;
  v_es_nueva := v_filas > 0;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then
    raise exception 'Perfil no encontrado';
  end if;

  if v_es_nueva then
    v_xp := p_xp;
    v_diamantes := 5; -- DIAMANTICOS_POR_SECCION en src/lib/tienda.ts

    if v_perfil.ultima_practica = v_hoy then
      v_racha := greatest(v_perfil.racha_dias, 1);
    elsif v_perfil.ultima_practica = v_hoy - 1 then
      v_racha := v_perfil.racha_dias + 1;
    elsif v_perfil.congelantes_racha > 0 then
      v_congelante_usado := true;
      v_racha := greatest(v_perfil.racha_dias, 1);
    else
      v_racha := 1;
    end if;

    update public.perfiles
       set xp_total = xp_total + v_xp,
           nivel = 1 + ((xp_total + v_xp) / 100),
           racha_dias = v_racha,
           ultima_practica = v_hoy,
           diamanticos = diamanticos + v_diamantes,
           congelantes_racha = congelantes_racha
             - case when v_congelante_usado then 1 else 0 end
     where id = v_uid
    returning * into v_perfil;
  end if;

  select coalesce(jsonb_agg(seccion_id order by seccion_id), '[]'::jsonb)
    into v_completadas
    from public.secciones_extendidas
   where usuario_id = v_uid;

  return jsonb_build_object(
    'es_nueva', v_es_nueva,
    'xp_ganado', v_xp,
    'xp_total', v_perfil.xp_total,
    'nivel', v_perfil.nivel,
    'racha_dias', v_perfil.racha_dias,
    'diamanticos_ganados', v_diamantes,
    'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha,
    'congelante_usado', v_congelante_usado,
    'secciones_completadas', v_completadas
  );
end $$;

-- ----------------------------------------------------------------------------
-- 6. RPC de economía: compra de congelante de racha (sin parámetros del cliente)
-- ----------------------------------------------------------------------------
create or replace function public.comprar_congelante_racha()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_precio constant integer := 25; -- ITEMS_TIENDA: congelante-racha
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then
    raise exception 'Perfil no encontrado';
  end if;
  if v_perfil.diamanticos < v_precio then
    raise exception 'No tienes suficientes Diamanticos';
  end if;

  update public.perfiles
     set diamanticos = diamanticos - v_precio,
         congelantes_racha = congelantes_racha + 1
   where id = v_uid
  returning * into v_perfil;

  return jsonb_build_object(
    'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha
  );
end $$;

-- ----------------------------------------------------------------------------
-- 7. Permisos: solo authenticated puede ejecutar las RPCs
-- ----------------------------------------------------------------------------
revoke all on function public.guardar_progreso_juego(integer, integer, integer, integer, integer, text) from public, anon, authenticated;
revoke all on function public.obtener_progreso_juego() from public, anon, authenticated;
revoke all on function public.registrar_seccion_extendida(text, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.comprar_congelante_racha() from public, anon, authenticated;

grant execute on function public.guardar_progreso_juego(integer, integer, integer, integer, integer, text) to authenticated;
grant execute on function public.obtener_progreso_juego() to authenticated;
grant execute on function public.registrar_seccion_extendida(text, integer, integer, integer) to authenticated;
grant execute on function public.comprar_congelante_racha() to authenticated;

-- ----------------------------------------------------------------------------
-- 8. Semilla: mismos valores iniciales que el frontend para perfiles existentes
-- ----------------------------------------------------------------------------
insert into public.progreso_juegos (usuario_id, etapa, rp, prestigio, victorias, derrotas, avatar)
select per.id, 1, 175, 1, 45, 2, 'basica-amarilla'
  from public.perfiles as per
 where not exists (
   select 1 from public.progreso_juegos as pj where pj.usuario_id = per.id
 );

-- ============================================================================
-- Fin de la migración.
-- ============================================================================
