create or replace function public.registrar_practica_verificada(p_usuario uuid,p_envio uuid,p_tarea uuid,p_habilidad text,p_item_id text,p_correcta boolean)
returns boolean language plpgsql security definer set search_path to '' as $fn$
begin
 if p_usuario is null or p_envio is null or p_correcta is null then raise exception 'Respuesta no válida';end if;
 if not exists(select 1 from public.perfiles where id=p_usuario and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 -- Trusted service supplies the verified student identity, never the browser.
 perform set_config('request.jwt.claim.sub',p_usuario::text,true);
 if auth.uid() is distinct from p_usuario then raise exception 'Sesión no válida';end if;
 if p_tarea is null then
   perform public.registrar_respuesta_practica_v2(p_usuario,p_envio,p_habilidad,p_item_id,p_correcta);
 else
   perform public.responder_tarea_practica_v2(p_usuario,p_envio,p_tarea,p_habilidad,p_item_id,p_correcta);
 end if;
 return true;
end $fn$;
revoke all on function public.registrar_practica_verificada(uuid,uuid,uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.registrar_practica_verificada(uuid,uuid,uuid,text,text,boolean) to service_role;
