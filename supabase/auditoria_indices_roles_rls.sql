-- ============================================================================
-- EduClaret Interactive · Auditoría integral (índices, roles y RLS)
-- ============================================================================
-- Idempotente. No modifica datos de usuarios ni textos de la aplicación.
--
-- 1) Cubre las foreign keys que el linter de rendimiento marcó sin índice.
-- 2) Corrige el CHECK de perfiles.rol: el disparador handle_new_user() y
--    es_admin() usan el rol 'admin', pero el constraint solo permitía
--    'estudiante' y 'docente', por lo que una cuenta admin no podía crearse.
-- 3) Envuelve auth.uid() en (SELECT ...) en las políticas marcadas por el
--    linter (auth_rls_initplan) para que se evalúe una vez por consulta.
-- 4) Quita EXECUTE público/anon de SECURITY DEFINER que exigen sesión.
--    validar_codigo_acceso() conserva EXECUTE anon: /activar lo necesita
--    antes de crear la cuenta.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Índices de foreign keys
-- ----------------------------------------------------------------------------
create index if not exists codigos_acceso_creado_por_idx
  on public.codigos_acceso (creado_por);
create index if not exists codigos_acceso_usado_por_idx
  on public.codigos_acceso (usado_por);
create index if not exists ejercicios_modulo_id_idx
  on public.ejercicios (modulo_id);
create index if not exists intentos_ejercicio_id_idx
  on public.intentos (ejercicio_id);
create index if not exists intentos_usuario_id_idx
  on public.intentos (usuario_id, fecha_intento desc);
create index if not exists perfiles_salon_id_idx
  on public.perfiles (salon_id);
create index if not exists salon_profesores_profesor_id_idx
  on public.salon_profesores (profesor_id);

-- ----------------------------------------------------------------------------
-- 2. Integridad del rol
-- ----------------------------------------------------------------------------
alter table public.perfiles drop constraint if exists perfiles_rol_check;
alter table public.perfiles add constraint perfiles_rol_check
  check (rol in ('estudiante', 'docente', 'admin'));

-- ----------------------------------------------------------------------------
-- 3. Políticas RLS con auth.uid() estabilizado
-- ----------------------------------------------------------------------------
drop policy if exists "perfil propio (lectura)" on public.perfiles;
create policy "perfil propio (lectura)"
  on public.perfiles for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists "intentos propios (lectura)" on public.intentos;
create policy "intentos propios (lectura)"
  on public.intentos for select
  to authenticated
  using (usuario_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 4. Endurecimiento de RPC con sesión obligatoria
-- ----------------------------------------------------------------------------
revoke all on function public.es_admin() from public, anon;
revoke all on function public.es_docente() from public, anon;
revoke all on function public.registrar_intento(uuid, text) from public, anon;
revoke all on function public.registrar_intento(uuid, text, boolean) from public, anon;
revoke all on function public.resumen_participacion() from public, anon;

grant execute on function public.es_admin() to authenticated;
grant execute on function public.es_docente() to authenticated;
grant execute on function public.registrar_intento(uuid, text) to authenticated;
grant execute on function public.registrar_intento(uuid, text, boolean) to authenticated;
grant execute on function public.resumen_participacion() to authenticated;

-- ============================================================================
-- Fin de la migración.
-- ============================================================================
