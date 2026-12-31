-- Server-side match lifetime and fair play settlement (no UI changes).
alter table ranked_control.intentos add column if not exists inicio_total timestamptz;
update ranked_control.intentos i set inicio_total=clock_timestamp() where inicio_total is null and exists(select 1 from public.duelos_ranked d where d.id=i.duelo and d.estado in ('buscando','jugando'));
alter table ranked_control.intentos alter column inicio_total set default clock_timestamp();
create index if not exists ranked_intentos_usuario_inicio on ranked_control.intentos(usuario,inicio_total);
create or replace function ranked_control.expirar_duelo(p_duelo uuid) returns void language plpgsql security definer set search_path='' as $$
declare d public.duelos_ranked%rowtype;
begin
 if not exists(select 1 from ranked_control.intentos i where i.duelo=p_duelo and i.inicio_total <= clock_timestamp()-interval '4 minutes') then return; end if;
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or d.estado not in ('buscando','jugando') then return;end if;
 if d.modalidad='bot' then
   if d.respondidas_a<d.total_preguntas then perform ranked_control.cerrar_bot(p_duelo);end if;
   return;
 end if;
 if d.respondidas_a<d.total_preguntas and exists(select 1 from ranked_control.intentos i where i.duelo=d.id and i.usuario=d.jugador_a and i.inicio_total<=clock_timestamp()-interval '4 minutes') then
   update public.duelos_ranked set respondidas_a=total_preguntas,actualizado_en=now() where id=d.id returning * into d;
 end if;
 if d.jugador_b is not null and d.respondidas_b<d.total_preguntas and exists(select 1 from ranked_control.intentos i where i.duelo=d.id and i.usuario=d.jugador_b and i.inicio_total<=clock_timestamp()-interval '4 minutes') then
   update public.duelos_ranked set respondidas_b=total_preguntas,actualizado_en=now() where id=d.id returning * into d;
 end if;
 if d.jugador_b is not null and d.respondidas_a>=d.total_preguntas and d.respondidas_b>=d.total_preguntas then perform public.cerrar_duelo_ranked(d.id);end if;
end $$;
revoke all on function ranked_control.expirar_duelo(uuid) from public,anon,authenticated;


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
    into v_real_a,v_real_b from ranked_control.envios where duelo=d.id;
  v_sin_rp := v_sin_rp or (v_ganador='a' and (v_real_a<4 or d.aciertos_a<2))
    or (v_ganador='b' and (v_real_b<4 or d.aciertos_b<2))
    or (d.privado and (v_real_a<4 or v_real_b<4 or d.aciertos_a=0 or d.aciertos_b=0))
    or (v_real_a=0 and v_real_b=0);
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
end $function$
;

