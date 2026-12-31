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
 feedback:=jsonb_build_object('correcta',correcta,'bien',bien,'puntos',puntaje,'explicacion',q.explicacion,'duracion_ms',ms,'expirada',ms>14000 or p_opcion is null or p_opcion<0 or p_opcion>=jsonb_array_length(q.opciones));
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
CREATE OR REPLACE VIEW ranked_control.alertas_revision WITH (security_invoker=true) AS
WITH rapidas AS (
  SELECT e.usuario,count(*)::int AS coincidencias,count(distinct e.duelo)::int AS duelos
  FROM ranked_control.envios e JOIN public.duelos_ranked d ON d.id=e.duelo
  WHERE d.creado_en>now()-interval '7 days' AND (e.feedback->>'bien')::boolean
    AND (e.feedback->>'duracion_ms')::integer<350
  GROUP BY e.usuario HAVING count(*)>=12 AND count(distinct e.duelo)>=3
), enfrentamientos AS (
  SELECT CASE WHEN d.ganador='a' THEN d.jugador_a ELSE d.jugador_b END AS usuario,
    count(*)::int AS coincidencias,
    count(distinct CASE WHEN d.ganador='a' THEN d.jugador_b ELSE d.jugador_a END)::int AS duelos
  FROM public.duelos_ranked d
  WHERE d.modalidad='online' AND d.estado='terminado' AND d.terminado_en>now()-interval '7 days'
    AND d.ganador in ('a','b')
    AND ((d.ganador='a' AND d.rp_a>0 AND d.aciertos_a>=4 AND d.aciertos_b<=1)
      OR (d.ganador='b' AND d.rp_b>0 AND d.aciertos_b>=4 AND d.aciertos_a<=1))
  GROUP BY 1 HAVING count(*)>=5 AND count(distinct CASE WHEN d.ganador='a' THEN d.jugador_b ELSE d.jugador_a END)>=4
)
SELECT usuario,'aciertos_extremadamente_rapidos'::text motivo,coincidencias,duelos FROM rapidas
UNION ALL SELECT usuario,'victorias_desiguales_con_varios_rivales',coincidencias,duelos from enfrentamientos;
REVOKE ALL ON ranked_control.alertas_revision FROM public,anon,authenticated;
COMMENT ON VIEW ranked_control.alertas_revision IS 'Señales de revisión, no prueba de trampa. No aplicar sanciones automáticas. Ventana de siete días; no recopila datos del dispositivo.';

REVOKE ALL ON FUNCTION public.registrar_respuesta_practica_v2(uuid,uuid,text,text,boolean),public.responder_tarea_practica_v2(uuid,uuid,uuid,text,text,boolean) FROM PUBLIC,anon,authenticated;
