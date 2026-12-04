-- APLICADA en producción como migración `ranking_mi_salon` (2026-12-03).
-- Ranking del propio salón: devuelve solo el top 10 de compañeros del MISMO salon_id
-- del usuario que llama. No expone ids, códigos ni apellidos completos.
-- Aditiva y reversible: `drop function public.ranking_mi_salon();` la deshace.

create or replace function public.ranking_mi_salon()
returns table (puesto int, nombre text, xp int, es_yo boolean)
language sql
stable
security definer
set search_path = public
as $$
  with yo as (
    select id, salon_id from perfiles where id = auth.uid()
  )
  select
    (row_number() over (order by p.xp_total desc, p.id))::int as puesto,
    -- Nombre de pila + inicial del primer apellido (minimiza datos de menores).
    split_part(p.nombre_completo, ' ', 1)
      || coalesce(' ' || left(nullif(split_part(p.nombre_completo, ' ', 2), ''), 1) || '.', '') as nombre,
    p.xp_total as xp,
    (p.id = yo.id) as es_yo
  from perfiles p
  join yo on p.salon_id = yo.salon_id
  where yo.salon_id is not null
    and p.rol = 'estudiante'          -- ajustar al valor real de `rol` antes de aplicar
    and p.acceso_activo is not false
  order by p.xp_total desc, p.id
  limit 10;
$$;

-- Solo usuarios con sesión; nunca anónimos.
revoke all on function public.ranking_mi_salon() from public, anon;
grant execute on function public.ranking_mi_salon() to authenticated;
