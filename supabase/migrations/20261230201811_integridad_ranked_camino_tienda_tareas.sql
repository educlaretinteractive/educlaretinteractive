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

  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a)
  values ('online', 'buscando', v_rango, 4294967296 + floor(random() * 2147483646)::bigint + 1, v_uid)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $function$
;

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
  select count(*)>=3 into v_sin_rp from public.duelos_ranked h
    where h.id<>d.id and h.modalidad='online' and h.estado='terminado'
    and h.terminado_en>now()-interval '24 hours'
    and ((h.jugador_a=d.jugador_a and h.jugador_b=d.jugador_b) or(h.jugador_a=d.jugador_b and h.jugador_b=d.jugador_a));
  v_ganador := case
    when p_rendido = 'a' then 'b'
    when p_rendido = 'b' then 'a'
    when d.puntos_a > d.puntos_b then 'a'
    when d.puntos_b > d.puntos_a then 'b'
    else 'empate'
  end;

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
    perform public.aplicar_rp_jugador(d.jugador_a,d.rp_a,case v_ganador when 'a' then 'victoria' when 'b' then 'derrota' else 'empate' end);
    perform public.aplicar_rp_jugador(d.jugador_b,d.rp_b,case v_ganador when 'b' then 'victoria' when 'a' then 'derrota' else 'empate' end);
  else
    perform public.aplicar_rp_jugador(d.jugador_b,d.rp_b,case v_ganador when 'b' then 'victoria' when 'a' then 'derrota' else 'empate' end);
    perform public.aplicar_rp_jugador(d.jugador_a,d.rp_a,case v_ganador when 'a' then 'victoria' when 'b' then 'derrota' else 'empate' end);
  end if;
  update public.duelos_ranked set aplicado_a=true,aplicado_b=true where id=p_id;
end $function$
;

CREATE OR REPLACE FUNCTION public.comprar_item_tienda(p_item_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_item public.catalogo_tienda%rowtype;
  v_perfil public.perfiles%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  select * into v_item from public.catalogo_tienda where id = p_item_id;
  if not found or not v_item.en_venta then
    raise exception 'Ese artículo no está a la venta';
  end if;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found or not v_perfil.acceso_activo then raise exception 'Acceso no disponible'; end if;

  if not v_item.consumible and exists (
    select 1 from public.inventario_items where usuario_id = v_uid and item_id = v_item.id
  ) then
    raise exception 'Ya tienes este artículo';
  end if;
  if v_perfil.diamanticos < v_item.precio then
    raise exception 'No tienes suficientes Diamanticos';
  end if;

  update public.perfiles
     set diamanticos = diamanticos - v_item.precio,
         congelantes_racha = congelantes_racha
           + case when v_item.categoria = 'proteccion' then 1 else 0 end
   where id = v_uid;

  if not v_item.consumible then
    insert into public.inventario_items (usuario_id, item_id) values (v_uid, v_item.id);
  end if;

  insert into public.compras_tienda (usuario_id, item_id, precio)
  values (v_uid, v_item.id, v_item.precio);

  return public.mi_inventario();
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

  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a, privado, codigo)
  values ('online', 'buscando', public.rango_por_rp(coalesce(v_rp, 0)),
          4294967296 + floor(random() * 2147483646)::bigint + 1, v_uid, true, v_codigo)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $function$
;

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
  values (v_uid, p_etapa, v_avatar, now())
  on conflict (usuario_id) do update set etapa = greatest(g.etapa,excluded.etapa), avatar = excluded.avatar, actualizado_en = now()
  returning * into v_p;

  return public.progreso_como_json(v_p);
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

CREATE OR REPLACE FUNCTION public.juegos_crear_pase()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_codigo uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and acceso_activo) then raise exception 'Perfil no encontrado'; end if;
  perform pg_advisory_xact_lock(hashtextextended('juegos-pase:'||v_uid::text,0));
  delete from public.juegos_pases where usuario_id = v_uid and (usado or creado_en < now() - interval '10 minutes');
  if (select count(*) from public.juegos_pases where usuario_id = v_uid) >= 20 then
    raise exception 'Demasiados pases seguidos; espera unos minutos';
  end if;
  insert into public.juegos_pases (usuario_id) values (v_uid) returning codigo into v_codigo;
  return v_codigo;
end $function$
;