CREATE OR REPLACE FUNCTION ranked_control.cerrar_bot(p_duelo uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.duelos_ranked%rowtype; rp int; delta int; diferencia int; rival_puntos int; rival_aciertos int; resultado text; respuestas int;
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
 select count(*) into respuestas from ranked_control.envios where duelo=p_duelo and usuario=d.jugador_a;
 -- Very short wins against an unlucky bot are not rated; a genuine defeat still counts.
 if diferencia < -1 or (resultado='victoria' and (respuestas<4 or d.aciertos_a<2)) then delta:=0;end if;
 update public.duelos_ranked set puntos_b=rival_puntos,aciertos_b=rival_aciertos,respondidas_a=total_preguntas,respondidas_b=total_preguntas,
   estado='terminado',ganador=case resultado when 'victoria' then 'a' when 'derrota' then 'b' else 'empate' end,rp_a=delta,aplicado_a=true,terminado_en=now(),actualizado_en=now() where id=p_duelo;
 perform public.aplicar_rp_jugador(d.jugador_a,delta,case when diferencia < -1 or (resultado='victoria' and delta=0) then 'empate' else resultado end);
end $function$
;

CREATE OR REPLACE FUNCTION public.limpiar_duelos_ranked()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id uuid;
begin
  for v_id in select d.id from public.duelos_ranked d where d.estado in ('buscando','jugando') and exists(select 1 from ranked_control.intentos i where i.duelo=d.id and i.inicio_total<=clock_timestamp()-interval '4 minutes' and ((i.usuario=d.jugador_a and d.respondidas_a<d.total_preguntas) or (i.usuario=d.jugador_b and d.respondidas_b<d.total_preguntas))) order by d.id limit 50 for update of d skip locked loop
    perform ranked_control.expirar_duelo(v_id);
  end loop;
  update public.duelos_ranked
     set estado = 'cancelado', actualizado_en = now()
   where estado = 'buscando' and jugador_b is null and creado_en < now() - interval '2 days';
  for v_id in
    select id from public.duelos_ranked
     where estado = 'jugando' and coalesce(emparejado_en, creado_en) < now() - interval '2 days'
     order by id limit 50 for update skip locked
  loop
    perform public.cerrar_duelo_ranked(v_id);
  end loop;
end $function$
;

CREATE OR REPLACE FUNCTION public.iniciar_turno_ranked_v4(p_duelo uuid, p_sesion uuid, p_indice integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();d public.duelos_ranked%rowtype;i ranked_control.intentos%rowtype;n int; restante int:=0;pregunta jsonb; otro record;
begin
 if u is null or p_sesion is null then raise exception 'No autenticado'; end if;
 perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||u::text,0));
 if not exists(select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or u not in(d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) then raise exception 'Duelo no encontrado';end if;
 perform ranked_control.expirar_duelo(p_duelo);
 select * into d from public.duelos_ranked where id=p_duelo;
 n:=case when d.jugador_a=u then d.respondidas_a else d.respondidas_b end;
 if d.estado in('buscando','jugando') and n<d.total_preguntas then
   select * into i from ranked_control.intentos where duelo=p_duelo and usuario=u;
   if found and i.sesion<>p_sesion then return jsonb_build_object('vista',public.abandonar_duelo_ranked(p_duelo),'restante_ms',0);end if;
   if not found and (select count(*) from ranked_control.intentos t join public.duelos_ranked m on m.id=t.duelo where t.usuario=u and m.creado_en>now()-interval '1 hour')>=15 then raise exception 'Demasiados intentos. Intenta más tarde'; end if;
   if p_indice=n then
     -- One active question session per student. A different duel closes the previous attempt.
     for otro in select t.duelo from ranked_control.intentos t join public.duelos_ranked prev on prev.id=t.duelo
       where t.usuario=u and t.duelo<>p_duelo and prev.estado in('buscando','jugando') and
       ((prev.jugador_a=u and prev.respondidas_a<prev.total_preguntas) or(prev.jugador_b=u and prev.respondidas_b<prev.total_preguntas))
       order by t.duelo
     loop perform public.abandonar_duelo_ranked(otro.duelo); end loop;
     perform ranked_control.preparar(p_duelo);
     select jsonb_build_object('id',q.indice::text,'categoria',b.categoria,'enunciado',b.enunciado,'opciones',case when d.jugador_a<>u then coalesce(q.opciones_b,q.opciones) else q.opciones end) into pregunta
       from ranked_control.preguntas_duelo q join ranked_control.banco b on b.id=case when d.jugador_a<>u then coalesce(q.pregunta_b,q.pregunta) else q.pregunta end where q.duelo=p_duelo and q.indice=n;
     insert into ranked_control.intentos(duelo,usuario,sesion,pregunta_inicio) values(p_duelo,u,p_sesion,clock_timestamp())
       on conflict(duelo,usuario) do update set pregunta_inicio=coalesce(ranked_control.intentos.pregunta_inicio,excluded.pregunta_inicio) returning * into i;
     restante:=greatest(0,least(14000,floor(14000-extract(epoch from clock_timestamp()-i.pregunta_inicio)*1000)::int));
   end if;
 end if;
 return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'restante_ms',restante,'pregunta',pregunta);
end $function$
;

