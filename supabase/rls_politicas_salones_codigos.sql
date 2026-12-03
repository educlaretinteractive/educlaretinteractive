-- ============================================================================
-- EduClaret Interactive · Políticas RLS y endurecimiento de RPC de salones
-- ============================================================================
-- Ejecutar DESPUÉS de supabase/salones_codigos.sql.
-- Idempotente: reemplaza políticas y permisos sin duplicarlos.
--
-- El frontend NO consulta estas tablas directamente: usa RPC security definer
-- (src/lib/codigosAcceso.ts). Por eso NO se conceden GRANTs nuevos a
-- anon/authenticated. Las políticas son defensa en profundidad y documentan
-- el acceso por rol si en el futuro se habilitara acceso directo:
--   · estudiantes -> su propio historial y el catálogo de salones
--   · docentes/admin -> listado de códigos y docentes por salón
--   · admin -> escritura directa; el resto de escrituras van por RPC
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. RLS y ausencia de acceso directo desde el cliente (defensa en profundidad)
-- ----------------------------------------------------------------------------
alter table public.salones enable row level security;
alter table public.salon_profesores enable row level security;
alter table public.codigos_acceso enable row level security;
alter table public.historial_cambios_salon enable row level security;

revoke all on table public.salones from public, anon, authenticated;
revoke all on table public.salon_profesores from public, anon, authenticated;
revoke all on table public.codigos_acceso from public, anon, authenticated;
revoke all on table public.historial_cambios_salon from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. salones: catálogo legible por cualquier usuario autenticado;
--    escritura directa reservada a administradores (alta de salones).
-- ----------------------------------------------------------------------------
drop policy if exists "salones lectura" on public.salones;
create policy "salones lectura"
  on public.salones for select
  to authenticated
  using (true);

drop policy if exists "salones admin escribe" on public.salones;
create policy "salones admin escribe"
  on public.salones for all
  to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

-- ----------------------------------------------------------------------------
-- 3. codigos_acceso: los docentes/admin ven los códigos y el progreso de su
--    salón mediante listar_codigos_salon(); la generación, revocación y
--    regeneración siguen pasando por RPC con validación de rol.
-- ----------------------------------------------------------------------------
drop policy if exists "codigos docente lectura" on public.codigos_acceso;
create policy "codigos docente lectura"
  on public.codigos_acceso for select
  to authenticated
  using ((select public.es_docente()));

drop policy if exists "codigos admin escribe" on public.codigos_acceso;
create policy "codigos admin escribe"
  on public.codigos_acceso for all
  to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

-- ----------------------------------------------------------------------------
-- 4. salon_profesores: docentes/admin ven todas las asignaciones; cada
--    estudiante ve los docentes de su propio salón (mi_salon_actual()).
-- ----------------------------------------------------------------------------
drop policy if exists "salon_profesores lectura" on public.salon_profesores;
create policy "salon_profesores lectura"
  on public.salon_profesores for select
  to authenticated
  using (
    (select public.es_docente())
    or exists (
      select 1
      from public.perfiles p
      where p.id = (select auth.uid())
        and p.salon_id = salon_profesores.salon_id
    )
  );

drop policy if exists "salon_profesores admin escribe" on public.salon_profesores;
create policy "salon_profesores admin escribe"
  on public.salon_profesores for all
  to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

-- ----------------------------------------------------------------------------
-- 5. historial_cambios_salon: cada estudiante solo ve su propio historial;
--    el administrador puede auditarlo completo.
-- ----------------------------------------------------------------------------
drop policy if exists "historial propio (lectura)" on public.historial_cambios_salon;
create policy "historial propio (lectura)"
  on public.historial_cambios_salon for select
  to authenticated
  using (usuario_id = (select auth.uid()));

drop policy if exists "historial admin escribe" on public.historial_cambios_salon;
create policy "historial admin escribe"
  on public.historial_cambios_salon for all
  to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

-- ----------------------------------------------------------------------------
-- 6. RPC de activación: además de auth.uid() y perfil existente, exige rol
--    estudiante. Antes un docente/admin podía vincularse un código de alumno.
-- ----------------------------------------------------------------------------
create or replace function public.activar_codigo_para_usuario(p_codigo text)
returns table(grado smallint, letra text, salon text, codigo text, cambio boolean)
language plpgsql
security definer
set search_path to 'public'
as $$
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

  if v_perfil.rol <> 'estudiante' then
    raise exception 'Solo los estudiantes pueden activar un código de acceso.';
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

-- ----------------------------------------------------------------------------
-- 7. Helpers internos: solo los invocan otras funciones security definer o
--    disparadores de base de datos. Sin EXECUTE público desde PostgREST.
--    · nuevo_codigo_acceso -> generar_codigos_acceso / regenerar_codigo_acceso
--    · handle_new_user     -> trigger on_auth_user_created
--    · rls_auto_enable     -> event trigger
-- ----------------------------------------------------------------------------
revoke all on function public.nuevo_codigo_acceso(integer, text) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

-- ============================================================================
-- Fin de la migración.
-- ============================================================================
