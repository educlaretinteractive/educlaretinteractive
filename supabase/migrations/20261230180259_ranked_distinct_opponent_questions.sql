-- Each opponent sees a different question of the same category and league.
-- Existing allocated matches keep their original questions to avoid changing a live test.
alter table ranked_control.preguntas_duelo add column pregunta_b bigint references ranked_control.banco(id), add column opciones_b jsonb;
create or replace function ranked_control.preparar(p_duelo uuid)
returns void language plpgsql security definer set search_path='' as $$
declare d public.duelos_ranked%rowtype; q record; qb record; alternativas jsonb; n integer:=0; opciones jsonb; prob numeric; bp integer;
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
   select k.id, k.opciones into qb from ranked_control.banco k
     where k.rango=q.rango and k.categoria=q.categoria and k.id<>q.id order by random() limit 1;
   select jsonb_agg(x order by random()) into alternativas from jsonb_array_elements(qb.opciones) x;
   insert into ranked_control.preguntas_duelo(duelo,indice,pregunta,opciones,puntos_bot,pregunta_b,opciones_b)
     values(p_duelo,n,q.id,opciones,bp,qb.id,alternativas);
   n:=n+1;
 end loop;
 if n<d.total_preguntas then raise exception 'Banco ranked insuficiente'; end if;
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
     select jsonb_build_object('id',q.indice::text,'categoria',b.categoria,'enunciado',b.enunciado,'opciones',case when d.jugador_a<>u then coalesce(q.opciones_b,q.opciones) else q.opciones end) into pregunta
       from ranked_control.preguntas_duelo q join ranked_control.banco b on b.id=case when d.jugador_a<>u then coalesce(q.pregunta_b,q.pregunta) else q.pregunta end where q.duelo=p_duelo and q.indice=n;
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
end $$;