CREATE OR REPLACE FUNCTION public.responder_duelo_ranked_v4(p_duelo uuid, p_sesion uuid, p_indice integer, p_opcion integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();d public.duelos_ranked%rowtype;i ranked_control.intentos%rowtype; q record; es_a boolean;ms int;bien boolean;puntaje int;feedback jsonb; correcta int;
begin
 if u is null or p_sesion is null then raise exception 'No autenticado';end if;
 if not exists(select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or u not in(d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) then raise exception 'Duelo no encontrado';end if;
 perform ranked_control.expirar_duelo(p_duelo);
 select * into d from public.duelos_ranked where id=p_duelo;
 select * into i from ranked_control.intentos where duelo=p_duelo and usuario=u;
 if not found or i.sesion<>p_sesion then raise exception 'Intento cerrado';end if;
 select e.feedback into feedback from ranked_control.envios e where e.duelo=p_duelo and e.usuario=u and e.indice=p_indice;
 if found then return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'feedback',feedback);end if;
 es_a:=d.jugador_a=u;
 if d.estado not in('buscando','jugando') or p_indice is distinct from(case when es_a then d.respondidas_a else d.respondidas_b end) or p_indice>=d.total_preguntas or i.pregunta_inicio is null
   then return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'feedback',null); end if;
 select case when es_a then q0.opciones else coalesce(q0.opciones_b,q0.opciones) end as opciones,q0.puntos_bot,b.respuesta,b.explicacion into q from ranked_control.preguntas_duelo q0 join ranked_control.banco b on b.id=case when es_a then q0.pregunta else coalesce(q0.pregunta_b,q0.pregunta) end where q0.duelo=p_duelo and q0.indice=p_indice;
 if not found then raise exception 'Pregunta no encontrada'; end if;
 select ordinality-1 into correcta from jsonb_array_elements_text(q.opciones) with ordinality as opt(o,ordinality) where o=q.respuesta;
 ms:=greatest(0,least(14001,ceil(extract(epoch from clock_timestamp()-i.pregunta_inicio)*1000)::int));
 bien:=coalesce(p_opcion between 0 and 3 and p_opcion=correcta,false) and ms<=14000;
 puntaje:=case when bien then 10+greatest(0,ceil((14000-ms)/1000.0)::int) else 0 end;
 feedback:=jsonb_build_object('correcta',correcta,'bien',bien,'puntos',puntaje,'explicacion',q.explicacion,'expirada',ms>14000 or p_opcion is null);
 insert into ranked_control.envios values(p_duelo,u,p_indice,feedback);
 if es_a then update public.duelos_ranked set puntos_a=puntos_a+puntaje,aciertos_a=aciertos_a+case when bien then 1 else 0 end,respondidas_a=respondidas_a+1,
   puntos_b=puntos_b+case when modalidad='bot' then q.puntos_bot else 0 end,aciertos_b=aciertos_b+case when modalidad='bot' and q.puntos_bot>0 then 1 else 0 end,
   respondidas_b=respondidas_b+case when modalidad='bot' then 1 else 0 end,actualizado_en=now() where id=p_duelo returning * into d;
 else update public.duelos_ranked set puntos_b=puntos_b+puntaje,aciertos_b=aciertos_b+case when bien then 1 else 0 end,respondidas_b=respondidas_b+1,actualizado_en=now() where id=p_duelo returning * into d;end if;
 update ranked_control.intentos set pregunta_inicio=null where duelo=p_duelo and usuario=u;
 if d.modalidad='bot' and d.respondidas_a>=d.total_preguntas then perform ranked_control.cerrar_bot(p_duelo);
 elsif d.jugador_b is not null and d.respondidas_a>=d.total_preguntas and d.respondidas_b>=d.total_preguntas then perform public.cerrar_duelo_ranked(p_duelo);end if;
 return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'feedback',feedback);
end $function$
;

CREATE OR REPLACE FUNCTION public.estado_duelo_ranked(p_duelo uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 VOLATILE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_vista jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  v_vista := public.vista_duelo_ranked(p_duelo, v_uid);
  if v_vista is null then raise exception 'Duelo no encontrado'; end if;
  perform ranked_control.expirar_duelo(p_duelo);
  return public.vista_duelo_ranked(p_duelo,v_uid);
end $function$
;

CREATE OR REPLACE FUNCTION public.unirse_sala_ranked_v2(p_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_codigo text := upper(btrim(coalesce(p_codigo, '')));
  d public.duelos_ranked%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante' and acceso_activo) then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||v_uid::text,0));
  perform public.consumir_intento('unirse_ranked',20,interval '10 minutes');
  if v_codigo !~ '^[A-Z2-9]{6}$' then return jsonb_build_object('error','Código de sala no válido'); end if;
  select * into d from public.duelos_ranked where codigo = v_codigo for update;
  if not found or d.estado not in ('buscando', 'jugando') then
    return jsonb_build_object('error','Esa sala no existe o ya terminó');
  end if;
  if d.jugador_a = v_uid or d.jugador_b = v_uid then
    return public.vista_duelo_ranked(d.id, v_uid);
  end if;
  if not exists(select 1 from public.perfiles where id=d.jugador_a and acceso_activo) then return jsonb_build_object('error','Sala no disponible'); end if;
  if d.jugador_b is not null then return jsonb_build_object('error','La sala ya está llena'); end if;
  update public.duelos_ranked
     set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
   where id = d.id;
  return public.vista_duelo_ranked(d.id, v_uid);
end $function$
;

CREATE OR REPLACE FUNCTION public.buscar_duelo_ranked_v2()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_rango text;
  v_orden integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante' and acceso_activo) then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||v_uid::text,0));
  perform public.limpiar_duelos_ranked();

  select id into v_id from public.duelos_ranked
   where modalidad = 'online' and estado in ('buscando', 'jugando')
     and ((jugador_a = v_uid and respondidas_a < total_preguntas)
       or (jugador_b = v_uid and respondidas_b < total_preguntas))
   order by creado_en desc limit 1;
  if v_id is not null then return public.vista_duelo_ranked(v_id, v_uid); end if;

  if (select count(*) from public.duelos_ranked
       where jugador_a = v_uid and estado = 'buscando') >= 3 then
    raise exception 'Ya tienes 3 retos esperando rival';
  end if;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  v_rango := public.rango_por_rp(coalesce(v_rp, 0));
  v_orden := array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], v_rango);

  select id into v_id from public.duelos_ranked
   where semilla >= 4294967296 and estado = 'buscando' and jugador_b is null and privado = false
     and modalidad = 'online' and jugador_a <> v_uid and exists(select 1 from public.perfiles p where p.id=jugador_a and p.acceso_activo)
     and abs(array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], rango) - v_orden) <= 1
   order by (rango = v_rango) desc, creado_en
   limit 1
   for update skip locked;

  if v_id is not null then
    update public.duelos_ranked
       set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
     where id = v_id;
    return public.vista_duelo_ranked(v_id, v_uid);
  end if;

  if (select count(*) from public.duelos_ranked where jugador_a=v_uid and modalidad='online' and creado_en>now()-interval '15 minutes')>=10 then raise exception 'Demasiados retos seguidos. Espera unos minutos';end if;
  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a)
  values ('online', 'buscando', v_rango, 4294967296 + floor(random() * 2147483646)::bigint + 1, v_uid)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $function$
