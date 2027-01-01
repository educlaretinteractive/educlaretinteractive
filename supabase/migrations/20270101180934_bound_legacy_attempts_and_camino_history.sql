-- Bound legacy attempt and notebook traffic without modifying lesson/reward behavior.
create index if not exists respuestas_camino_usuario_fecha_idx on public.respuestas_camino(usuario_id, fecha desc);

create or replace function integridad_control.limitar_intentos_modulo()
returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); recientes int; diarios int;
begin
  if u is null then return new; end if;
  if new.usuario_id is distinct from u or not exists (
    select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo
  ) then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('modulo-intentos:'||u::text,0));
  select count(*) filter (where fecha_intento > now()-interval '1 minute'), count(*)
    into recientes, diarios
    from public.intentos where usuario_id=u and fecha_intento > now()-interval '24 hours';
  if recientes >= 120 or diarios >= 2048 then
    raise exception 'Demasiados intentos. Inténtalo más tarde.' using errcode='P0001';
  end if;
  new.fecha_intento := now();
  return new;
end $$;
revoke all on function integridad_control.limitar_intentos_modulo() from public,anon,authenticated;
create trigger limitar_intentos_modulo before insert on public.intentos
for each row execute function integridad_control.limitar_intentos_modulo();

create or replace function integridad_control.limitar_historial_camino()
returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then return new; end if;
  if new.usuario_id is distinct from u or not exists (
    select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo
  ) then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if new.seccion_id is null or new.seccion_id !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' then
    raise exception 'Sección no válida';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('camino-historial:'||u::text,0));
  -- Offline retries use INSERT ON CONFLICT DO NOTHING and must stay harmless.
  if exists(select 1 from public.respuestas_camino where usuario_id=u and seccion_id=new.seccion_id
      and semilla=new.semilla and posicion=new.posicion) then return new; end if;
  if not integridad_control.seccion_disponible(u,new.seccion_id) then
    raise exception 'Sección bloqueada' using errcode='42501';
  end if;
  -- Review history can arrive in large offline batches, unlike live exercise attempts.
  if (select count(*) from public.respuestas_camino where usuario_id=u and fecha>now()-interval '24 hours') >= 4096 then
    raise exception 'Límite temporal de historial alcanzado' using errcode='P0001';
  end if;
  new.fecha := now();
  return new;
end $$;
revoke all on function integridad_control.limitar_historial_camino() from public,anon,authenticated;
create trigger limitar_historial_camino before insert on public.respuestas_camino
for each row execute function integridad_control.limitar_historial_camino();
