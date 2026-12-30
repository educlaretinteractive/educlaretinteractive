-- Private question bank is seeded separately in Supabase; never publish answers in this repository.
create table ranked_control.banco (
 id bigint generated always as identity primary key, rango text not null,
 categoria text not null,enunciado text not null,opciones jsonb not null,respuesta text not null,explicacion text not null,
 unique(rango,enunciado),check(jsonb_array_length(opciones)=4 and opciones ? respuesta)
);
create table ranked_control.preguntas_duelo (
 duelo uuid references public.duelos_ranked(id) on delete cascade, indice integer not null,
 pregunta bigint references ranked_control.banco(id), opciones jsonb not null, puntos_bot integer not null default 0,
 primary key(duelo,indice)
);
create table ranked_control.envios (
 duelo uuid references public.duelos_ranked(id) on delete cascade, usuario uuid not null, indice integer not null, feedback jsonb not null,
 primary key(duelo,usuario,indice)
);
alter table ranked_control.banco enable row level security;
alter table ranked_control.preguntas_duelo enable row level security;
alter table ranked_control.envios enable row level security;
revoke all on all tables in schema ranked_control from public,anon,authenticated;

-- Only a privileged server function allocates the shared set. Never send the answer bank.
create or replace function ranked_control.preparar(p_duelo uuid)
returns void language plpgsql security definer set search_path='' as $$
declare d public.duelos_ranked%rowtype; q record; n integer:=0; opciones jsonb; prob numeric; bp integer;
begin
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found then raise exception 'Duelo no encontrado'; end if;
 if exists(select 1 from ranked_control.preguntas_duelo where duelo=p_duelo) then return; end if;
 prob:=case d.bot_nivel when 'Bronce' then .48 when 'Plata' then .62 when 'Oro' then .74 when 'Platino' then .84 else .91 end;
 for q in select * from (
   select *,row_number() over(partition by categoria order by random()) as orden from ranked_control.banco where rango=coalesce(d.bot_nivel,d.rango)
 ) t order by orden,random() limit d.total_preguntas loop
   select jsonb_agg(x order by random()) into opciones from jsonb_array_elements(q.opciones) x;
   bp:=case when d.modalidad='bot' and random()<prob then 22-floor(random()*3)::int else 0 end;
   insert into ranked_control.preguntas_duelo values(p_duelo,n,q.id,opciones,bp);
   n:=n+1;
 end loop;
 if n<d.total_preguntas then raise exception 'Banco ranked insuficiente'; end if;
end $$;

create or replace function ranked_control.cerrar_bot(p_duelo uuid)
returns void language plpgsql security definer set search_path='' as $$
declare d public.duelos_ranked%rowtype; rp int; delta int; diferencia int; rival_puntos int; rival_aciertos int; resultado text;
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
 update public.duelos_ranked set puntos_b=rival_puntos,aciertos_b=rival_aciertos,respondidas_a=total_preguntas,respondidas_b=total_preguntas,
   estado='terminado',ganador=case resultado when 'victoria' then 'a' when 'derrota' then 'b' else 'empate' end,rp_a=delta,aplicado_a=true,terminado_en=now(),actualizado_en=now() where id=p_duelo;
 perform public.aplicar_rp_jugador(d.jugador_a,delta,resultado);
end $$;

create or replace function public.crear_duelo_bot_seguro(p_rango text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d uuid; rp int;
begin
 if u is null or not exists(select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo is not false) then raise exception 'Solo los estudiantes juegan ranked'; end if;
 if p_rango not in ('Bronce','Plata','Oro','Platino','Diamante') or p_rango is null then raise exception 'Liga no válida'; end if;
 perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||u::text,0));
 if (select count(*) from public.duelos_ranked where jugador_a=u and modalidad='bot' and creado_en>now()-interval '15 minutes')>=3 then raise exception 'Ya jugaste 3 duelos contra el bot'; end if;
 select coalesce(g.rp,0) into rp from public.progreso_juegos g where usuario_id=u;
 insert into public.duelos_ranked(modalidad,estado,rango,semilla,jugador_a,bot_nivel,emparejado_en)
 values('bot','jugando',public.rango_por_rp(coalesce(rp,0)),0,u,p_rango,now()) returning id into d;
 perform ranked_control.preparar(d);
 return public.vista_duelo_ranked(d,u);
end $$;

create or replace function public.abandonar_duelo_ranked(p_duelo uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d public.duelos_ranked%rowtype;
begin
 if u is null then raise exception 'No autenticado'; end if;
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or u not in(d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) then raise exception 'Duelo no encontrado'; end if;
 if d.estado not in('buscando','jugando') then return public.vista_duelo_ranked(p_duelo,u); end if;
 if d.modalidad='bot' then perform ranked_control.cerrar_bot(p_duelo);
 elsif d.jugador_b is null and d.jugador_a=u and d.respondidas_a=0 and not exists(select 1 from ranked_control.intentos where duelo=p_duelo and usuario=u) then
   update public.duelos_ranked set estado='cancelado',actualizado_en=now() where id=p_duelo;
 else
   if d.jugador_a=u then update public.duelos_ranked set respondidas_a=total_preguntas,actualizado_en=now() where id=p_duelo returning * into d;
   else update public.duelos_ranked set respondidas_b=total_preguntas,actualizado_en=now() where id=p_duelo returning * into d; end if;
   if d.jugador_b is not null and d.respondidas_a>=d.total_preguntas and d.respondidas_b>=d.total_preguntas then perform public.cerrar_duelo_ranked(p_duelo); end if;
 end if;
 return public.vista_duelo_ranked(p_duelo,u);
end $$;

create or replace function public.cerrar_intentos_previos_ranked()
returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); i record; n int:=0;
begin
 if u is null then raise exception 'No autenticado';end if;
 perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||u::text,0));
 for i in select d.id from public.duelos_ranked d where d.estado in ('buscando','jugando')
   and ((d.jugador_a=u and d.respondidas_a<d.total_preguntas) or(d.jugador_b=u and d.respondidas_b<d.total_preguntas))
   and (d.modalidad='bot' or exists(select 1 from ranked_control.intentos t where t.duelo=d.id and t.usuario=u)) order by d.id
 loop perform public.abandonar_duelo_ranked(i.id);n:=n+1;end loop;
 return n;
