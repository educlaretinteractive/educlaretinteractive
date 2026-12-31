CREATE OR REPLACE FUNCTION integridad_control.etapa_real(u uuid)
 RETURNS integer LANGUAGE sql STABLE SET search_path TO ''
 AS $fn$
 select coalesce((select min(e) from generate_series(1,7) e where
   (select count(distinct s.seccion_id) from public.secciones_extendidas s where s.usuario_id=u and s.seccion_id ~ ('^e'||e||'-s(0[1-9]|[1-4][0-9]|50)$'))<50),8)
 $fn$;
 CREATE OR REPLACE FUNCTION integridad_control.seccion_disponible(u uuid,s text)
 RETURNS boolean LANGUAGE sql STABLE SET search_path TO ''
 AS $fn$
 select exists(select 1 from public.secciones_extendidas where usuario_id=u and seccion_id=s)
 or (substring(s from 2 for 1)::int<=integridad_control.etapa_real(u) and not exists(
 select 1 from generate_series(1,substring(s from '-s([0-9]{2})$')::int-1) n
 where not exists(select 1 from public.secciones_extendidas c where c.usuario_id=u and c.seccion_id=left(s,4)||lpad(n::text,2,'0'))))
 $fn$;
 revoke all on function integridad_control.etapa_real(uuid),integridad_control.seccion_disponible(uuid,text) from public,anon,authenticated;

