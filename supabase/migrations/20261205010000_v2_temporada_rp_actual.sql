-- Temporadas ranked: el RP que ya tenías antes de que existieran las temporadas
-- cuenta para la temporada actual. Solo añade o sube rp_max; nunca lo baja ni borra filas.

insert into public.temporadas_ranked as t (usuario_id, temporada, rp_max)
select pj.usuario_id, public.temporada_actual(), greatest(0, coalesce(pj.rp, 0))
  from public.progreso_juegos pj
 where coalesce(pj.rp, 0) > 0
on conflict (usuario_id, temporada) do update
  set rp_max = greatest(t.rp_max, excluded.rp_max);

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

  -- La liga en la que ya estás cuenta para la temporada aunque aún no juegues este mes.
  insert into public.temporadas_ranked as t (usuario_id, temporada, rp_max)
  select pj.usuario_id, public.temporada_actual(), greatest(0, coalesce(pj.rp, 0))
    from public.progreso_juegos pj
   where pj.usuario_id = v_uid
  on conflict (usuario_id, temporada) do update
    set rp_max = greatest(t.rp_max, excluded.rp_max);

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