end $$;

create or replace function public.iniciar_turno_ranked_v4(p_duelo uuid,p_sesion uuid,p_indice integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();d public.duelos_ranked%rowtype;i ranked_control.intentos%rowtype;n int; restante int:=0;pregunta jsonb; otro record;
begin
 if u is null or p_sesion is null then raise exception 'No autenticado'; end if;
 perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||u::text,0));
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or u not in(d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) then raise exception 'Duelo no encontrado';end if;
 n:=case when d.jugador_a=u then d.respondidas_a else d.respondidas_b end;
 if d.estado in('buscando','jugando') and n<d.total_preguntas then
   select * into i from ranked_control.intentos where duelo=p_duelo and usuario=u;
   if found and i.sesion<>p_sesion then return jsonb_build_object('vista',public.abandonar_duelo_ranked(p_duelo),'restante_ms',0);end if;
   if p_indice=n then
     -- One active question session per student. A different duel closes the previous attempt.
     for otro in select t.duelo from ranked_control.intentos t join public.duelos_ranked prev on prev.id=t.duelo
       where t.usuario=u and t.duelo<>p_duelo and prev.estado in('buscando','jugando') and
       ((prev.jugador_a=u and prev.respondidas_a<prev.total_preguntas) or(prev.jugador_b=u and prev.respondidas_b<prev.total_preguntas))
       order by t.duelo
     loop perform public.abandonar_duelo_ranked(otro.duelo); end loop;
     perform ranked_control.preparar(p_duelo);
     select jsonb_build_object('id',q.indice::text,'categoria',b.categoria,'enunciado',b.enunciado,'opciones',q.opciones) into pregunta
       from ranked_control.preguntas_duelo q join ranked_control.banco b on b.id=q.pregunta where q.duelo=p_duelo and q.indice=n;
     insert into ranked_control.intentos(duelo,usuario,sesion,pregunta_inicio) values(p_duelo,u,p_sesion,clock_timestamp())
       on conflict(duelo,usuario) do update set pregunta_inicio=coalesce(ranked_control.intentos.pregunta_inicio,excluded.pregunta_inicio) returning * into i;
     restante:=greatest(0,least(14000,floor(14000-extract(epoch from clock_timestamp()-i.pregunta_inicio)*1000)::int));
   end if;
 end if;
 return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'restante_ms',restante,'pregunta',pregunta);
end $$;

create or replace function public.responder_duelo_ranked_v4(p_duelo uuid,p_sesion uuid,p_indice integer,p_opcion integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();d public.duelos_ranked%rowtype;i ranked_control.intentos%rowtype; q record; es_a boolean;ms int;bien boolean;puntaje int;feedback jsonb; correcta int;
begin
 if u is null or p_sesion is null then raise exception 'No autenticado';end if;
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or u not in(d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) then raise exception 'Duelo no encontrado';end if;
 select * into i from ranked_control.intentos where duelo=p_duelo and usuario=u;
 if not found or i.sesion<>p_sesion then raise exception 'Intento cerrado';end if;
 select e.feedback into feedback from ranked_control.envios e where e.duelo=p_duelo and e.usuario=u and e.indice=p_indice;
 if found then return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'feedback',feedback);end if;
 es_a:=d.jugador_a=u;
 if d.estado not in('buscando','jugando') or p_indice is distinct from(case when es_a then d.respondidas_a else d.respondidas_b end) or p_indice>=d.total_preguntas or i.pregunta_inicio is null
   then return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'feedback',null); end if;
 select q0.opciones,q0.puntos_bot,b.respuesta,b.explicacion into q from ranked_control.preguntas_duelo q0 join ranked_control.banco b on b.id=q0.pregunta where q0.duelo=p_duelo and q0.indice=p_indice;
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
end $$;

revoke all on function public.crear_duelo_bot_seguro(text),public.iniciar_turno_ranked_v4(uuid,uuid,integer),public.responder_duelo_ranked_v4(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.crear_duelo_bot_seguro(text),public.iniciar_turno_ranked_v4(uuid,uuid,integer),public.responder_duelo_ranked_v4(uuid,uuid,integer,integer) to authenticated;
-- Old endpoints can no longer accept forged scores or client-side answer keys.
revoke execute on function public.iniciar_turno_ranked(uuid,uuid,integer),public.responder_duelo_ranked_v3(uuid,uuid,integer,boolean),
 public.registrar_duelo_bot_ranked(text,integer,integer,integer,integer,integer,integer),
 public.registrar_duelo_bot_ranked_v2(uuid,text,integer,integer,integer,integer,integer,integer) from authenticated,anon,public;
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
   where id = p_id;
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
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante') then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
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


revoke all on all functions in schema ranked_control from public,anon,authenticated;