CREATE OR REPLACE FUNCTION ranked_control.preparar(p_duelo uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.duelos_ranked%rowtype; q record; qb record; alternativas jsonb; n integer:=0; opciones jsonb; prob numeric; bp integer;
begin
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found then raise exception 'Duelo no encontrado'; end if;
 if exists(select 1 from ranked_control.preguntas_duelo where duelo=p_duelo) then return; end if;
 prob:=case d.bot_nivel when 'Bronce' then .48 when 'Plata' then .62 when 'Oro' then .74 when 'Platino' then .84 else .91 end;
 for q in select * from (
   select b.*,row_number() over(partition by b.categoria order by h.ultima asc nulls first, random()) as orden
   from ranked_control.banco b
   left join (
      select case when m.jugador_a=d.jugador_a then p.pregunta else p.pregunta_b end as pregunta,max(m.creado_en) as ultima
      from public.duelos_ranked m join ranked_control.preguntas_duelo p on p.duelo=m.id
      where m.id<>d.id and (m.jugador_a=d.jugador_a or m.jugador_b=d.jugador_a)
      and m.creado_en>now()-interval '90 days'
      group by 1
   ) h on h.pregunta=b.id
   where b.rango=coalesce(d.bot_nivel,d.rango)
 ) t order by orden,random() limit d.total_preguntas loop
   select jsonb_agg(x order by random()) into opciones from jsonb_array_elements(q.opciones) x;
   bp:=case when d.modalidad='bot' and random()<prob then 22-floor(random()*3)::int else 0 end;
   select k.id, k.opciones into qb from ranked_control.banco k
     where k.rango=q.rango and k.categoria=q.categoria and k.id<>q.id order by random() limit 1;
   select jsonb_agg(x order by random()) into alternativas from jsonb_array_elements(qb.opciones) x;
   insert into ranked_control.preguntas_duelo(duelo,indice,pregunta,opciones,puntos_bot,pregunta_b,opciones_b)
     values(p_duelo,n,q.id,opciones,bp,qb.id,alternativas);
   n:=n+1;
 end loop;
 if n<d.total_preguntas then raise exception 'Banco ranked insuficiente'; end if;
end $function$;

CREATE OR REPLACE FUNCTION ranked_control.preparar_segundo(p_duelo uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
 AS $fn$
 declare d public.duelos_ranked%rowtype; q record; k record; alternativas jsonb; elegidas bigint[]:='{}';
 begin
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or d.jugador_b is null or exists(select 1 from ranked_control.intentos where duelo=p_duelo and usuario=d.jugador_b) then return; end if;
 for q in select p.indice,b.rango,b.categoria from ranked_control.preguntas_duelo p join ranked_control.banco b on b.id=p.pregunta where p.duelo=p_duelo order by p.indice loop
   select b.id,b.opciones into k from ranked_control.banco b
   left join (
     select case when m.jugador_a=d.jugador_b then p.pregunta else p.pregunta_b end as pregunta,max(m.creado_en) as ultima
     from public.duelos_ranked m join ranked_control.preguntas_duelo p on p.duelo=m.id
     where m.id<>d.id and (m.jugador_a=d.jugador_b or m.jugador_b=d.jugador_b)
       and m.creado_en>now()-interval '90 days'
     group by 1
   ) h on h.pregunta=b.id
   where b.rango=q.rango and b.categoria=q.categoria and not(b.id=any(elegidas))
     and not exists(select 1 from ranked_control.preguntas_duelo p where p.duelo=p_duelo and p.pregunta=b.id)
   order by h.ultima asc nulls first,random() limit 1;
   if not found then raise exception 'Banco ranked insuficiente'; end if;
   select jsonb_agg(x order by random()) into alternativas from jsonb_array_elements(k.opciones) x;
   update ranked_control.preguntas_duelo set pregunta_b=k.id,opciones_b=alternativas where duelo=p_duelo and indice=q.indice;
   elegidas:=array_append(elegidas,k.id);
 end loop;
 end $fn$;
 revoke all on function ranked_control.preparar_segundo(uuid) from public,anon,authenticated;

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
     if d.jugador_b=u then perform ranked_control.preparar_segundo(p_duelo); end if;
     select jsonb_build_object('id',q.indice::text,'categoria',b.categoria,'enunciado',b.enunciado,'opciones',case when d.jugador_a<>u then coalesce(q.opciones_b,q.opciones) else q.opciones end) into pregunta
       from ranked_control.preguntas_duelo q join ranked_control.banco b on b.id=case when d.jugador_a<>u then coalesce(q.pregunta_b,q.pregunta) else q.pregunta end where q.duelo=p_duelo and q.indice=n;
     insert into ranked_control.intentos(duelo,usuario,sesion,pregunta_inicio) values(p_duelo,u,p_sesion,clock_timestamp())
       on conflict(duelo,usuario) do update set pregunta_inicio=coalesce(ranked_control.intentos.pregunta_inicio,excluded.pregunta_inicio) returning * into i;
     restante:=greatest(0,least(14000,floor(14000-extract(epoch from clock_timestamp()-i.pregunta_inicio)*1000)::int));
   end if;
 end if;
 return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'restante_ms',restante,'pregunta',pregunta);
end $function$;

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

CREATE OR REPLACE FUNCTION public.guardar_progreso_juego(p_etapa integer, p_rp integer, p_prestigio integer, p_victorias integer, p_derrotas integer, p_avatar text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_avatar text := btrim(coalesce(p_avatar, ''));
  v_p public.progreso_juegos%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and acceso_activo) then raise exception 'Perfil no encontrado'; end if;
  if p_etapa is null or p_etapa not between 1 and 8 then raise exception 'Etapa no válida'; end if;
  if v_avatar in ('basica-amarilla','basica-morada','basica-azul','basica-verde','rango-bronce-rojo') then null;
  elsif v_avatar in ('rango-plata','rango-oro','rango-platino','rango-diamante') then
    if not exists(select 1 from public.progreso_juegos where usuario_id=v_uid and (prestigio>1 or rp>=case v_avatar when 'rango-plata' then 150 when 'rango-oro' then 350 when 'rango-platino' then 600 else 900 end)) then
      -- Keep an already equipped avatar even if ranked RP later decreases.
      if not exists(select 1 from public.progreso_juegos where usuario_id=v_uid and avatar=v_avatar) then raise exception 'Águila bloqueada';end if;
    end if;
  elsif v_avatar like 'tienda-%' and exists(select 1 from public.inventario_items where usuario_id=v_uid and item_id=v_avatar) then null;
  else raise exception 'Avatar no válido';end if;

  insert into public.progreso_juegos as g (usuario_id, etapa, avatar, actualizado_en)
  values (v_uid, integridad_control.etapa_real(v_uid), v_avatar, now())
  on conflict (usuario_id) do update set etapa = excluded.etapa, avatar = excluded.avatar, actualizado_en = now()
  returning * into v_p;

  return public.progreso_como_json(v_p);
end $function$;

CREATE OR REPLACE FUNCTION public.obtener_progreso_juego()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    'etapa', integridad_control.etapa_real(v_uid),
    'rp', v_progreso.rp,
    'prestigio', v_progreso.prestigio,
    'victorias', v_progreso.victorias,
    'derrotas', v_progreso.derrotas,
    'avatar', v_progreso.avatar,
    'secciones_completadas', v_completadas
  );
end $function$;