;

CREATE OR REPLACE FUNCTION public.crear_sala_ranked_v2()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_codigo text;
  v_id uuid;
  v_letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_intento integer := 0;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante' and acceso_activo) then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||v_uid::text,0));
  perform public.limpiar_duelos_ranked();
  update public.duelos_ranked set estado = 'cancelado', actualizado_en = now()
   where jugador_a = v_uid and privado and estado = 'buscando' and jugador_b is null and respondidas_a=0
      and not exists(select 1 from ranked_control.intentos t where t.duelo=duelos_ranked.id and t.usuario=v_uid);
  if (select count(*) from public.duelos_ranked where jugador_a=v_uid and estado='buscando')>=3 then raise exception 'Ya tienes 3 retos esperando rival'; end if;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  loop
    v_intento := v_intento + 1;
    v_codigo := '';
    for i in 1..6 loop
      v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.duelos_ranked where codigo = v_codigo);
    if v_intento > 20 then raise exception 'No se pudo crear la sala'; end if;
  end loop;

  if (select count(*) from public.duelos_ranked where jugador_a=v_uid and modalidad='online' and creado_en>now()-interval '15 minutes')>=10 then raise exception 'Demasiados retos seguidos. Espera unos minutos';end if;
  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a, privado, codigo)
  values ('online', 'buscando', public.rango_por_rp(coalesce(v_rp, 0)),
          4294967296 + floor(random() * 2147483646)::bigint + 1, v_uid, true, v_codigo)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $function$
;

CREATE OR REPLACE FUNCTION public.es_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and acceso_activo and rol = 'admin'
  );
$function$
;

CREATE OR REPLACE FUNCTION public.es_docente()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and acceso_activo and rol in ('docente', 'admin')
  );
$function$
;