CREATE OR REPLACE FUNCTION public.juegos_reclamar_invitado(p_invitado uuid, p_cantidad integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'No autenticado'; end if;
 -- Guest balance is not independently verified. Keep Rally playable, but do not mint currency from a client claim.
 return jsonb_build_object('reclamado',0,'diamanticos',(select diamanticos from public.perfiles where id=v_uid));
end $function$;

CREATE OR REPLACE FUNCTION public.registrar_respuesta_practica_v2(p_usuario uuid, p_envio uuid, p_habilidad text, p_item_id text, p_correcta boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); n int;
begin
 if u is null or p_usuario is distinct from u or p_envio is null then raise exception 'Sesión no válida'; end if;
 if not exists(select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 if p_habilidad is null or p_habilidad not in ('listening','reading','writing','speaking','gramatica') or p_item_id is null or p_item_id !~ '^[a-z0-9:_-]{3,60}$' or p_correcta is null then raise exception 'Respuesta de práctica no válida'; end if;
 insert into practica_control.envios(usuario,envio,habilidad,item_id,correcta) values(u,p_envio,p_habilidad,p_item_id,p_correcta) on conflict(usuario,envio) do nothing;
 get diagnostics n=row_count;
 if n=1 then
   perform public.registrar_respuesta_practica(p_habilidad,p_item_id,p_correcta);
 elsif not exists(select 1 from practica_control.envios where usuario=u and envio=p_envio and habilidad=p_habilidad and item_id=p_item_id and correcta=p_correcta) then
   raise exception 'Identificador de respuesta ya utilizado';
 end if;
 return true;
end $function$
;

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
    if v_etapa>coalesce((select etapa from public.progreso_juegos where usuario_id=v_uid),1)
       and not (v_etapa>1 and (select count(*) from public.secciones_extendidas where usuario_id=v_uid and seccion_id like 'e'||(v_etapa-1)||'-s%')>=50)
    then raise exception 'Etapa bloqueada';end if;
    if v_numero>1+(select count(*) from public.secciones_extendidas where usuario_id=v_uid and seccion_id like 'e'||v_etapa||'-s%') then raise exception 'Sección bloqueada';end if;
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

CREATE OR REPLACE FUNCTION public.responder_tarea_practica(p_tarea uuid, p_habilidad text, p_item_id text, p_correcta boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  t public.tareas_practica;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists(select 1 from public.perfiles where id=v_uid and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
  select * into t from public.tareas_practica where id = p_tarea for share;
  if not found or not public.tarea_es_para(t, v_uid) then
    raise exception 'Esa tarea no existe o no es para ti';
  end if;
  if t.fecha_limite is not null and t.fecha_limite<=now() then raise exception 'Tarea vencida';end if;
  if p_correcta is null or not exists (
    select 1 from jsonb_array_elements(t.items) e
     where e ->> 'habilidad' = p_habilidad and e ->> 'item' = p_item_id
  ) then
    raise exception 'Ese ejercicio no es parte de la tarea';
  end if;

  insert into public.tareas_practica_respuestas as r (tarea_id, usuario_id, habilidad, item_id, correcta)
  values (p_tarea, v_uid, p_habilidad, p_item_id, p_correcta)
  on conflict (tarea_id, usuario_id, habilidad, item_id) do update
    set correcta = r.correcta or excluded.correcta,
        intentos = r.intentos + 1,
        actualizado_en = now()
    where not r.correcta;
  if not found then return;end if;

  perform public.registrar_respuesta_practica(p_habilidad, p_item_id, p_correcta);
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
  if v_codigo !~ '^[A-Z2-9]{6}$' then raise exception 'Código de sala no válido'; end if;
  select * into d from public.duelos_ranked where codigo = v_codigo for update;
  if not found or d.estado not in ('buscando', 'jugando') then
    raise exception 'Esa sala no existe o ya terminó';
  end if;
  if d.jugador_a = v_uid or d.jugador_b = v_uid then
    return public.vista_duelo_ranked(d.id, v_uid);
  end if;
  if not exists(select 1 from public.perfiles where id=d.jugador_a and acceso_activo) then raise exception 'Sala no disponible'; end if;
  if d.jugador_b is not null then raise exception 'La sala ya está llena'; end if;
  update public.duelos_ranked
     set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
   where id = d.id;
  return public.vista_duelo_ranked(d.id, v_uid);
end $function$
;

revoke execute on function public.buscar_duelo_ranked(),public.crear_sala_ranked(),public.unirse_sala_ranked(text) from public,anon,authenticated;
create schema if not exists integridad_control;
revoke all on schema integridad_control from public,anon,authenticated;
create table if not exists integridad_control.compras (usuario uuid not null, envio uuid not null, item text not null, primary key(usuario,envio));
alter table integridad_control.compras enable row level security;
create table if not exists integridad_control.tareas (usuario uuid not null, envio uuid not null, tarea uuid not null, habilidad text not null, item text not null, correcta boolean not null, primary key(usuario,envio));
alter table integridad_control.tareas enable row level security;
create or replace function public.comprar_item_tienda_v2(p_usuario uuid,p_envio uuid,p_item_id text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); n int; resultado jsonb;
begin
 if u is null or p_usuario is distinct from u or p_envio is null then raise exception 'Sesión no válida';end if;
 if not exists(select 1 from public.perfiles where id=u and acceso_activo) then raise exception 'Acceso no disponible';end if;
 insert into integridad_control.compras values(u,p_envio,p_item_id) on conflict do nothing;
 get diagnostics n=row_count;
 if n=1 then return public.comprar_item_tienda(p_item_id);end if;
 if not exists(select 1 from integridad_control.compras where usuario=u and envio=p_envio and item=p_item_id) then raise exception 'Identificador ya utilizado';end if;
 return public.mi_inventario();
end $$;
revoke all on function public.comprar_item_tienda_v2(uuid,uuid,text) from public,anon;
grant execute on function public.comprar_item_tienda_v2(uuid,uuid,text) to authenticated;
create or replace function public.responder_tarea_practica_v2(p_usuario uuid,p_envio uuid,p_tarea uuid,p_habilidad text,p_item_id text,p_correcta boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();n int;
begin
 if u is null or p_usuario is distinct from u or p_envio is null then raise exception 'Sesión no válida';end if;
 if not exists(select 1 from public.perfiles where id=u and acceso_activo and rol='estudiante') then raise exception 'Acceso no disponible';end if;
 insert into integridad_control.tareas values(u,p_envio,p_tarea,p_habilidad,p_item_id,p_correcta) on conflict do nothing;
 get diagnostics n=row_count;
 if n=1 then perform public.responder_tarea_practica(p_tarea,p_habilidad,p_item_id,p_correcta);
 elsif not exists(select 1 from integridad_control.tareas where usuario=u and envio=p_envio and tarea=p_tarea and habilidad=p_habilidad and item=p_item_id and correcta=p_correcta) then raise exception 'Identificador ya utilizado';end if;
 return true;
end $$;
revoke all on function public.responder_tarea_practica_v2(uuid,uuid,uuid,text,text,boolean) from public,anon;
grant execute on function public.responder_tarea_practica_v2(uuid,uuid,uuid,text,text,boolean) to authenticated;

