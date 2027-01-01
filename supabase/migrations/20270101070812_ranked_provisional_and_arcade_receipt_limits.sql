-- Ranked integrity: provisional accounts and repeated machine-speed answers.
create or replace function ranked_control.elegible_rp(p_usuario uuid,p_fecha timestamptz)
returns boolean language sql stable security definer set search_path='' as $$
select exists (
  select 1 from public.perfiles p join auth.users u on u.id=p.id
  where p.id=p_usuario and p.acceso_activo and (
    u.created_at<=p_fecha-interval '24 hours'
    or exists(select 1 from public.codigos_acceso c where c.id=p.codigo_acceso_id and c.estado='usado' and c.usado_por=p.id and c.usado_en<=p_fecha)
    or exists(select 1 from integridad_control.camino_finalizaciones f where f.usuario=p.id and f.creado<=p_fecha)
  )
);
$$;
create or replace function ranked_control.ritmo_revision(p_duelo uuid,p_usuario uuid)
returns boolean language sql stable security definer set search_path='' as $$
select count(*)>=3 from ranked_control.envios e where e.duelo=p_duelo and e.usuario=p_usuario
and e.feedback->>'bien'='true' and e.feedback->>'expirada'='false'
and case when e.feedback->>'duracion_ms' ~ '^[0-9]{1,6}$' then (e.feedback->>'duracion_ms')::int<250 else false end;
$$;
revoke all on function ranked_control.elegible_rp(uuid,timestamptz),ranked_control.ritmo_revision(uuid,uuid) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.cerrar_duelo_ranked(p_id uuid, p_rendido text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  d public.duelos_ranked%rowtype;
  v_rp_a integer;
  v_rp_b integer;
  v_ganador text;
  v_sin_rp boolean;
  v_real_a integer;
  v_real_b integer;
begin
  select * into d from public.duelos_ranked where id = p_id for update;
  if not found or d.estado in ('terminado', 'cancelado') then return; end if;
  if d.modalidad='bot' then perform ranked_control.cerrar_bot(p_id); return; end if;
  if d.jugador_b is null then
    update public.duelos_ranked set estado = 'cancelado', actualizado_en = now() where id = p_id;
    return;
  end if;

  select coalesce(rp, 0) into v_rp_a from public.progreso_juegos where usuario_id = d.jugador_a;
  select coalesce(rp, 0) into v_rp_b from public.progreso_juegos where usuario_id = d.jugador_b;
  v_rp_a := coalesce(v_rp_a, 0);
  v_rp_b := coalesce(v_rp_b, 0);

  -- Cap repeated credited matches per pair to reduce reciprocal RP farming.
  perform pg_advisory_xact_lock(hashtextextended('ranked-pareja:'||least(d.jugador_a,d.jugador_b)::text||':'||greatest(d.jugador_a,d.jugador_b)::text,0));
  select count(*)>=1 into v_sin_rp from public.duelos_ranked h
    where h.id<>d.id and h.modalidad='online' and h.estado='terminado'
    and h.terminado_en>now()-interval '24 hours' and (coalesce(h.rp_a,0)<>0 or coalesce(h.rp_b,0)<>0)
    and ((h.jugador_a=d.jugador_a and h.jugador_b=d.jugador_b) or(h.jugador_a=d.jugador_b and h.jugador_b=d.jugador_a));
  v_ganador := case
    when p_rendido = 'a' then 'b'
    when p_rendido = 'b' then 'a'
    when d.puntos_a > d.puntos_b then 'a'
    when d.puntos_b > d.puntos_a then 'b'
    else 'empate'
  end;

  -- A ranked result requires genuine answers, not merely the synthetic completion
  -- marker left by quitting. Private rooms need participation from both players.
  select count(*) filter(where usuario=d.jugador_a),count(*) filter(where usuario=d.jugador_b)
    into v_real_a,v_real_b from ranked_control.envios where duelo=d.id and coalesce((feedback->>'expirada')::boolean,false)=false;
  v_sin_rp := v_sin_rp or (v_ganador='a' and (v_real_a<4 or d.aciertos_a<2))
    or (v_ganador='b' and (v_real_b<4 or d.aciertos_b<2))
    or (v_real_a<4 or v_real_b<4 or d.aciertos_a=0 or d.aciertos_b=0)
    or (v_real_a=0 and v_real_b=0);
  v_sin_rp := v_sin_rp or not ranked_control.elegible_rp(d.jugador_a,d.creado_en)
    or not ranked_control.elegible_rp(d.jugador_b,d.creado_en)
    or ranked_control.ritmo_revision(d.id,d.jugador_a)
    or ranked_control.ritmo_revision(d.id,d.jugador_b);
  update public.duelos_ranked
     set estado = 'terminado',
         respondidas_a = total_preguntas,
         respondidas_b = total_preguntas,
         ganador = v_ganador,
         rp_a = case when v_sin_rp then 0 else case v_ganador when 'a' then 25 when 'b' then -least(v_rp_a, greatest(10, round(v_rp_a * 0.08)::int)) else 0 end end,
         rp_b = case when v_sin_rp then 0 else case v_ganador when 'b' then 25 when 'a' then -least(v_rp_b, greatest(10, round(v_rp_b * 0.08)::int)) else 0 end end,
         terminado_en = now(),
         actualizado_en = now()
   where id = p_id returning * into d;
  -- Settlement is part of the same transaction as match closure.
  if d.jugador_a < d.jugador_b then
    perform public.aplicar_rp_jugador(d.jugador_a,d.rp_a,case when v_sin_rp then 'empate' else case v_ganador when 'a' then 'victoria' when 'b' then 'derrota' else 'empate' end end);
    perform public.aplicar_rp_jugador(d.jugador_b,d.rp_b,case when v_sin_rp then 'empate' else case v_ganador when 'b' then 'victoria' when 'a' then 'derrota' else 'empate' end end);
  else
    perform public.aplicar_rp_jugador(d.jugador_b,d.rp_b,case when v_sin_rp then 'empate' else case v_ganador when 'b' then 'victoria' when 'a' then 'derrota' else 'empate' end end);
    perform public.aplicar_rp_jugador(d.jugador_a,d.rp_a,case when v_sin_rp then 'empate' else case v_ganador when 'a' then 'victoria' when 'b' then 'derrota' else 'empate' end end);
  end if;
  update public.duelos_ranked set aplicado_a=true,aplicado_b=true where id=p_id;
end $function$;
CREATE OR REPLACE FUNCTION ranked_control.cerrar_bot(p_duelo uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.duelos_ranked%rowtype; rp int; delta int; diferencia int; rival_puntos int; rival_aciertos int; resultado text; respuestas int; revision boolean;
begin
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or d.modalidad<>'bot' or d.estado<>'jugando' then return; end if;
 perform ranked_control.preparar(p_duelo);
 select coalesce(sum(puntos_bot),0),count(*) filter(where puntos_bot>0) into rival_puntos,rival_aciertos from ranked_control.preguntas_duelo where duelo=p_duelo;
 select coalesce(g.rp,0) into rp from public.progreso_juegos g where g.usuario_id=d.jugador_a;
 rp:=coalesce(rp,0);
 diferencia:=array_position(array['Bronce','Plata','Oro','Platino','Diamante'],d.bot_nivel)-array_position(array['Bronce','Plata','Oro','Platino','Diamante'],public.rango_por_rp(rp));
 resultado:=case when d.puntos_a>rival_puntos then 'victoria' when d.puntos_a<rival_puntos then 'derrota' else 'empate' end;
 delta:=case resultado when 'victoria' then greatest(4,least(28,12+diferencia*4))
   when 'derrota' then -least(rp,round(least(rp,greatest(6,round(rp*.05))) * least(1.6,greatest(.4,1-diferencia*.25)))::int) else 0 end;
 select count(*) into respuestas from ranked_control.envios where duelo=p_duelo and usuario=d.jugador_a and feedback->>'expirada'='false';
 revision:=not ranked_control.elegible_rp(d.jugador_a,d.creado_en) or ranked_control.ritmo_revision(d.id,d.jugador_a);
 -- Very short wins against an unlucky bot are not rated; a genuine defeat still counts.
 if revision or diferencia < -1 or (resultado='victoria' and (respuestas<4 or d.aciertos_a<2)) then delta:=0;end if;
 update public.duelos_ranked set puntos_b=rival_puntos,aciertos_b=rival_aciertos,respondidas_a=total_preguntas,respondidas_b=total_preguntas,
   estado='terminado',ganador=case resultado when 'victoria' then 'a' when 'derrota' then 'b' else 'empate' end,rp_a=delta,aplicado_a=true,terminado_en=now(),actualizado_en=now() where id=p_duelo;
 perform public.aplicar_rp_jugador(d.jugador_a,delta,case when revision or diferencia < -1 or (resultado='victoria' and delta=0) then 'empate' else resultado end);
end $function$;
-- Bound reward receipts and serialize the number of active arcade links.
create index if not exists juegos_movimientos_usuario_motivo_fecha_idx on public.juegos_movimientos(usuario_id,motivo,creado_en desc);
CREATE OR REPLACE FUNCTION public.juegos_mover(p_token uuid, p_id uuid, p_delta integer, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := public.juegos_usuario_de(p_token);
  v_saldo integer;
  v_hoy integer;
  v_intentos integer;
  v_aplicado integer := p_delta;
begin
  if p_id is null then raise exception 'Falta el identificador del movimiento'; end if;
  select diamanticos into v_saldo from public.perfiles where id = v_uid for update;
  if exists (select 1 from public.juegos_movimientos where id = p_id and usuario_id=v_uid) then
    return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado', 0, 'repetido', true);
  end if;
  if p_motivo = 'partida' then
    if p_delta is null or p_delta not between 1 and 30 then raise exception 'Ganancia no válida'; end if;
  elsif p_motivo = 'poder' then
    if p_delta is null or p_delta not between -10 and -1 then raise exception 'Gasto no válido'; end if;
  else
    raise exception 'Motivo no válido';
  end if;
  if p_motivo = 'partida' then
    select coalesce(sum(delta), 0), count(*) into v_hoy,v_intentos from public.juegos_movimientos
     where usuario_id = v_uid and motivo = 'partida' and creado_en > now() - interval '1 day';
    if v_intentos>=100 then raise exception 'Límite temporal de recompensas de juego' using errcode='P0001'; end if;
    v_aplicado := greatest(0, least(p_delta, 80 - v_hoy));
  elsif v_saldo + p_delta < 0 then
    raise exception 'Saldo insuficiente' using errcode = 'P0002';
  end if;
  insert into public.juegos_movimientos (id, usuario_id, delta, motivo) values (p_id, v_uid, v_aplicado, p_motivo);
  if v_aplicado<>0 then update public.perfiles set diamanticos = diamanticos + v_aplicado where id = v_uid; end if;
  return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado', v_aplicado, 'repetido', false);
end $function$;
CREATE OR REPLACE FUNCTION public.juegos_canjear_pase(p_codigo uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid; v_token uuid;
begin
  update public.juegos_pases set usado = true
   where codigo = p_codigo and not usado and creado_en > now() - interval '10 minutes' and exists(select 1 from public.perfiles p where p.id=juegos_pases.usuario_id and p.acceso_activo)
  returning usuario_id into v_uid;
  if v_uid is null then raise exception 'Pase no válido o caducado' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtextextended('juegos-vinculos:'||v_uid::text,0));
  insert into public.juegos_vinculos (usuario_id) values (v_uid) returning token into v_token;
  delete from public.juegos_vinculos where usuario_id = v_uid and token in (
    select token from public.juegos_vinculos where usuario_id = v_uid order by usado_en desc offset 8);
  return public.juegos_estado_de(v_uid) || jsonb_build_object('token', v_token);
end $function$;
