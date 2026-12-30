-- Each player's attempt is claimed once. The question clock lives in Postgres,
-- not in the component or local storage.
create schema if not exists ranked_control;
revoke all on schema ranked_control from public, anon, authenticated;
create table if not exists ranked_control.intentos (
  duelo uuid not null references public.duelos_ranked(id) on delete cascade,
  usuario uuid not null,
  sesion uuid not null,
  pregunta_inicio timestamptz,
  primary key (duelo, usuario)
);
alter table ranked_control.intentos enable row level security;
revoke all on ranked_control.intentos from public, anon, authenticated;

create or replace function public.abandonar_duelo_ranked(p_duelo uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  d public.duelos_ranked%rowtype;
begin
  if u is null then raise exception 'No autenticado'; end if;
  select * into d from public.duelos_ranked where id=p_duelo for update;
  if not found or u not in (d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) or d.modalidad<>'online'
    then raise exception 'Duelo no encontrado'; end if;
  if d.estado not in ('buscando','jugando') then return public.vista_duelo_ranked(p_duelo,u); end if;
  -- A waiting room can be cancelled without a score, but not after starting.
  if d.jugador_b is null and d.jugador_a=u and d.respondidas_a=0 and not exists
    (select 1 from ranked_control.intentos where duelo=p_duelo and usuario=u) then
    update public.duelos_ranked set estado='cancelado',actualizado_en=now() where id=p_duelo;
  elsif d.jugador_a=u then
    update public.duelos_ranked set respondidas_a=total_preguntas,actualizado_en=now() where id=p_duelo returning * into d;
  else
    update public.duelos_ranked set respondidas_b=total_preguntas,actualizado_en=now() where id=p_duelo returning * into d;
  end if;
  -- The other player may still earn their remaining points.
  if d.jugador_b is not null and d.respondidas_a>=d.total_preguntas and d.respondidas_b>=d.total_preguntas then
    perform public.cerrar_duelo_ranked(p_duelo);
  end if;
  return public.vista_duelo_ranked(p_duelo,u);
end $$;

create or replace function public.iniciar_turno_ranked(p_duelo uuid,p_sesion uuid,p_indice integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  d public.duelos_ranked%rowtype;
  i ranked_control.intentos%rowtype;
  respondidas integer;
  restante integer := 0;
begin
  if u is null or p_sesion is null then raise exception 'No autenticado'; end if;
  select * into d from public.duelos_ranked where id=p_duelo for update;
  if not found or u not in (d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) or d.modalidad<>'online'
    then raise exception 'Duelo no encontrado'; end if;
  respondidas := case when d.jugador_a=u then d.respondidas_a else d.respondidas_b end;
  if d.estado in ('buscando','jugando') and respondidas<d.total_preguntas then
    select * into i from ranked_control.intentos where duelo=p_duelo and usuario=u;
    if found and i.sesion<>p_sesion then
      return jsonb_build_object('vista',public.abandonar_duelo_ranked(p_duelo),'restante_ms',0);
    end if;
    if p_indice=respondidas then
      insert into ranked_control.intentos(duelo,usuario,sesion,pregunta_inicio)
      values(p_duelo,u,p_sesion,clock_timestamp())
      on conflict (duelo,usuario) do update set pregunta_inicio=coalesce(ranked_control.intentos.pregunta_inicio,excluded.pregunta_inicio)
      returning * into i;
      restante:=greatest(0,least(14000, floor(14000-extract(epoch from clock_timestamp()-i.pregunta_inicio)*1000)::int));
    end if;
  end if;
  return jsonb_build_object('vista',public.vista_duelo_ranked(p_duelo,u),'restante_ms',restante);
end $$;

create or replace function public.responder_duelo_ranked_v3(p_duelo uuid,p_sesion uuid,p_indice integer,p_correcta boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  d public.duelos_ranked%rowtype;
  i ranked_control.intentos%rowtype;
  es_a boolean;
  ms integer;
  bien boolean;
  puntos integer;
begin
  if u is null or p_sesion is null then raise exception 'No autenticado'; end if;
  select * into d from public.duelos_ranked where id=p_duelo for update;
  if not found or u not in (d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) or d.modalidad<>'online'
    then raise exception 'Duelo no encontrado'; end if;
  es_a:=d.jugador_a=u;
  if d.estado not in ('buscando','jugando') or p_indice is distinct from (case when es_a then d.respondidas_a else d.respondidas_b end) or p_indice>=d.total_preguntas
    then return public.vista_duelo_ranked(p_duelo,u); end if;
  select * into i from ranked_control.intentos where duelo=p_duelo and usuario=u;
  if not found or i.sesion<>p_sesion or i.pregunta_inicio is null then raise exception 'Inicia la pregunta antes de responder'; end if;
  ms:=greatest(0,least(14001,ceil(extract(epoch from clock_timestamp()-i.pregunta_inicio)*1000)::int));
  bien:=coalesce(p_correcta,false) and ms<=14000;
  puntos:=case when bien then 10+greatest(0,ceil((14000-ms)/1000.0)::int) else 0 end;
  if es_a then
    update public.duelos_ranked set puntos_a=puntos_a+puntos,aciertos_a=aciertos_a+case when bien then 1 else 0 end,
      respondidas_a=respondidas_a+1,actualizado_en=now() where id=p_duelo returning * into d;
  else
    update public.duelos_ranked set puntos_b=puntos_b+puntos,aciertos_b=aciertos_b+case when bien then 1 else 0 end,
      respondidas_b=respondidas_b+1,actualizado_en=now() where id=p_duelo returning * into d;
  end if;
  update ranked_control.intentos set pregunta_inicio=null where duelo=p_duelo and usuario=u;
  if d.jugador_b is not null and d.respondidas_a>=d.total_preguntas and d.respondidas_b>=d.total_preguntas then
    perform public.cerrar_duelo_ranked(p_duelo);
  end if;
  return public.vista_duelo_ranked(p_duelo,u);
end $$;

-- Finalize abandoned sessions when the student returns to the arena.
create or replace function public.cerrar_intentos_previos_ranked()
returns integer language plpgsql security definer set search_path = '' as $$
declare u uuid:=auth.uid(); i record; n integer:=0;
begin
  if u is null then raise exception 'No autenticado'; end if;
  for i in select d.id from ranked_control.intentos t join public.duelos_ranked d on d.id=t.duelo
    where t.usuario=u and d.estado in ('buscando','jugando') and d.modalidad='online'
    and ((d.jugador_a=u and d.respondidas_a<d.total_preguntas) or (d.jugador_b=u and d.respondidas_b<d.total_preguntas))
    order by d.id
  loop
    perform public.abandonar_duelo_ranked(i.id); n:=n+1;
  end loop;
  return n;
end $$;

-- Do not expose private control data; only the authenticated RPC endpoints.
revoke all on function public.iniciar_turno_ranked(uuid,uuid,integer) from public,anon,authenticated;
revoke all on function public.responder_duelo_ranked_v3(uuid,uuid,integer,boolean) from public,anon,authenticated;
revoke all on function public.cerrar_intentos_previos_ranked() from public,anon,authenticated;
grant execute on function public.iniciar_turno_ranked(uuid,uuid,integer), public.responder_duelo_ranked_v3(uuid,uuid,integer,boolean), public.cerrar_intentos_previos_ranked() to authenticated;
-- Reject legacy clients rather than accept client-reported elapsed time.
create or replace function public.responder_duelo_ranked(p_duelo uuid,p_indice integer,p_correcta boolean,p_ms integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin raise exception 'Actualiza EduClaret para jugar ranked'; end $$;

-- Bot results may be retried after a network interruption or browser close.
-- The same attempt id can only be registered once per authenticated student.
create table if not exists ranked_control.resultados_bot (
  usuario uuid not null, intento uuid not null, vista jsonb not null,
  primary key(usuario,intento)
);
alter table ranked_control.resultados_bot enable row level security;
revoke all on ranked_control.resultados_bot from public,anon,authenticated;
create or replace function public.registrar_duelo_bot_ranked_v2(p_intento uuid,p_bot text,p_puntos integer,p_puntos_bot integer,p_aciertos integer,p_aciertos_bot integer,p_total integer,p_rp_cambio integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=auth.uid(); v jsonb;
begin
  if u is null or p_intento is null then raise exception 'No autenticado'; end if;
  perform pg_advisory_xact_lock(hashtextextended('bot-intento:'||u::text||':'||p_intento::text,0));
  select vista into v from ranked_control.resultados_bot where usuario=u and intento=p_intento;
  if found then return v; end if;
  v:=public.registrar_duelo_bot_ranked(p_bot,p_puntos,p_puntos_bot,p_aciertos,p_aciertos_bot,p_total,p_rp_cambio);
  insert into ranked_control.resultados_bot values(u,p_intento,v);
  return v;
end $$;
revoke all on function public.registrar_duelo_bot_ranked_v2(uuid,text,integer,integer,integer,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.registrar_duelo_bot_ranked_v2(uuid,text,integer,integer,integer,integer,integer,integer) to authenticated;
