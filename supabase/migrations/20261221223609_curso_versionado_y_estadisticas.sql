-- Append-only: un intento conserva siempre el banco asociado a su semilla.
create table if not exists public.curso_versiones (
  id integer generated always as identity primary key check (id between 1 and 1000000),
  seccion_id text not null check (seccion_id ~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$'),
  ejercicios jsonb check (ejercicios is null or (jsonb_typeof(ejercicios) = 'array' and jsonb_array_length(ejercicios) = 16 and octet_length(ejercicios::text) <= 200000)),
  publicado_en timestamptz not null default now()
);
create index if not exists curso_versiones_seccion_idx on public.curso_versiones (seccion_id, id desc);
alter table public.curso_versiones enable row level security;
revoke all on table public.curso_versiones from public, anon, authenticated;
grant select on table public.curso_versiones to authenticated;
grant insert (seccion_id, ejercicios) on table public.curso_versiones to authenticated;
create policy curso_lectura on public.curso_versiones for select to authenticated using ((select auth.uid()) is not null);
create policy curso_publicar on public.curso_versiones for insert to authenticated with check ((select public.es_admin()));

-- Funciones de agregación privilegiadas fuera del esquema expuesto por la Data API.
create schema if not exists curso_interno;
revoke all on schema curso_interno from public, anon, authenticated;
grant usage on schema curso_interno to authenticated;
create or replace function curso_interno.resumen_temas()
returns table(salon text, origen text, tema text, respuestas bigint, aciertos bigint, alumnos bigint)
language sql stable security definer set search_path = ''
as $$
  with permitidos as (
    select p.id, coalesce(s.nombre, 'Sin salón') as aula
    from public.perfiles p left join public.salones s on s.id = p.salon_id
    where p.rol = 'estudiante' and (select auth.uid()) is not null
      and (public.es_admin() or (public.es_docente() and exists (
        select 1 from public.salon_profesores sp where sp.salon_id = p.salon_id and sp.profesor_id = (select auth.uid())
      )))
  )
  select p.aula, 'camino'::text, se.seccion_id, sum(se.total)::bigint, sum(least(se.aciertos,se.total))::bigint, count(distinct p.id)
    from permitidos p join public.secciones_extendidas se on se.usuario_id = p.id
    where se.total > 0 group by p.aula, se.seccion_id
  union all
  select p.aula, 'modulo'::text, m.tema_gramatical, count(i.id), count(i.id) filter (where i.es_correcto), count(distinct p.id)
    from permitidos p join public.intentos i on i.usuario_id = p.id
    join public.ejercicios e on e.id = i.ejercicio_id join public.modulos m on m.id = e.modulo_id
    group by p.aula, m.tema_gramatical
$$;
revoke all on function curso_interno.resumen_temas() from public, anon, authenticated;
grant execute on function curso_interno.resumen_temas() to authenticated;
create or replace function public.resumen_temas_docente()
returns table(salon text, origen text, tema text, respuestas bigint, aciertos bigint, alumnos bigint)
language sql stable security invoker set search_path = ''
as $$ select * from curso_interno.resumen_temas() $$;
revoke all on function public.resumen_temas_docente() from public, anon, authenticated;
grant execute on function public.resumen_temas_docente() to authenticated;

-- El informe anterior permitía a todos los docentes ver todos los estudiantes.
-- Conserva contrato de la RPC y restringe a salones asignados.
create or replace function curso_interno.resumen_participacion()
returns table(codigo text, intentos_total bigint, aciertos bigint, pct_acierto numeric, ejercicios_distintos bigint, xp integer, nivel_actual integer, racha integer, ultima date)
language sql stable security definer set search_path = ''
as $$
  select p.codigo_anonimo, count(i.id), count(i.id) filter (where i.es_correcto),
    coalesce(round(100.0 * count(i.id) filter (where i.es_correcto) / nullif(count(i.id),0),1),0),
    count(distinct i.ejercicio_id), p.xp_total,p.nivel,p.racha_dias,p.ultima_practica
  from public.perfiles p left join public.intentos i on i.usuario_id = p.id
  where p.rol = 'estudiante' and (select auth.uid()) is not null
    and (public.es_admin() or (public.es_docente() and exists (
      select 1 from public.salon_profesores sp where sp.salon_id = p.salon_id and sp.profesor_id = (select auth.uid())
    )))
  group by p.id order by p.codigo_anonimo
$$;
revoke all on function curso_interno.resumen_participacion() from public, anon, authenticated;
grant execute on function curso_interno.resumen_participacion() to authenticated;
create or replace function public.resumen_participacion()
returns table(codigo text, intentos_total bigint, aciertos bigint, pct_acierto numeric, ejercicios_distintos bigint, xp integer, nivel_actual integer, racha integer, ultima date)
language sql stable security invoker set search_path = ''
as $$ select * from curso_interno.resumen_participacion() $$;
revoke all on function public.resumen_participacion() from public, anon, authenticated;
grant execute on function public.resumen_participacion() to authenticated;