CREATE OR REPLACE FUNCTION public.subir_prestigio_ranked()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_p public.progreso_juegos%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists(select 1 from public.perfiles where id=v_uid and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
  select * into v_p from public.progreso_juegos where usuario_id = v_uid for update;
  if not found or v_p.rp < 900 then
    raise exception 'Necesitas 900 RP para subir de prestigio.';
  end if;
  update public.progreso_juegos
     set rp = 0, prestigio = prestigio + 1, actualizado_en = now()
   where usuario_id = v_uid
  returning * into v_p;
  return public.progreso_como_json(v_p);
end $function$
;

CREATE OR REPLACE FUNCTION public.reclamar_recompensas_temporada()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  t record;
  v_liga text;
  v_diamanticos integer := 0;
  v_congelantes integer := 0;
  v_items text[] := array[]::text[];
  v_temporadas jsonb := '[]'::jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists(select 1 from public.perfiles where id=v_uid and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
  for t in
    select * from public.temporadas_ranked
     where usuario_id = v_uid and reclamada_en is null and temporada < public.temporada_actual()
     order by temporada
     for update
  loop
    v_liga := public.rango_por_rp(t.rp_max);
    v_diamanticos := v_diamanticos + case v_liga
      when 'Bronce' then 5 when 'Plata' then 20 when 'Oro' then 50 when 'Platino' then 120 else 250 end;
    v_congelantes := v_congelantes + case v_liga
      when 'Oro' then 1 when 'Platino' then 2 when 'Diamante' then 3 else 0 end;
    if v_liga in ('Oro', 'Platino', 'Diamante') then
      v_items := array_append(v_items, 'titulo-temporada-oro'::text);
    end if;
    if v_liga in ('Platino', 'Diamante') then
      v_items := array_append(v_items, 'titulo-temporada-elite'::text);
    end if;
    if v_liga = 'Diamante' then
      v_items := array_append(v_items, 'titulo-temporada-diamante'::text);
      v_items := array_append(v_items, 'marco-campeon'::text);
    end if;
    update public.temporadas_ranked set reclamada_en = now()
     where usuario_id = v_uid and temporada = t.temporada;
    v_temporadas := v_temporadas || jsonb_build_object('temporada', t.temporada, 'liga', v_liga);
  end loop;

  if v_diamanticos > 0 or v_congelantes > 0 then
    update public.perfiles
       set diamanticos = diamanticos + v_diamanticos,
           congelantes_racha = congelantes_racha + v_congelantes
     where id = v_uid;
  end if;
  if array_length(v_items, 1) > 0 then
    insert into public.inventario_items (usuario_id, item_id)
    select v_uid, i from unnest(v_items) i
    on conflict do nothing;
  end if;

  return jsonb_build_object(
    'temporadas', v_temporadas,
    'diamanticos', v_diamanticos,
    'congelantes', v_congelantes,
    'items', to_jsonb(v_items)
  );
end
$function$
;

CREATE OR REPLACE FUNCTION public.guardar_leccion_en_curso(p_seccion_id text,p_semilla bigint,p_indice integer,p_aciertos integer,p_vidas integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $function$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null or not exists(select 1 from public.perfiles where id=v_uid and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 if p_seccion_id is null or p_seccion_id !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' then raise exception 'Sección no válida';end if;
 if p_semilla is null or p_semilla<0 or p_indice is null or p_aciertos is null or p_vidas is null or p_indice not between 0 and 16 or p_aciertos not between 0 and p_indice or p_vidas not between 0 and 5 then raise exception 'Progreso de lección no válido';end if;
 insert into public.lecciones_en_curso(usuario_id,seccion_id,semilla,indice,aciertos,vidas,actualizado_en)
 values(v_uid,p_seccion_id,p_semilla,p_indice,p_aciertos,p_vidas,now())
 on conflict(usuario_id) do update set seccion_id=excluded.seccion_id,semilla=excluded.semilla,indice=excluded.indice,aciertos=excluded.aciertos,vidas=excluded.vidas,actualizado_en=now();
end $function$;

CREATE OR REPLACE FUNCTION public.juegos_usuario_de(p_token uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid;
begin
  update public.juegos_vinculos set usado_en = now()
   where token = p_token and usado_en > now() - interval '60 days' and exists(select 1 from public.perfiles p where p.id=juegos_vinculos.usuario_id and p.acceso_activo)
  returning usuario_id into v_uid;
  if v_uid is null then raise exception 'Vínculo no válido o caducado' using errcode = 'P0001'; end if;
  return v_uid;
end $function$
;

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
  insert into public.juegos_vinculos (usuario_id) values (v_uid) returning token into v_token;
  delete from public.juegos_vinculos where usuario_id = v_uid and token in (
    select token from public.juegos_vinculos where usuario_id = v_uid order by usado_en desc offset 8);
  return public.juegos_estado_de(v_uid) || jsonb_build_object('token', v_token);
end $function$
;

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
    select coalesce(sum(delta), 0) into v_hoy from public.juegos_movimientos
     where usuario_id = v_uid and motivo = 'partida' and creado_en > now() - interval '1 day';
    v_aplicado := greatest(0, least(p_delta, 80 - v_hoy));
  elsif v_saldo + p_delta < 0 then
    raise exception 'Saldo insuficiente' using errcode = 'P0002';
  end if;
  insert into public.juegos_movimientos (id, usuario_id, delta, motivo) values (p_id, v_uid, v_aplicado, p_motivo);
  update public.perfiles set diamanticos = diamanticos + v_aplicado where id = v_uid;
  return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado', v_aplicado, 'repetido', false);
end $function$
;

revoke execute on function public.registrar_intento(uuid,text),public.comprar_congelante_racha() from public,anon,authenticated;