CREATE OR REPLACE FUNCTION public.registrar_seccion_extendida(p_seccion_id text, p_aciertos integer, p_total integer, p_xp integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_es_nueva boolean;
  v_xp integer := 0;
  v_xp_seccion integer;
  v_diamantes integer := 0;
  v_racha integer;
  v_congelante_usado boolean := false;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_completadas jsonb;
  v_mejor integer;
  v_intentos integer;
  v_etapa integer;
  v_numero integer;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists(select 1 from public.perfiles where id=v_uid and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
  if p_seccion_id is null or p_seccion_id !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' then
    raise exception 'Sección no válida';
  end if;
  if p_total is null or p_total < 1 or p_total > 40 then raise exception 'Total de ejercicios no válido'; end if;
  if p_aciertos is null or p_aciertos < 1 or p_aciertos > p_total then raise exception 'Aciertos no válidos'; end if;
  if p_xp is null or p_xp < 0 then raise exception 'XP no válida'; end if;

  v_etapa := substring(p_seccion_id from 2 for 1)::integer;
  v_numero := substring(p_seccion_id from '-s([0-9]{2})$')::integer;
  -- The path only permits the next unlocked section, or a replay.
  perform pg_advisory_xact_lock(hashtextextended('camino-player:'||v_uid::text,0));
  if not exists(select 1 from public.secciones_extendidas where usuario_id=v_uid and seccion_id=p_seccion_id) then
    if not integridad_control.seccion_disponible(v_uid,p_seccion_id) then raise exception 'Sección bloqueada';end if;
  end if;
  if p_total>16 or p_total-p_aciertos>4 then raise exception 'Resultado no válido';end if;
  v_xp_seccion := (array[10, 10, 12, 12, 14, 14, 16, 18])[v_etapa] + ((v_numero - 1) % 5) * 2;

  insert into public.secciones_extendidas as s
    (usuario_id, seccion_id, aciertos, total, xp_ganado, mejor_aciertos, intentos, actualizado_en)
  values (v_uid, p_seccion_id, p_aciertos, p_total, v_xp_seccion, p_aciertos, 1, now())
  on conflict (usuario_id, seccion_id) do update set
    intentos = s.intentos + 1,
    mejor_aciertos = case when excluded.mejor_aciertos::numeric/excluded.total > s.mejor_aciertos::numeric/s.total then excluded.mejor_aciertos else least(s.mejor_aciertos,s.total) end,
    total = case when excluded.mejor_aciertos::numeric/excluded.total > s.mejor_aciertos::numeric/s.total then excluded.total else s.total end,
    aciertos = case when excluded.mejor_aciertos::numeric/excluded.total > s.mejor_aciertos::numeric/s.total then excluded.aciertos else least(s.aciertos,s.total) end,
    actualizado_en = now()
  returning (xmax = 0), s.mejor_aciertos, s.intentos into v_es_nueva, v_mejor, v_intentos;

  delete from public.lecciones_en_curso where usuario_id = v_uid and seccion_id = p_seccion_id;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then raise exception 'Perfil no encontrado'; end if;

  if v_es_nueva then
    v_xp := v_xp_seccion;
    v_diamantes := 5;
  end if;
  if v_es_nueva or v_perfil.ultima_practica is distinct from v_hoy then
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
    update public.perfiles set
      xp_total = xp_total + v_xp,
      nivel = 1 + ((xp_total + v_xp) / 100),
      racha_dias = v_racha,
      ultima_practica = v_hoy,
      diamanticos = diamanticos + v_diamantes,
      congelantes_racha = congelantes_racha - case when v_congelante_usado then 1 else 0 end
    where id = v_uid
    returning * into v_perfil;
  end if;

  select coalesce(jsonb_agg(seccion_id order by seccion_id), '[]'::jsonb) into v_completadas
    from public.secciones_extendidas where usuario_id = v_uid;

  return jsonb_build_object(
    'es_nueva', v_es_nueva, 'xp_ganado', v_xp, 'xp_total', v_perfil.xp_total,
    'nivel', v_perfil.nivel, 'racha_dias', v_perfil.racha_dias,
    'diamanticos_ganados', v_diamantes, 'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha, 'congelante_usado', v_congelante_usado,
    'secciones_completadas', v_completadas, 'mejor_aciertos', v_mejor, 'intentos', v_intentos
  );
end $function$;

CREATE OR REPLACE FUNCTION public.guardar_leccion_en_curso(p_seccion_id text, p_semilla bigint, p_indice integer, p_aciertos integer, p_vidas integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null or not exists(select 1 from public.perfiles where id=v_uid and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 if p_seccion_id is null or p_seccion_id !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' then raise exception 'Sección no válida';end if;
 if p_semilla is null or p_semilla<0 or p_indice is null or p_aciertos is null or p_vidas is null or p_indice not between 0 and 16 or p_aciertos not between 0 and p_indice or p_vidas not between 0 and 5 then raise exception 'Progreso de lección no válido';end if;
 if not integridad_control.seccion_disponible(v_uid,p_seccion_id) then raise exception 'Sección bloqueada';end if;
 insert into public.lecciones_en_curso(usuario_id,seccion_id,semilla,indice,aciertos,vidas,actualizado_en)
 values(v_uid,p_seccion_id,p_semilla,p_indice,p_aciertos,p_vidas,now())
 on conflict(usuario_id) do update set seccion_id=excluded.seccion_id,semilla=excluded.semilla,indice=excluded.indice,aciertos=excluded.aciertos,vidas=excluded.vidas,actualizado_en=now();
end $function$;

CREATE OR REPLACE FUNCTION public.registrar_intento(p_ejercicio_id uuid, p_respuesta text, p_es_quiz boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_ej public.ejercicios%rowtype;
  v_perfil public.perfiles%rowtype;
  v_ok boolean;
  v_mod public.modulos%rowtype;
  v_previo boolean;
  v_xp_delta int := 0;
  v_penalizacion int := 10;
  v_racha int;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  if not exists(select 1 from public.perfiles where id=v_uid and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
  if p_respuesta is null or length(p_respuesta)>1000 then raise exception 'Respuesta no válida';end if;
  select * into v_ej from public.ejercicios where id = p_ejercicio_id;
  if not found then raise exception 'Ejercicio no encontrado'; end if;
  select * into v_mod from public.modulos where id=v_ej.modulo_id;
  if not found then raise exception 'Módulo no disponible';end if;
  if v_mod.tipo='tarea_semanal' and v_mod.fecha_limite is not null and v_mod.fecha_limite<=now() then raise exception 'Tarea vencida';end if;
  p_es_quiz := v_mod.tipo='tarea_semanal';
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || p_ejercicio_id::text, 0));

  v_ok := trim(p_respuesta) = trim(v_ej.respuesta_correcta);

  select exists (
    select 1 from public.intentos
     where usuario_id = v_uid and ejercicio_id = p_ejercicio_id and es_correcto
  ) into v_previo;

  insert into public.intentos (usuario_id, ejercicio_id, es_correcto)
  values (v_uid, p_ejercicio_id, v_ok);

  select * into v_perfil from public.perfiles where id = v_uid for update;

  if v_ok and p_es_quiz then
    if not v_previo and p_es_quiz then
      v_xp_delta := v_ej.xp_recompensa;
    end if;

    if v_perfil.ultima_practica = v_hoy then
      v_racha := greatest(v_perfil.racha_dias, 1);
    elsif v_perfil.ultima_practica = v_hoy - 1 then
      v_racha := v_perfil.racha_dias + 1;
    else
      v_racha := 1;
    end if;

    update public.perfiles
       set xp_total = xp_total + v_xp_delta,
           nivel = 1 + ((xp_total + v_xp_delta) / 100),
           racha_dias = v_racha,
           ultima_practica = v_hoy
     where id = v_uid
     returning * into v_perfil;
  elsif p_es_quiz then
    v_xp_delta := -least(v_penalizacion, v_perfil.xp_total);

    update public.perfiles
       set xp_total = greatest(0, xp_total - v_penalizacion),
           nivel = 1 + (greatest(0, xp_total - v_penalizacion) / 100)
     where id = v_uid
     returning * into v_perfil;
  end if;

  return jsonb_build_object(
    'es_correcto', v_ok,
    'explicacion_error', case when v_ok then null else v_ej.explicacion_error end,
    'xp_ganado', v_xp_delta,
    'xp_total', v_perfil.xp_total,
    'nivel', v_perfil.nivel,
    'racha_dias', v_perfil.racha_dias
  );
end $function$;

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
 feedback:=jsonb_build_object('correcta',correcta,'bien',bien,'puntos',puntaje,'explicacion',q.explicacion,'expirada',ms>14000 or p_opcion is null or p_opcion<0 or p_opcion>=jsonb_array_length(q.opciones));
 insert into ranked_control.envios values(p_duelo,u,p_indice,feedback);
 if es_a then update public.duelos_ranked set puntos_a=puntos_a+puntaje,aciertos_a=aciertos_a+case when bien then 1 else 0 end,respondidas_a=respondidas_a+1,
   puntos_b=puntos_b+case when modalidad='bot' then q.puntos_bot else 0 end,aciertos_b=aciertos_b+case when modalidad='bot' and q.puntos_bot>0 then 1 else 0 end,
   respondidas_b=respondidas_b+case when modalidad='bot' then 1 else 0 end,actualizado_en=now() where id=p_duelo returning * into d;
 else update public.duelos_ranked set puntos_b=puntos_b+puntaje,aciertos_b=aciertos_b+case when bien then 1 else 0 end,respondidas_b=respondidas_b+1,actualizado_en=now() where id=p_duelo returning * into d;end if;
 update ranked_control.intentos set pregunta_inicio=null where duelo=p_duelo and usuario=u;
 if d.modalidad='bot' and d.respondidas_a>=d.total_preguntas then perform ranked_control.cerrar_bot(p_duelo);
 elsif d.jugador_b is not null and d.respondidas_a>=d.total_preguntas and d.respondidas_b>=d.total_preguntas then perform public.cerrar_duelo_ranked(p_duelo);end if;
 return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'feedback',feedback);
end $function$;

